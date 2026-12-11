// Seed de usuarios demo para Supabase Auth + app_user (F1, S2/S6/S8).
//
// Uso: npm run db:seed
// Requiere en .env:
//   NEXT_PUBLIC_SUPABASE_URL  (local: http://127.0.0.1:54321)
//   SUPABASE_SERVICE_ROLE_KEY (clave secreta de `supabase status`)
//
// Idempotente: puede re-ejecutarse. Si el usuario auth ya existe, se le
// restaura la contraseña demo y se re-confirma el correo; la fila app_user
// se sincroniza (upsert por email) con authUserId y el rol correspondiente.

import 'dotenv/config'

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

  console.log('\nSeed completo: 5 usuarios demo (contraseña Demo1234!).')
}

seed().catch((error) => {
  console.error(`Seed falló: ${error.message}`)
  process.exit(1)
})
