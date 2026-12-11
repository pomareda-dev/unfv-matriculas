// Prepara la base de datos dedicada de tests de integración (F5, T2) y
// corre vitest con la configuración de integración.
//
// Uso: npm run test:integration
//
// URL de la DB de test, en orden de prioridad:
//   1. TEST_DATABASE_URL en .env (explícita).
//   2. Derivada de DIRECT_DATABASE_URL: misma credencial/host, base
//      `unfv_matriculas_test` (nunca la base de desarrollo).
//
// La base se crea si no existe y se le aplican las migraciones de
// prisma/migrations (deploy idempotente). Después corre vitest con
// TEST_DATABASE_URL en el entorno para que app/lib/db conecte a ella.

import 'dotenv/config'

import { spawnSync } from 'node:child_process'

import pg from 'pg'

const TEST_DB_NAME = 'unfv_matriculas_test'

function resolveTestUrl() {
  const explicit = process.env.TEST_DATABASE_URL
  if (explicit !== undefined && explicit !== '') return explicit

  const direct = process.env.DIRECT_DATABASE_URL
  if (direct === undefined || direct === '') {
    console.error(
      'Falta la conexión a Postgres: configurá TEST_DATABASE_URL o ' +
        'DIRECT_DATABASE_URL en .env (local: `supabase status` muestra la ' +
        'URL directa en el puerto 54322).',
    )
    process.exit(1)
  }

  const url = new URL(direct)
  url.pathname = `/${TEST_DB_NAME}`
  url.search = ''
  url.hash = ''
  return url.toString()
}

async function ensureDatabase(testUrl) {
  const url = new URL(testUrl)
  const dbName = url.pathname.replace(/^\//, '')
  if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
    console.error(`Nombre de base inválido en TEST_DATABASE_URL: ${dbName}`)
    process.exit(1)
  }

  // La conexión de mantenimiento siempre apunta a la base `postgres`.
  url.pathname = '/postgres'
  const client = new pg.Client({ connectionString: url.toString() })
  await client.connect()
  try {
    const exists = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName],
    )
    if (exists.rowCount === 0) {
      // Identificador validado arriba: interpolación segura.
      await client.query(`CREATE DATABASE "${dbName}"`)
      console.log(`Base de test creadada: ${dbName}`)
    } else {
      console.log(`Base de test existente: ${dbName}`)
    }
  } finally {
    await client.end()
  }
}

function run(command, args, env) {
  const result = spawnSync(command, args, { stdio: 'inherit', env })
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

const testUrl = resolveTestUrl()

// Guard (hallazgo R1-003 de la revisión): los tests TRUNCAN todas las
// tablas de la base apuntada. Una TEST_DATABASE_URL explícita que no
// parezca una base de prueba (nombre sin «test») se rechaza para evitar
// borrar datos de una base real por apuntar mal la variable.
const guardDbName = new URL(testUrl).pathname.replace(/^\//, '')
if (!/test/i.test(guardDbName) && process.env.TEST_DATABASE_ALLOW_ANY !== '1') {
  console.error(
    `TEST_DATABASE_URL apunta a la base «${guardDbName}», que no parece una base de prueba ` +
      '(los tests TRUNCAN todas sus tablas). Renombrala para que incluya «test», ' +
      'o confirmá explícitamente con TEST_DATABASE_ALLOW_ANY=1.',
  )
  process.exit(1)
}

await ensureDatabase(testUrl)

// prisma7.config.ts lee DIRECT_DATABASE_URL: se le pasa la URL de test para
// aplicar las migraciones solo a la base dedicada.
run('npx', ['prisma', 'migrate', 'deploy'], {
  ...process.env,
  DIRECT_DATABASE_URL: testUrl,
})

run('npx', ['vitest', 'run', '-c', 'vitest.integration.config.mts'], {
  ...process.env,
  TEST_DATABASE_URL: testUrl,
})
