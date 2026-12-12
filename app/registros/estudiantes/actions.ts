'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import {
  normalizeEmail,
  parseSchoolId,
  parseStudentStatus,
  validateEmail,
  validateFirstName,
  validateLastName,
  validatePassword,
  validateStudentCode,
} from '@/app/lib/registros'
import { requireRole } from '@/app/lib/require-role'
import { createSupabaseAdminClient } from '@/app/lib/supabase/admin'

const LIST_PATH = '/registros/estudiantes'

export type StudentActionState = { error: string } | null

/** Escuela serializable: los ids BigInt viajan como texto al cliente. */
export type SchoolOption = { id: string; name: string; facultyName: string }

function parseId(value: FormDataEntryValue | null): number | null {
  const id = Number(String(value ?? '').trim())
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}

/**
 * Alta de estudiante (RF-02, S4): la cuenta de Supabase Auth (rol STUDENT) y
 * la fila app_user se crean junto con el estudiante. Cualquier fallo después
 * de crear la cuenta de auth la revierte, así no queda un acceso huérfano.
 * Quien llama debe ser REGISTRAR.
 */
export async function createStudent(
  _prevState: StudentActionState,
  formData: FormData,
): Promise<StudentActionState> {
  await requireRole(UserRole.REGISTRAR)

  const studentCode = String(formData.get('studentCode') ?? '').trim()
  const firstName = String(formData.get('firstName') ?? '').trim()
  const lastName = String(formData.get('lastName') ?? '').trim()
  const schoolId = parseSchoolId(String(formData.get('schoolId') ?? ''))
  const email = normalizeEmail(String(formData.get('email') ?? ''))
  const password = String(formData.get('password') ?? '')

  const codeError = validateStudentCode(studentCode)
  if (codeError !== null) return { error: codeError }
  const firstNameError = validateFirstName(firstName)
  if (firstNameError !== null) return { error: firstNameError }
  const lastNameError = validateLastName(lastName)
  if (lastNameError !== null) return { error: lastNameError }
  if (schoolId === null) {
    return { error: 'Selecciona una escuela.' }
  }
  const emailError = validateEmail(email)
  if (emailError !== null) return { error: emailError }
  const passwordError = validatePassword(password)
  if (passwordError !== null) return { error: passwordError }

  const school = await prisma.professionalSchool.findUnique({
    where: { id: BigInt(schoolId) },
  })
  if (school === null) {
    return { error: 'Selecciona una escuela.' }
  }

  const existingCode = await prisma.student.findUnique({ where: { studentCode } })
  if (existingCode !== null) {
    return { error: 'Ya existe un estudiante con ese código.' }
  }
  const existingEmail = await prisma.appUser.findUnique({ where: { email } })
  if (existingEmail !== null) {
    return { error: 'Ya existe un usuario con ese correo.' }
  }

  const supabase = createSupabaseAdminClient()
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  if (error !== null || data.user === null) {
    return { error: 'No se pudo crear la cuenta de autenticación. ¿Ya existe ese correo?' }
  }
  const authUserId = data.user.id

  let appUserId: bigint
  try {
    const appUser = await prisma.appUser.create({
      data: { email, role: UserRole.STUDENT, authUserId },
    })
    appUserId = appUser.id
  } catch {
    // Revierte la cuenta de auth: app_user es la fuente de verdad.
    await supabase.auth.admin.deleteUser(authUserId)
    return { error: 'No se pudo registrar el usuario del estudiante.' }
  }

  let studentId: bigint
  try {
    const student = await prisma.student.create({
      data: {
        userId: appUserId,
        schoolId: BigInt(schoolId),
        studentCode,
        firstName,
        lastName,
      },
    })
    studentId = student.id
  } catch {
    // Revierte todo lo creado arriba: no queda un estudiante a medio registrar.
    await prisma.appUser.delete({ where: { id: appUserId } })
    await supabase.auth.admin.deleteUser(authUserId)
    return { error: 'No se pudo registrar el estudiante. Intenta nuevamente.' }
  }

  revalidatePath(LIST_PATH)
  redirect(`${LIST_PATH}/${studentId}`)
}

/**
 * Actualiza nombres y escuela del estudiante (RF-03). El código y el correo
 * son inmutables una vez registrados (S5), por eso nunca se leen del
 * formulario. Quien llama debe ser REGISTRAR.
 */
export async function updateStudent(
  _prevState: StudentActionState,
  formData: FormData,
): Promise<StudentActionState> {
  await requireRole(UserRole.REGISTRAR)

  const id = parseId(formData.get('id'))
  const firstName = String(formData.get('firstName') ?? '').trim()
  const lastName = String(formData.get('lastName') ?? '').trim()
  const schoolId = parseSchoolId(String(formData.get('schoolId') ?? ''))

  if (id === null) {
    return { error: 'Estudiante inválido.' }
  }
  const firstNameError = validateFirstName(firstName)
  if (firstNameError !== null) return { error: firstNameError }
  const lastNameError = validateLastName(lastName)
  if (lastNameError !== null) return { error: lastNameError }
  if (schoolId === null) {
    return { error: 'Selecciona una escuela.' }
  }

  const student = await prisma.student.findUnique({ where: { id: BigInt(id) } })
  if (student === null) {
    return { error: 'El estudiante no existe.' }
  }

  const school = await prisma.professionalSchool.findUnique({
    where: { id: BigInt(schoolId) },
  })
  if (school === null) {
    return { error: 'Selecciona una escuela.' }
  }

  await prisma.student.update({
    where: { id: BigInt(id) },
    data: { firstName, lastName, schoolId: BigInt(schoolId) },
  })

  revalidatePath(LIST_PATH)
  revalidatePath(`${LIST_PATH}/${id}`)
  redirect(LIST_PATH)
}

/**
 * Cambia el estado del estudiante (RF-03, RN-04). Es la baja lógica: los
 * estudiantes nunca se borran físicamente, solo se inhabilitan.
 * Quien llama debe ser REGISTRAR.
 */
export async function setStudentStatus(
  _prevState: StudentActionState,
  formData: FormData,
): Promise<StudentActionState> {
  await requireRole(UserRole.REGISTRAR)

  const id = parseId(formData.get('id'))
  const status = parseStudentStatus(String(formData.get('status') ?? ''))

  if (id === null) {
    return { error: 'Estudiante inválido.' }
  }
  if (status === null) {
    return { error: 'Elige un estado válido.' }
  }

  const student = await prisma.student.findUnique({ where: { id: BigInt(id) } })
  if (student === null) {
    return { error: 'El estudiante no existe.' }
  }

  await prisma.student.update({
    where: { id: BigInt(id) },
    data: { status },
  })

  revalidatePath(LIST_PATH)
  revalidatePath(`${LIST_PATH}/${id}`)
  return null
}
