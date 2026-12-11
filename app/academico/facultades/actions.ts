'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'

import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

const CODE_MAX_LENGTH = 20
const NAME_MAX_LENGTH = 100

const LIST_PATH = '/academico/facultades'

export type FacultyActionState = { error: string } | null

function parseId(value: FormDataEntryValue | null): number | null {
  const id = Number(String(value ?? '').trim())
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}

/**
 * Create a faculty (RF-04). Caller must be ACADEMIC; unique code is checked
 * before insert so the demo gets a friendly Spanish message instead of a
 * Prisma unique-constraint error.
 */
export async function createFaculty(
  _prevState: FacultyActionState,
  formData: FormData,
): Promise<FacultyActionState> {
  await requireRole(UserRole.ACADEMIC)

  const code = String(formData.get('code') ?? '').trim()
  const name = String(formData.get('name') ?? '').trim()

  if (code === '') {
    return { error: 'Ingresa el código de la facultad.' }
  }
  if (code.length > CODE_MAX_LENGTH) {
    return { error: `El código no puede superar los ${CODE_MAX_LENGTH} caracteres.` }
  }
  if (name === '') {
    return { error: 'Ingresa el nombre de la facultad.' }
  }
  if (name.length > NAME_MAX_LENGTH) {
    return { error: `El nombre no puede superar los ${NAME_MAX_LENGTH} caracteres.` }
  }

  const existing = await prisma.faculty.findUnique({ where: { code } })
  if (existing !== null) {
    return { error: 'Ya existe una facultad con ese código.' }
  }

  await prisma.faculty.create({ data: { code, name } })

  revalidatePath(LIST_PATH)
  redirect(LIST_PATH)
}

/**
 * Update a faculty's code and name (RF-04). The duplicate check ignores the
 * row being edited.
 */
export async function updateFaculty(
  _prevState: FacultyActionState,
  formData: FormData,
): Promise<FacultyActionState> {
  await requireRole(UserRole.ACADEMIC)

  const id = parseId(formData.get('id'))
  const code = String(formData.get('code') ?? '').trim()
  const name = String(formData.get('name') ?? '').trim()

  if (id === null) {
    return { error: 'Facultad inválida.' }
  }
  if (code === '') {
    return { error: 'Ingresa el código de la facultad.' }
  }
  if (code.length > CODE_MAX_LENGTH) {
    return { error: `El código no puede superar los ${CODE_MAX_LENGTH} caracteres.` }
  }
  if (name === '') {
    return { error: 'Ingresa el nombre de la facultad.' }
  }
  if (name.length > NAME_MAX_LENGTH) {
    return { error: `El nombre no puede superar los ${NAME_MAX_LENGTH} caracteres.` }
  }

  const faculty = await prisma.faculty.findUnique({ where: { id: BigInt(id) } })
  if (faculty === null) {
    return { error: 'La facultad no existe.' }
  }

  const duplicated = await prisma.faculty.findUnique({ where: { code } })
  if (duplicated !== null && duplicated.id !== BigInt(id)) {
    return { error: 'Ya existe una facultad con ese código.' }
  }

  await prisma.faculty.update({
    where: { id: BigInt(id) },
    data: { code, name },
  })

  revalidatePath(LIST_PATH)
  revalidatePath(`${LIST_PATH}/${id}`)
  redirect(LIST_PATH)
}

/**
 * Delete a faculty (RF-04, S5): blocked with a friendly Spanish message while
 * it still has professional schools attached, which would otherwise violate
 * the foreign key.
 */
export async function deleteFaculty(
  _prevState: FacultyActionState,
  formData: FormData,
): Promise<FacultyActionState> {
  await requireRole(UserRole.ACADEMIC)

  const id = parseId(formData.get('id'))
  if (id === null) {
    return { error: 'Facultad inválida.' }
  }

  const faculty = await prisma.faculty.findUnique({ where: { id: BigInt(id) } })
  if (faculty === null) {
    return { error: 'La facultad no existe.' }
  }

  const schoolCount = await prisma.professionalSchool.count({
    where: { facultyId: BigInt(id) },
  })
  if (schoolCount > 0) {
    return {
      error: `No se puede eliminar: la facultad tiene ${schoolCount} escuela(s) asociada(s).`,
    }
  }

  await prisma.faculty.delete({ where: { id: BigInt(id) } })

  revalidatePath(LIST_PATH)
  redirect(LIST_PATH)
}
