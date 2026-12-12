'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'

import { validateScheduleSlots } from '@/app/lib/academico'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

const CODE_MAX_LENGTH = 20
const TEACHER_MAX_LENGTH = 100
const MIN_TOTAL_SLOTS = 1
const MAX_TOTAL_SLOTS = 500

const DUPLICATE_CODE_ERROR =
  'Ya existe una sección con ese código para ese curso y ciclo.'

export type SectionActionState = { error: string } | null

type SectionFields = {
  courseId: number
  termId: number
  code: string
  teacher: string
  totalSlots: number
}

type ScheduleSlotInput = { weekday: number; start: string; end: string }

type ParsedSection = { fields: SectionFields; slots: ScheduleSlotInput[] }

/**
 * Las filas de horario viajan como campos indexados slot_<n>_weekday/start/end,
 * así el cliente puede agregar y quitar filas libremente. El parseo se detiene
 * en el primer índice que no trae ninguno de los tres campos.
 */
function parseScheduleSlots(formData: FormData): ScheduleSlotInput[] {
  const slots: ScheduleSlotInput[] = []

  for (let index = 0; ; index += 1) {
    const weekday = formData.get(`slot_${index}_weekday`)
    const start = formData.get(`slot_${index}_start`)
    const end = formData.get(`slot_${index}_end`)

    if (weekday === null && start === null && end === null) break

    slots.push({
      weekday: Number(String(weekday ?? '').trim()),
      start: String(start ?? '').trim(),
      end: String(end ?? '').trim(),
    })
  }

  return slots
}

// schedule_slot.startTime/endTime son columnas Time expuestas como DateTime, así
// que Prisma necesita valores Date; la época UTC conserva la hora de reloj.
function toTimeDate(value: string): Date {
  return new Date(`1970-01-01T${value}:00.000Z`)
}

async function parseSection(
  formData: FormData,
): Promise<ParsedSection | { error: string }> {
  const courseId = Number(formData.get('courseId'))
  const termId = Number(formData.get('termId'))
  const code = String(formData.get('code') ?? '').trim()
  const teacher = String(formData.get('teacher') ?? '').trim()
  const totalSlotsRaw = String(formData.get('totalSlots') ?? '').trim()
  const totalSlots = Number(totalSlotsRaw)

  if (!Number.isInteger(courseId) || courseId <= 0) {
    return { error: 'Selecciona un curso.' }
  }
  if (!Number.isInteger(termId) || termId <= 0) {
    return { error: 'Selecciona un ciclo.' }
  }
  if (code === '') {
    return { error: 'Ingresa un código de sección.' }
  }
  if (code.length > CODE_MAX_LENGTH) {
    return { error: `El código no puede superar los ${CODE_MAX_LENGTH} caracteres.` }
  }
  if (teacher === '') {
    return { error: 'Ingresa el nombre del docente.' }
  }
  if (teacher.length > TEACHER_MAX_LENGTH) {
    return {
      error: `El nombre del docente no puede superar los ${TEACHER_MAX_LENGTH} caracteres.`,
    }
  }
  // Solo enteros: «1.5» o «abc» se rechazan, no se truncan.
  if (
    !/^\d+$/.test(totalSlotsRaw) ||
    totalSlots < MIN_TOTAL_SLOTS ||
    totalSlots > MAX_TOTAL_SLOTS
  ) {
    return {
      error: `Las vacantes deben ser un número entero entre ${MIN_TOTAL_SLOTS} y ${MAX_TOTAL_SLOTS}.`,
    }
  }

  const [course, term] = await Promise.all([
    prisma.course.findUnique({ where: { id: BigInt(courseId) } }),
    prisma.academicTerm.findUnique({ where: { id: BigInt(termId) } }),
  ])
  if (course === null) {
    return { error: 'Selecciona un curso.' }
  }
  if (term === null) {
    return { error: 'Selecciona un ciclo.' }
  }

  const slots = parseScheduleSlots(formData)
  const scheduleError = validateScheduleSlots(slots)
  if (scheduleError !== null) {
    return { error: scheduleError }
  }

  return {
    fields: { courseId, termId, code, teacher, totalSlots },
    slots,
  }
}

/**
 * Crea una sección (RF-04) con sus horarios en una sola transacción.
 * S5: section.code es único por (curso, ciclo); la base no lo impone.
 */
