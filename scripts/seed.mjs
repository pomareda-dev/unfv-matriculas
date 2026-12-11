// Seed de usuarios demo para Supabase Auth + app_user (F1, S2/S6/S8) y de la
// oferta académica (F2/T7, S3).
//
// Uso: npm run db:seed
// Requiere en .env:
//   NEXT_PUBLIC_SUPABASE_URL  (local: http://127.0.0.1:54321)
//   SUPABASE_SERVICE_ROLE_KEY (clave secreta de `supabase status`)
//   DIRECT_DATABASE_URL       (para prisma db execute, vía prisma7.config.ts)
//
// Idempotente: puede re-ejecutarse. Si el usuario auth ya existe, se le
// restaura la contraseña demo y se re-confirma el correo; la fila app_user
// se sincroniza (upsert por email) con authUserId y el rol correspondiente.
// La oferta académica se aplica después con `prisma db execute` sobre
// scripts/seed-academic.sql (upserts por código; secciones y horarios del ciclo
// 2026-I se recrean).

import 'dotenv/config'

import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const DEMO_PASSWORD = 'Demo1234!'

if (SUPABASE_URL === undefined || SERVICE_ROLE_KEY === undefined) {
  console.error(
    'Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY. ' +
      'Obtené los valores con `supabase status` y agregalos a .env.',
  )
  process.exit(1)
}

const DEMO_USERS = [
  { email: 'admin@demo', role: 'ADMIN' },
  { email: 'academico@demo', role: 'ACADEMIC' },
  { email: 'registros@demo', role: 'REGISTRAR' },
  { email: 'tesoreria@demo', role: 'TREASURY' },
  { email: 'estudiante@demo', role: 'STUDENT' },
]

// Service role: solo para seeding/ADMIN; nunca en código de cliente.
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// El cliente Prisma generado es TypeScript (app/generated/prisma) y no se puede
// importar desde .mjs: la oferta académica va como SQL plano por el CLI.
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = dirname(SCRIPT_DIR)
const ACADEMIC_SEED_FILE = join(SCRIPT_DIR, 'seed-academic.sql')
const NPX = process.platform === 'win32' ? 'npx.cmd' : 'npx'

function seedAcademicOffer() {
  console.log('\n→ Oferta académica (scripts/seed-academic.sql)…')
  const result = spawnSync(
    NPX,
    ['prisma', 'db', 'execute', '--file', ACADEMIC_SEED_FILE],
    { cwd: PROJECT_ROOT, stdio: 'inherit', env: process.env },
  )
  if (result.error !== undefined) {
    throw new Error(
      `No se pudo ejecutar \`prisma db execute\`: ${result.error.message}`,
    )
  }
  if (result.status !== 0) {
    throw new Error(
      `\`prisma db execute\` falló (exit ${String(result.status ?? result.signal)}).`,
    )
  }
  console.log(
    '  · oferta lista: 3 facultades, 6 escuelas, 2 planes, 30 cursos, ' +
      'ciclo 2026-I abierto (S/ 350), 20 secciones con 26 bloques horarios.',
  )
}

async function listAuthUsers() {
  const users = []
  let page = 1
  for (;;) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    })
    if (error !== null) throw new Error(`listUsers: ${error.message}`)
    users.push(...data.users)
    if (data.users.length < 200) return users
    page += 1
  }
}

async function seed() {
  const existing = await listAuthUsers()
  const byEmail = new Map(existing.map((user) => [user.email, user]))

  for (const { email, role } of DEMO_USERS) {
    let authUserId = byEmail.get(email)?.id ?? null

    if (authUserId === null) {
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password: DEMO_PASSWORD,
        email_confirm: true, // confirmación desactivada para la demo (S7)
      })
      if (error !== null) throw new Error(`createUser(${email}): ${error.message}`)
      authUserId = data.user.id
      console.log(`+ auth user creado: ${email}`)
    } else {
      // Re-ejecución: restaurar credenciales conocidas de la demo.
      const { error } = await supabase.auth.admin.updateUserById(authUserId, {
        password: DEMO_PASSWORD,
        email_confirm: true,
      })
      if (error !== null) {
        throw new Error(`updateUserById(${email}): ${error.message}`)
      }
      console.log(`~ auth user actualizado: ${email}`)
    }

    const { error } = await supabase.from('app_user').upsert(
      {
        email,
        role,
        authUserId,
        active: true,
      },
      { onConflict: 'email' },
    )
    if (error !== null) throw new Error(`app_user upsert(${email}): ${error.message}`)
    console.log(`  · app_user listo: ${email} → ${role}`)
  }

  console.log('\nSeed de usuarios completo: 5 usuarios demo (contraseña Demo1234!).')

  seedAcademicOffer()

  console.log('\nSeed completo: usuarios demo + oferta académica 2026-I.')
}

seed().catch((error) => {
  console.error(`Seed falló: ${error.message}`)
  process.exit(1)
})
