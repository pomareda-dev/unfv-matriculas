'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'

import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

/** Límites de columna de la migración inicial (professional_school). */
const CODE_MAX_LENGTH = 20
const NAME_MAX_LENGTH = 100

export type SchoolActionState = { error: string } | null

type ParsedSchool =
  | { error: string }
  | { code: string; name: string; facultyId: number }

/** Los ids enteros positivos llegan como texto desde el formulario/inputs ocultos. */
function parsePositiveInt(value: FormDataEntryValue | null): number | null {
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) return null
  return parsed
}

/** Normaliza y valida los campos compartidos de alta y edición (S5). */
function parseSchoolForm(formData: FormData): ParsedSchool {
  const code = String(formData.get('code') ?? '').trim()
  const name = String(formData.get('name') ?? '').trim()
  const facultyId = parsePositiveInt(formData.get('facultyId'))

  if (facultyId === null) return { error: 'Selecciona una facultad.' }
  if (code === '') return { error: 'Ingresa el código de la escuela.' }
  if (code.length > CODE_MAX_LENGTH) {
    return { error: `El código no puede tener más de ${CODE_MAX_LENGTH} caracteres.` }
  }
  if (name === '') return { error: 'Ingresa el nombre de la escuela.' }
  if (name.length > NAME_MAX_LENGTH) {
    return { error: `El nombre no puede tener más de ${NAME_MAX_LENGTH} caracteres.` }
  }

  return { code, name, facultyId }
}

/** Crea una escuela profesional asociada a una facultad existente. */
export async function createSchool(
  _prevState: SchoolActionState,
  formData: FormData,
): Promise<SchoolActionState> {
  await requireRole(UserRole.ACADEMIC)

  const parsed = parseSchoolForm(formData)
  if ('error' in parsed) return { error: parsed.error }

  const facultyId = BigInt(parsed.facultyId)
  const faculty = await prisma.faculty.findUnique({ where: { id: facultyId } })
  if (faculty === null) {
    return { error: 'Selecciona una facultad.' }
  }

  const existing = await prisma.professionalSchool.findUnique({
    where: { code: parsed.code },
  })
  if (existing !== null) {
    return { error: 'Ya existe una escuela con ese código.' }
  }

  await prisma.professionalSchool.create({
    data: { facultyId, code: parsed.code, name: parsed.name },
  })

  revalidatePath('/academico/escuelas')
  redirect('/academico/escuelas')
}

/** Actualiza una escuela existente; su facultad también puede cambiar. */
export async function updateSchool(
  _prevState: SchoolActionState,
  formData: FormData,
): Promise<SchoolActionState> {
  await requireRole(UserRole.ACADEMIC)

  const id = parsePositiveInt(formData.get('id'))
  if (id === null) return { error: 'Escuela inválida.' }

  const parsed = parseSchoolForm(formData)
  if ('error' in parsed) return { error: parsed.error }

  const schoolId = BigInt(id)
  const school = await prisma.professionalSchool.findUnique({ where: { id: schoolId } })
  if (school === null) {
    return { error: 'La escuela no existe.' }
  }

  const facultyId = BigInt(parsed.facultyId)
  const faculty = await prisma.faculty.findUnique({ where: { id: facultyId } })
  if (faculty === null) {
    return { error: 'Selecciona una facultad.' }
  }

  const duplicate = await prisma.professionalSchool.findUnique({
    where: { code: parsed.code },
  })
  if (duplicate !== null && duplicate.id !== schoolId) {
    return { error: 'Ya existe una escuela con ese código.' }
  }

  await prisma.professionalSchool.update({
    where: { id: schoolId },
    data: { facultyId, code: parsed.code, name: parsed.name },
  })

  revalidatePath('/academico/escuelas')
  revalidatePath(`/academico/escuelas/${id}`)
  return null
}

/**
 * Elimina una escuela (S5): las dependencias bloquean el borrado con un mensaje
 * amable en vez de dejar que falle la clave foránea.
 */
export async function deleteSchool(
  _prevState: SchoolActionState,
  formData: FormData,
): Promise<SchoolActionState> {
  await requireRole(UserRole.ACADEMIC)

  const id = parsePositiveInt(formData.get('id'))
  if (id === null) return { error: 'Escuela inválida.' }

  const schoolId = BigInt(id)
  const school = await prisma.professionalSchool.findUnique({ where: { id: schoolId } })
  if (school === null) {
    return { error: 'La escuela no existe.' }
  }

  const [curricula, students] = await Promise.all([
    prisma.curriculum.count({ where: { schoolId } }),
    prisma.student.count({ where: { schoolId } }),
  ])
  if (curricula > 0 || students > 0) {
    return {
      error: `No se puede eliminar: la escuela tiene ${curricula} plan(es) y/o ${students} estudiante(s) asociados.`,
    }
  }

  await prisma.professionalSchool.delete({ where: { id: schoolId } })

  revalidatePath('/academico/escuelas')
  redirect('/academico/escuelas')
}
