import 'server-only'

import { Prisma } from '@/app/generated/prisma/client'
import { EnrollmentStatus, PaymentStatus } from '@/app/generated/prisma/enums'

import { prisma } from './db'

/**
 * F7 — Ficha imprimible de la matrícula confirmada (RF-11, S2).
 *
 * Solo lectura y con dos guardas (S5): la matrícula tiene que ser del
 * estudiante de la sesión y estar CONFIRMED. Cualquier otro caso devuelve
 * null (la página responde 404), así no se filtra información entre
 * estudiantes. La ficha se genera al vuelo (decisión 4 del doc 01): no se
 * persiste ni se cachea nada, los datos salen de la matrícula existente.
 */

/** Orden determinista de los horarios de la ficha (R3-002): día, hora, id. */
const SCHEDULE_SLOT_ORDER: Prisma.ScheduleSlotOrderByWithRelationInput[] = [
  { weekday: 'asc' },
  { startTime: 'asc' },
  { id: 'asc' },
]

/** Include de la ficha: estudiante con su escuela, ciclo, ítems y pago validado. */
const fichaInclude = {
  student: { include: { school: true } },
  term: true,
  items: {
    orderBy: { id: 'asc' },
    include: {
      section: {
        include: {
          course: true,
          // R3-002: orden determinista (día, hora, id) para la ficha.
          scheduleSlots: { orderBy: SCHEDULE_SLOT_ORDER },
        },
      },
    },
  },
  // S6: el pago que confirma la matrícula; los intentos rechazados no se muestran.
  payments: {
    where: { status: PaymentStatus.VALIDATED },
    orderBy: { id: 'asc' },
    take: 1,
  },
} satisfies Prisma.EnrollmentInclude

/**
 * Ciclo por defecto de la ficha sin `?matricula=`: la última matrícula
 * CONFIRMED, con el mismo criterio de orden que el dashboard (ciclo más
 * reciente primero; `id` desempata ciclos empatados).
 */
const LATEST_CONFIRMED_ORDER = [
  { term: { enrollmentEnd: 'desc' } },
  { term: { enrollmentStart: 'desc' } },
  { term: { code: 'desc' } },
  { id: 'desc' },
] as const

/**
 * Ficha de una matrícula confirmada del estudiante. Con `code`, busca esa
 * matrícula; sin `code`, la última CONFIRMED del estudiante. Devuelve null
 * si el código no existe, si la matrícula pertenece a otro estudiante o si
 * no está CONFIRMED (S5).
 */
export async function getConfirmedEnrollmentForStudent(
  studentId: bigint,
  code?: string,
) {
  const row =
    code !== undefined
      ? await prisma.enrollment.findUnique({
          where: { code },
          include: fichaInclude,
        })
      : await prisma.enrollment.findFirst({
          where: { studentId, status: EnrollmentStatus.CONFIRMED },
          orderBy: [...LATEST_CONFIRMED_ORDER],
          include: fichaInclude,
        })

  if (row === null) return null
  // S5: dueño + CONFIRMED. La matrícula de otro estudiante es indistinguible
  // de una inexistente para quien la consulta.
  if (row.studentId !== studentId) return null
  if (row.status !== EnrollmentStatus.CONFIRMED) return null

  const { payments, ...enrollment } = row
  return { ...enrollment, payment: payments[0] ?? null }
}

export type ConfirmedEnrollmentFicha = NonNullable<
  Awaited<ReturnType<typeof getConfirmedEnrollmentForStudent>>
>
