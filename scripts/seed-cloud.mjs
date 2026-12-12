// Siembra el Auth del proyecto cloud de Supabase y relinkeá app_user.
//
// db:push:cloud copia el esquema `public` pero NO el esquema `auth`: el
// login vive en auth.users (servicio GoTrue de cada proyecto), que no se
// copia con pg_dump de public. Sin este paso, el login en producción da
// "credenciales inválidas" aunque los datos de public estén copiados.
//
// Este script corre scripts/seed.mjs apuntando NEXT_PUBLIC_SUPABASE_URL y
// SUPABASE_SERVICE_ROLE_KEY al proyecto cloud: la Admin API crea (o
// restaura, idempotente) los usuarios demo, y los upserts por email
// relinkean app_user.authUserId a los UUIDs auth DEL CLOUD (los que trajo
// la copia de public son los locales y no apuntan a nadie allá).
//
// Uso: npm run db:seed:cloud
// Requiere en .env:
//   CLOUD_SUPABASE_URL      — https://<ref>.supabase.co
//   CLOUD_SERVICE_ROLE_KEY — service_role key del proyecto cloud
// (Dashboard → Project Settings → API)
//
// Flujo para dejar el cloud como el local: npm run db:push:cloud y después
// npm run db:seed:cloud (push:cloud sobreescribe app_user.authUserId con ids
// locales, así que seed:cloud va siempre DESPUÉS).

import 'dotenv/config'

import { spawnSync } from 'node:child_process'

function fail(message) {
  console.error(message)
  process.exit(1)
}

const CLOUD_URL = process.env.CLOUD_SUPABASE_URL
const CLOUD_KEY = process.env.CLOUD_SERVICE_ROLE_KEY

if (CLOUD_URL === undefined || CLOUD_URL === '' ||
    CLOUD_KEY === undefined || CLOUD_KEY === '') {
  fail(
    'Faltan CLOUD_SUPABASE_URL o CLOUD_SERVICE_ROLE_KEY. Obtén los valores en ' +
      'Supabase Dashboard → Project Settings → API y agregalos a .env.',
  )
}

// Guarda: nunca apuntar por accidente al stack local.
if (CLOUD_URL.includes('127.0.0.1') || CLOUD_URL.includes('localhost')) {
  fail('CLOUD_SUPABASE_URL apunta a localhost; debe ser el proyecto cloud.')
}

console.log('→ Sembrando usuarios auth + enlaces app_user en el proyecto cloud…')
const result = spawnSync('node', ['scripts/seed.mjs', '--skip-academic'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: CLOUD_URL,
    SUPABASE_SERVICE_ROLE_KEY: CLOUD_KEY,
  },
})
if (result.error !== undefined) {
  throw new Error(
    `No se pudo ejecutar \`scripts/seed.mjs\`: ${result.error.message}`,
  )
}
if (result.status !== 0) {
  throw new Error(`El seed cloud falló (exit ${String(result.status ?? result.signal)}).`)
}

console.log(
  '✔ Auth del cloud sembrado: 15 usuarios demo (contraseña Demo1234!) y ' +
    'app_user relinkeado a los UUIDs auth del cloud.',
)
