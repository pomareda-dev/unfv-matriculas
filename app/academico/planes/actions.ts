'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'

import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

const CODE_MAX_LENGTH = 20
const NAME_MAX_LENGTH = 100

export type CurriculumActionState = { error: string } | null

/** Serializable school option: BigInt ids travel as strings to the client. */
export type SchoolOption = { id: string; name: string; facultyName: string }

type CurriculumInput = { schoolId: number; code: string; name: string }

/**
 * Normalizes and validates the plan fields shared by create and update.
 * Returns the parsed values or a Spanish error for the form.
 */
function parseCurriculumInput(
  formData: FormData,
): { value: CurriculumInput } | { error: string } {
  const rawSchoolId = String(formData.get('schoolId') ?? '').trim()
  const code = String(formData.get('code') ?? '').trim()
  const name = String(formData.get('name') ?? '').trim()

  const schoolId = Number(rawSchoolId)
  if (rawSchoolId === '' || !Number.isInteger(schoolId) || schoolId <= 0) {
    return { error: 'Selecciona una escuela.' }
  }
  if (code === '') {
    return { error: 'Ingresa el código del plan.' }
  }
  if (code.length > CODE_MAX_LENGTH) {
    return { error: `El código no puede superar los ${CODE_MAX_LENGTH} caracteres.` }
  }
  if (name === '') {
    return { error: 'Ingresa el nombre del plan.' }
  }
  if (name.length > NAME_MAX_LENGTH) {
    return { error: `El nombre no puede superar los ${NAME_MAX_LENGTH} caracteres.` }
  }

  return { value: { schoolId, code, name } }
}

/**
 * Create a curriculum (RF-04). Caller must be ACADEMIC.
 */
export async function createCurriculum(
  _prevState: CurriculumActionState,
  formData: FormData,
): Promise<CurriculumActionState> {
  await requireRole(UserRole.ACADEMIC)

  const parsed = parseCurriculumInput(formData)
  if ('error' in parsed) return { error: parsed.error }
  const { schoolId, code, name } = parsed.value

  const school = await prisma.professionalSchool.findUnique({
    where: { id: BigInt(schoolId) },
  })
  if (school === null) {
    return { error: 'Selecciona una escuela.' }
  }

  const existing = await prisma.curriculum.findUnique({ where: { code } })
  if (existing !== null) {
    return { error: 'Ya existe un plan con ese código.' }
  }

  await prisma.curriculum.create({
    data: { schoolId: BigInt(schoolId), code, name },
  })

  revalidatePath('/academico/planes')
  redirect('/academico/planes')
}

/**
 * Update a curriculum's school, code and name (RF-04). Caller must be
 * ACADEMIC; the unique code may be kept by the plan itself.
 */
export async function updateCurriculum(
  _prevState: CurriculumActionState,
  formData: FormData,
): Promise<CurriculumActionState> {
  await requireRole(UserRole.ACADEMIC)

  const rawId = String(formData.get('id') ?? '').trim()
  const id = Number(rawId)
  if (rawId === '' || !Number.isInteger(id) || id <= 0) {
    return { error: 'Plan inválido.' }
  }

  const parsed = parseCurriculumInput(formData)
  if ('error' in parsed) return { error: parsed.error }
  const { schoolId, code, name } = parsed.value

  const plan = await prisma.curriculum.findUnique({ where: { id: BigInt(id) } })
  if (plan === null) {
    return { error: 'El plan no existe.' }
  }

  const school = await prisma.professionalSchool.findUnique({
    where: { id: BigInt(schoolId) },
  })
  if (school === null) {
    return { error: 'Selecciona una escuela.' }
  }

  const duplicate = await prisma.curriculum.findUnique({ where: { code } })
  if (duplicate !== null && duplicate.id !== BigInt(id)) {
    return { error: 'Ya existe un plan con ese código.' }
  }

  await prisma.curriculum.update({
    where: { id: BigInt(id) },
    data: { schoolId: BigInt(schoolId), code, name },
  })

  revalidatePath('/academico/planes')
  revalidatePath(`/academico/planes/${id}`)
  return null
}

/**
 * Delete a curriculum (S5: dependents block the deletion with a friendly
 * Spanish message instead of a raw foreign-key error). Caller must be
 * ACADEMIC.
 */
export async function deleteCurriculum(
  _prevState: CurriculumActionState,
  formData: FormData,
): Promise<CurriculumActionState> {
  await requireRole(UserRole.ACADEMIC)

  const rawId = String(formData.get('id') ?? '').trim()
  const id = Number(rawId)
  if (rawId === '' || !Number.isInteger(id) || id <= 0) {
    return { error: 'Plan inválido.' }
  }

  const plan = await prisma.curriculum.findUnique({ where: { id: BigInt(id) } })
  if (plan === null) {
    return { error: 'El plan no existe.' }
  }

  const courseCount = await prisma.course.count({
    where: { curriculumId: BigInt(id) },
  })
  if (courseCount > 0) {
    return {
      error: `No se puede eliminar: el plan tiene ${courseCount} curso(s) asociado(s).`,
    }
  }

  await prisma.curriculum.delete({ where: { id: BigInt(id) } })

  revalidatePath('/academico/planes')
  redirect('/academico/planes')
}
