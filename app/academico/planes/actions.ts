'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'

import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

const CODE_MAX_LENGTH = 20
const NAME_MAX_LENGTH = 100

export type CurriculumActionState = { error: string } | null

/** Opción de escuela serializable: los ids BigInt viajan como texto hacia el cliente. */
export type SchoolOption = { id: string; name: string; facultyName: string }

type CurriculumInput = { schoolId: number; code: string; name: string }

/**
 * Normaliza y valida los campos del plan compartidos por alta y edición.
 * Devuelve los valores parseados o un error en español para el formulario.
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
 * Crea un plan de estudios (RF-04). Quien llama debe ser ACADEMIC.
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
 * Actualiza la escuela, el código y el nombre de un plan de estudios (RF-04).
 * Quien llama debe ser ACADEMIC; el código único puede conservarlo el propio plan.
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
 * Elimina un plan de estudios (S5: las dependencias bloquean el borrado con un
 * mensaje amable en español en vez de un error crudo de clave foránea).
 * Quien llama debe ser ACADEMIC.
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
