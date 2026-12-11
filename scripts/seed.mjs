// Seed de usuarios demo para Supabase Auth + app_user (F1, S2/S6/S8), de la
// oferta académica (F2/T7, S3) y de estudiantes demo con su usuario auth
// (F3/T4, S4).
//
// Uso: npm run db:seed            (local, todo el seed)
//      node scripts/seed.mjs --skip-academic   (solo auth + app_user +
//      estudiantes; lo usa scripts/seed-cloud.mjs, porque la oferta académica
//      del cloud llega copiada por db:push:cloud, no por acá)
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
// 2026-I se recrean). Los estudiantes demo se siembran al final, porque su
// escuela se resuelve por código desde `professional_school` (nunca ids fijos):
// auth user → app_user (upsert por email) → student (upsert por studentCode).

import 'dotenv/config'

import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const DEMO_PASSWORD = 'Demo1234!'

// scripts/seed-cloud.mjs pasa este flag: la oferta académica del cloud se
// sincroniza con db:push:cloud (DIRECT_DATABASE_URL apunta al local), no con
// este seed. El comportamiento por defecto queda intacto.
const SKIP_ACADEMIC = process.argv.includes('--skip-academic')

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

// F3/T4 (S4): ~10 estudiantes ficticios repartidos entre las dos escuelas
// sembradas por scripts/seed-academic.sql (IS y ADM). El id de la escuela se
// resuelve por `code` en tiempo de ejecución.
const DEMO_STUDENTS = [
  {
    studentCode: '20230001',
    email: 'student01@demo',
    firstName: 'Ana Lucía',
    lastName: 'Quispe Huamán',
    schoolCode: 'IS',
  },
  {
    studentCode: '20230002',
    email: 'student02@demo',
    firstName: 'Luis Fernando',
    lastName: 'Ramos Cárdenas',
    schoolCode: 'IS',
  },
  {
    studentCode: '20230003',
    email: 'student03@demo',
    firstName: 'María Fernanda',
    lastName: 'Torres Salazar',
    schoolCode: 'ADM',
  },
  {
    studentCode: '20230004',
    email: 'student04@demo',
    firstName: 'Jorge Andrés',
    lastName: 'Palomino Rojas',
    schoolCode: 'IS',
  },
  {
    studentCode: '20230005',
    email: 'student05@demo',
    firstName: 'Carmen Rosa',
    lastName: 'Delgado Vílchez',
    schoolCode: 'ADM',
  },
  {
    studentCode: '20230006',
    email: 'student06@demo',
    firstName: 'Diego Alonso',
    lastName: 'Herrera Paredes',
    schoolCode: 'IS',
  },
  {
    studentCode: '20230007',
    email: 'student07@demo',
    firstName: 'Valeria Sofía',
    lastName: 'Chávez Mendoza',
    schoolCode: 'ADM',
  },
  {
    studentCode: '20230008',
    email: 'student08@demo',
    firstName: 'Ricardo Manuel',
    lastName: 'Aponte Suárez',
    schoolCode: 'IS',
  },
  {
    studentCode: '20230009',
    email: 'student09@demo',
    firstName: 'Patricia Elena',
    lastName: 'Núñez Bermúdez',
    schoolCode: 'ADM',
  },
  {
    studentCode: '20230010',
    email: 'student10@demo',
    firstName: 'Sebastián Eduardo',
    lastName: 'Ríos Aguilar',
    schoolCode: 'ADM',
  },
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

// Los ids de escuela salen de la BD (sembrada por seed-academic.sql), nunca de
// constantes: así el seed sirve igual en local y en la nube.
async function schoolIdByCode() {
  const { data, error } = await supabase
    .from('professional_school')
    .select('id,code')
  if (error !== null) {
    throw new Error(`professional_school select: ${error.message}`)
  }
  return new Map(data.map((school) => [school.code, school.id]))
}

// F3/T4 (S4): estudiantes demo con cuenta auth propia. Idempotente: el usuario
// auth se crea o se le restaura la contraseña demo, `app_user` se sincroniza por
// email y `student` se actualiza por studentCode.
async function seedDemoStudents(byEmail) {
  console.log('\n→ Estudiantes demo (F3, S4)…')
  const schoolIds = await schoolIdByCode()

  for (const {
    studentCode,
    email,
    firstName,
    lastName,
    schoolCode,
  } of DEMO_STUDENTS) {
    const schoolId = schoolIds.get(schoolCode)
    if (schoolId === undefined) {
      throw new Error(
        `Escuela ${schoolCode} no encontrada en professional_school. ` +
          'Corré el seed de oferta académica antes del de estudiantes.',
      )
    }

    let authUserId = byEmail.get(email)?.id ?? null

    if (authUserId === null) {
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password: DEMO_PASSWORD,
        email_confirm: true, // confirmación desactivada para la demo (S7)
      })
      if (error !== null) throw new Error(`createUser(${email}): ${error.message}`)
      authUserId = data.user.id
      byEmail.set(email, data.user)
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

    const { error: appUserError } = await supabase.from('app_user').upsert(
      {
        email,
        role: 'STUDENT',
        authUserId,
        active: true,
      },
      { onConflict: 'email' },
    )
    if (appUserError !== null) {
      throw new Error(`app_user upsert(${email}): ${appUserError.message}`)
    }

    const { data: appUser, error: appUserReadError } = await supabase
      .from('app_user')
      .select('id')
      .eq('email', email)
      .maybeSingle()
    if (appUserReadError !== null) {
      throw new Error(`app_user select(${email}): ${appUserReadError.message}`)
    }
    if (appUser === null) {
      throw new Error(`app_user no encontrado tras el upsert: ${email}`)
    }

    const { error: studentError } = await supabase.from('student').upsert(
      {
        studentCode,
        firstName,
        lastName,
        schoolId,
        userId: appUser.id,
        status: 'ENABLED',
      },
      { onConflict: 'studentCode' },
    )
    if (studentError !== null) {
      throw new Error(`student upsert(${studentCode}): ${studentError.message}`)
    }
    console.log(
      `  · estudiante listo: ${studentCode} → ${firstName} ${lastName} ` +
        `(${schoolCode}, ENABLED)`,
    )
  }

  console.log(
    `\nSeed de estudiantes completo: ${DEMO_STUDENTS.length} estudiantes demo ` +
      '(auth + app_user + student).',
  )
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

  if (SKIP_ACADEMIC) {
    console.log('\n→ Oferta académica omitida (--skip-academic).')
  } else {
    seedAcademicOffer()
  }

  await seedDemoStudents(byEmail)

  const offerPart = SKIP_ACADEMIC ? '' : ' + oferta académica 2026-I'
  console.log(
    `\nSeed completo: usuarios demo${offerPart} + ` +
      `${DEMO_STUDENTS.length} estudiantes demo.`,
  )
}

seed().catch((error) => {
  console.error(`Seed falló: ${error.message}`)
  process.exit(1)
})