export async function createSection(
  _prevState: SectionActionState,
  formData: FormData,
): Promise<SectionActionState> {
  await requireRole(UserRole.ACADEMIC)

  const parsed = await parseSection(formData)
  if ('error' in parsed) return parsed

  const { fields, slots } = parsed
  const courseId = BigInt(fields.courseId)
  const termId = BigInt(fields.termId)

  const duplicate = await prisma.section.findFirst({
    where: { courseId, termId, code: fields.code },
  })
  if (duplicate !== null) {
    return { error: DUPLICATE_CODE_ERROR }
  }

  await prisma.$transaction(async (tx) => {
    const section = await tx.section.create({
      data: {
        courseId,
        termId,
        code: fields.code,
        teacher: fields.teacher,
        totalSlots: fields.totalSlots,
      },
    })

    if (slots.length > 0) {
      await tx.scheduleSlot.createMany({
        data: slots.map((slot) => ({
          sectionId: section.id,
          weekday: slot.weekday,
          startTime: toTimeDate(slot.start),
          endTime: toTimeDate(slot.end),
        })),
      })
    }
  })

  revalidatePath('/academico/secciones')
  redirect('/academico/secciones')
}

/**
 * Actualiza una sección y reemplaza sus horarios de forma atómica: los horarios
 * viejos se borran y las filas enviadas se recrean en la misma transacción.
 */
export async function updateSection(
  _prevState: SectionActionState,
  formData: FormData,
): Promise<SectionActionState> {
  await requireRole(UserRole.ACADEMIC)

  const id = Number(formData.get('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return { error: 'Sección inválida.' }
  }

  const parsed = await parseSection(formData)
  if ('error' in parsed) return parsed

  const { fields, slots } = parsed
  const sectionId = BigInt(id)
  const courseId = BigInt(fields.courseId)
  const termId = BigInt(fields.termId)

  const existing = await prisma.section.findUnique({ where: { id: sectionId } })
  if (existing === null) {
    return { error: 'La sección no existe.' }
  }

  const duplicate = await prisma.section.findFirst({
    where: { courseId, termId, code: fields.code, id: { not: sectionId } },
  })
  if (duplicate !== null) {
    return { error: DUPLICATE_CODE_ERROR }
  }

  await prisma.$transaction(async (tx) => {
    await tx.section.update({
      where: { id: sectionId },
      data: {
        courseId,
        termId,
        code: fields.code,
        teacher: fields.teacher,
        totalSlots: fields.totalSlots,
      },
    })

    await tx.scheduleSlot.deleteMany({ where: { sectionId } })

    if (slots.length > 0) {
      await tx.scheduleSlot.createMany({
        data: slots.map((slot) => ({
          sectionId,
          weekday: slot.weekday,
          startTime: toTimeDate(slot.start),
          endTime: toTimeDate(slot.end),
        })),
      })
    }
  })

  revalidatePath('/academico/secciones')
  revalidatePath(`/academico/secciones/${id}`)
  return null
}

/**
 * Elimina una sección. S5/RF-04: se bloquea con un mensaje de error amable en
 * español mientras haya matrículas que la referencien (enrollment_item.sectionId).
 */
export async function deleteSection(
  _prevState: SectionActionState,
  formData: FormData,
): Promise<SectionActionState> {
  await requireRole(UserRole.ACADEMIC)

  const id = Number(formData.get('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return { error: 'Sección inválida.' }
  }

  const sectionId = BigInt(id)

  const existing = await prisma.section.findUnique({ where: { id: sectionId } })
  if (existing === null) {
    return { error: 'La sección no existe.' }
  }

  const enrollmentItemCount = await prisma.enrollmentItem.count({
    where: { sectionId },
  })
  if (enrollmentItemCount > 0) {
    return {
      error: `No se puede eliminar: la sección tiene ${enrollmentItemCount} matrícula(s) asociada(s).`,
    }
  }

  // schedule_slot.sectionId es ON DELETE RESTRICT, así que los horarios van primero.
  await prisma.$transaction([
    prisma.scheduleSlot.deleteMany({ where: { sectionId } }),
    prisma.section.delete({ where: { id: sectionId } }),
  ])

  revalidatePath('/academico/secciones')
  redirect('/academico/secciones')
}
