// Aplica las migraciones de Prisma (prisma/migrations) al proyecto de Supabase
// en la nube, sin tocar la base local.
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
// La URL se pasa al CLI de Prisma como DIRECT_DATABASE_URL (la variable que
// prisma7.config.ts lee para migraciones) solo durante esta ejecución, así
// el .env local queda apuntando al stack local como siempre.

import 'dotenv/config'

import { spawnSync } from 'node:child_process'

const CLOUD_URL = process.env.CLOUD_DIRECT_DATABASE_URL

if (CLOUD_URL === undefined || CLOUD_URL === '') {
  console.error(
    'Falta CLOUD_DIRECT_DATABASE_URL. Obtenela en Supabase Dashboard → ' +
      'Connect → Connection string (directa/5432, no el transaction pooler) ' +
      'y agregala a .env.',
  )
  process.exit(1)
}

// Guarda: nunca apuntar por accidente al stack local.
if (CLOUD_URL.includes('127.0.0.1') || CLOUD_URL.includes('localhost')) {
  console.error(
    'CLOUD_DIRECT_DATABASE_URL apunta a localhost; debe ser la cadena del ' +
      'proyecto en la nube.',
  )
  process.exit(1)
}

const NPX = process.platform === 'win32' ? 'npx.cmd' : 'npx'

console.log('→ Aplicando migraciones de Prisma al proyecto cloud…')
const result = spawnSync(NPX, ['prisma', 'migrate', 'deploy'], {
  stdio: 'inherit',
  env: { ...process.env, DIRECT_DATABASE_URL: CLOUD_URL },
})
if (result.error !== undefined) {
  throw new Error(
    `No se pudo ejecutar \`prisma migrate deploy\`: ${result.error.message}`,
  )
}
if (result.status !== 0) {
  throw new Error(
    `\`prisma migrate deploy\` falló (exit ${String(result.status ?? result.signal)}).`,
  )
}
console.log('· migraciones cloud aplicadas.')
