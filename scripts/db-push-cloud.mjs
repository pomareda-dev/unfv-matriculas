// Sincroniza el proyecto cloud de Supabase con la base local en dos pasos:
//
// 1. Aplica las migraciones de Prisma (DDL) al cloud, sin tocar la local.
// 2. Vuelca los datos del esquema `public` de la base local (pg_dump
//    --data-only desde el contenedor supabase_db_* del stack local) y los
//    restaura en el cloud después de truncar las tablas de `public`, para
//    que el cloud quede como copia exacta de la base local.
//
// Uso: npm run db:push:cloud
// Requiere en .env:
//   CLOUD_DIRECT_DATABASE_URL  — cadena de conexión del proyecto cloud.
//
// Se obtiene en Supabase Dashboard → Connect → "Connection string", con la
// opción Session pooler o directa (puerto 5432), NO el transaction pooler
// (6543): las migraciones corren DDL con advisory locks que el pooler
// transaccional no soporta. Formato esperado:
//   postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
//
// Requiere además el stack local de Supabase corriendo (Docker): el volcado
// y la restauración usan pg_dump/psql del propio contenedor supabase_db_*,
// no hace falta tenerlos instalados en el host.
//
// ⚠ La copia de datos TRUNCAtE todas las tablas de `public` en el cloud
// antes de restaurar. No toca auth/storage del cloud ni escribe nada en la
// base local (de la que solo se lee).
//
// La URL del cloud se pasa al CLI de Prisma como DIRECT_DATABASE_URL (la
// variable que prisma7.config.ts lee para migraciones) solo durante esta
// ejecución, así el .env local queda apuntando al stack local como siempre.

import 'dotenv/config'

import { spawnSync } from 'node:child_process'

function fail(message) {
  console.error(message)
  process.exit(1)
}

const CLOUD_URL = process.env.CLOUD_DIRECT_DATABASE_URL

if (CLOUD_URL === undefined || CLOUD_URL === '') {
  fail(
    'Falta CLOUD_DIRECT_DATABASE_URL. Obtenela en Supabase Dashboard → ' +
      'Connect → Connection string (directa/5432, no el transaction pooler) ' +
      'y agregala a .env.',
  )
}

// Guarda: nunca apuntar por accidente al stack local.
if (CLOUD_URL.includes('127.0.0.1') || CLOUD_URL.includes('localhost')) {
  fail(
    'CLOUD_DIRECT_DATABASE_URL apunta a localhost; debe ser la cadena del ' +
      'proyecto en la nube.',
  )
}

const NPX = process.platform === 'win32' ? 'npx.cmd' : 'npx'

// ── Contenedor db del stack local (fuente del volcado) ─────────────

const ps = spawnSync('docker', ['ps', '--format', '{{.Names}}'], {
  encoding: 'utf8',
})
if (ps.error !== undefined || ps.status !== 0) {
  fail('No se pudo ejecutar `docker ps`. ¿Está corriendo Docker?')
}
const dbContainers = ps.stdout
  .split('\n')
  .map((name) => name.trim())
  .filter((name) => name.startsWith('supabase_db_'))
if (dbContainers.length === 0) {
  fail(
    'No hay contenedor supabase_db_* corriendo. Levanta el stack local ' +
      'primero (npm run db:init o npx supabase start).',
  )
}
if (dbContainers.length > 1) {
  fail(
    `Hay varios contenedores supabase_db_* (${dbContainers.join(', ')}); ` +
      'no se puede elegir la base local automáticamente.',
  )
}
const DB_CONTAINER = dbContainers[0]

// ── 1. Migraciones (DDL) al cloud ─────────────────────────────────

console.log('→ Aplicando migraciones de Prisma al proyecto cloud…')
const migrate = spawnSync(NPX, ['prisma', 'migrate', 'deploy'], {
  stdio: 'inherit',
  env: { ...process.env, DIRECT_DATABASE_URL: CLOUD_URL },
})
if (migrate.error !== undefined) {
  throw new Error(
    `No se pudo ejecutar \`prisma migrate deploy\`: ${migrate.error.message}`,
  )
}
if (migrate.status !== 0) {
  throw new Error(
    `\`prisma migrate deploy\` falló (exit ${String(migrate.status ?? migrate.signal)}).`,
  )
}
console.log('· migraciones cloud aplicadas.')

// ── 2. Volcado de datos local (solo lectura del stack local) ───────
// Se vuelca ANTES de truncar el cloud: si el dump falla, el cloud queda
// intacto. Con --inserts el dump es SQL plano portable entre versiones de
// Postgres y ON_ERROR_STOP señala la fila exacta si algo falla.

console.log('→ Volcando datos del esquema public de la base local…')
const dump = spawnSync(
  'docker',
  [
    'exec',
    DB_CONTAINER,
    'pg_dump',
    '-U',
    'postgres',
    '--data-only',
    '--schema=public',
    // La historia de migraciones del cloud es la que dejó `migrate deploy`
    // en el paso 1: no se sobrescribe con la del local (R3-002). Sin esto, un
    // local atrasado haría que el próximo `migrate deploy` del cloud
    // reintente una migración ya aplicada y falle en el DDL.
    '--exclude-table-data=public._prisma_migrations',
    '--inserts',
    '--no-owner',
    '--no-privileges',
  ],
  { encoding: 'utf8' },
)
if (dump.error !== undefined) {
  throw new Error(
    `No se pudo ejecutar \`pg_dump\` en ${DB_CONTAINER}: ${dump.error.message}`,
  )
}
if (dump.status !== 0 || dump.stdout === '') {
  throw new Error(`\`pg_dump\` local falló:\n${dump.stderr ?? ''}`)
}

// ── 3. Truncar public en el cloud ──────────────────────────────────
// Recorre las tablas de datos existentes en public, EXCEPTO
// _prisma_migrations: su contenido en el cloud es la historia que dejó
// `migrate deploy` (paso 1) y debe preservarse (R3-002).

console.log('→ Truncando tablas de public en el cloud…')
const TRUNCATE_SQL = `DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables
           WHERE schemaname = 'public'
             AND tablename <> '_prisma_migrations' LOOP
    EXECUTE format('TRUNCATE TABLE public.%I CASCADE', r.tablename);
  END LOOP;
END
$$;`
const truncate = spawnSync(
  'docker',
  ['exec', '-i', DB_CONTAINER, 'psql', CLOUD_URL, '-v', 'ON_ERROR_STOP=1'],
  { input: TRUNCATE_SQL, stdio: ['pipe', 'inherit', 'inherit'] },
)
if (truncate.error !== undefined || truncate.status !== 0) {
  fail('No se pudo truncar public en el cloud (ver salida de psql arriba).')
}

// ── 4. Restaurar los datos locales en el cloud ─────────────────────

console.log('→ Restaurando datos en el cloud…')
const restore = spawnSync(
  'docker',
  ['exec', '-i', DB_CONTAINER, 'psql', CLOUD_URL, '-v', 'ON_ERROR_STOP=1', '--quiet'],
  { input: dump.stdout, stdio: ['pipe', 'inherit', 'inherit'] },
)
if (restore.error !== undefined || restore.status !== 0) {
  fail(
    'La restauración falló (ver psql arriba). El cloud quedó con public ' +
      'vacío; corregí el error y volvé a correr el script.',
  )
}

console.log('✔ Cloud sincronizado: migraciones + datos de public copiados desde la base local.')
console.log(
  'ℹ Supabase Auth (login) no se copia con esto: corre npm run db:seed:cloud ' +
    'para crear los usuarios en el Auth del cloud y relinkear app_user.',
)
