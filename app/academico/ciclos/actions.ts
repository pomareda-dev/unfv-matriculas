'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { AcademicTermStatus, UserRole } from '@/app/generated/prisma/enums'

import { validateTermDates } from '@/app/lib/academico'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

const STATUS_VALUES = new Set<string>(Object.values(AcademicTermStatus))

const CODE_MAX_LENGTH = 20

// Los montos aceptan hasta dos decimales y deben ser mayores que cero,
// p. ej. «350», «350.5», «350.50» — nunca «0» ni «0.00» (RN-08 copia este
// importe en cada matrícula del ciclo).
const FEE_PATTERN = /^\d+(\.\d{1,2})?$/

const FEE_ERROR = 'El importe debe ser un número mayor que 0 (hasta 2 decimales).'

const DUPLICATE_CODE_ERROR = 'Ya existe un ciclo con ese código.'

function parseStatus(value: FormDataEntryValue | null): AcademicTermStatus | null {
  if (typeof value !== 'string' || !STATUS_VALUES.has(value)) return null
  return value as AcademicTermStatus
}

/** Las fechas llegan como YYYY-MM-DD desde <input type="date">; se guardan a medianoche UTC. */
function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`)
}

export type TermActionState = { error: string } | null

/**
 * Crea un ciclo académico (RF-04): ventana de matrícula, importe y estado.
 * Quien llama debe ser ACADEMIC.
 */
export async function createTerm(
  _prevState: TermActionState,
  formData: FormData,
): Promise<TermActionState> {
  await requireRole(UserRole.ACADEMIC)

  const code = String(formData.get('code') ?? '').trim()
  const enrollmentStart = String(formData.get('enrollmentStart') ?? '').trim()
  const enrollmentEnd = String(formData.get('enrollmentEnd') ?? '').trim()
  const enrollmentFee = String(formData.get('enrollmentFee') ?? '').trim()
  const status = parseStatus(formData.get('status'))

  if (code === '') {
    return { error: 'Ingresa un código de ciclo.' }
  }
  if (code.length > CODE_MAX_LENGTH) {
    return { error: `El código no puede superar los ${CODE_MAX_LENGTH} caracteres.` }
  }

  const dateError = validateTermDates(enrollmentStart, enrollmentEnd)
  if (dateError !== null) {
    return { error: dateError }
  }

  if (!FEE_PATTERN.test(enrollmentFee) || Number(enrollmentFee) <= 0) {
    return { error: FEE_ERROR }
  }
  if (status === null) {
    return { error: 'Elige un estado válido.' }
  }

  const existing = await prisma.academicTerm.findUnique({ where: { code } })
  if (existing !== null) {
    return { error: DUPLICATE_CODE_ERROR }
  }

  await prisma.academicTerm.create({
    data: {
      code,
      enrollmentStart: toDate(enrollmentStart),
      enrollmentEnd: toDate(enrollmentEnd),
      enrollmentFee,
      status,
    },
  })

  revalidatePath('/academico/ciclos')
  redirect('/academico/ciclos')
}

/**
 * Actualiza el código, la ventana de matrícula, el importe y el estado de un ciclo académico.
 */
export async function updateTerm(
  _prevState: TermActionState,
  formData: FormData,
): Promise<TermActionState> {
  await requireRole(UserRole.ACADEMIC)

  const id = Number(formData.get('id'))
  const code = String(formData.get('code') ?? '').trim()
  const enrollmentStart = String(formData.get('enrollmentStart') ?? '').trim()
  const enrollmentEnd = String(formData.get('enrollmentEnd') ?? '').trim()
  const enrollmentFee = String(formData.get('enrollmentFee') ?? '').trim()
  const status = parseStatus(formData.get('status'))

  if (!Number.isInteger(id) || id <= 0) {
    return { error: 'Ciclo inválido.' }
  }
  if (code === '') {
    return { error: 'Ingresa un código de ciclo.' }
  }
  if (code.length > CODE_MAX_LENGTH) {
    return { error: `El código no puede superar los ${CODE_MAX_LENGTH} caracteres.` }
  }

  const dateError = validateTermDates(enrollmentStart, enrollmentEnd)
  if (dateError !== null) {
    return { error: dateError }
  }

  if (!FEE_PATTERN.test(enrollmentFee) || Number(enrollmentFee) <= 0) {
    return { error: FEE_ERROR }
  }
  if (status === null) {
    return { error: 'Elige un estado válido.' }
  }

  const existing = await prisma.academicTerm.findUnique({ where: { id: BigInt(id) } })
  if (existing === null) {
    return { error: 'El ciclo no existe.' }
  }

  const sameCode = await prisma.academicTerm.findUnique({ where: { code } })
  if (sameCode !== null && sameCode.id !== BigInt(id)) {
    return { error: DUPLICATE_CODE_ERROR }
  }

  await prisma.academicTerm.update({
    where: { id: BigInt(id) },
    data: {
      code,
      enrollmentStart: toDate(enrollmentStart),
      enrollmentEnd: toDate(enrollmentEnd),
      enrollmentFee,
      status,
    },
  })

  revalidatePath('/academico/ciclos')
  revalidatePath(`/academico/ciclos/${id}`)
  return null
}

/**
 * Elimina un ciclo académico. S5: el borrado se bloquea con un mensaje de error
 * amable en español mientras el ciclo todavía tenga secciones o matrículas
 * (dependencias de clave foránea).
 */
export async function deleteTerm(
  _prevState: TermActionState,
  formData: FormData,
): Promise<TermActionState> {
  await requireRole(UserRole.ACADEMIC)

  const id = Number(formData.get('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return { error: 'Ciclo inválido.' }
  }

  const existing = await prisma.academicTerm.findUnique({ where: { id: BigInt(id) } })
  if (existing === null) {
    return { error: 'El ciclo no existe.' }
  }

  const [sectionCount, enrollmentCount] = await Promise.all([
    prisma.section.count({ where: { termId: BigInt(id) } }),
    prisma.enrollment.count({ where: { termId: BigInt(id) } }),
  ])

  if (sectionCount > 0 || enrollmentCount > 0) {
    return {
      error: `No se puede eliminar: el ciclo tiene ${sectionCount} sección(es) y/o ${enrollmentCount} matrícula(s) asociada(s).`,
    }
  }

  await prisma.academicTerm.delete({ where: { id: BigInt(id) } })

  revalidatePath('/academico/ciclos')
  redirect('/academico/ciclos')
}
