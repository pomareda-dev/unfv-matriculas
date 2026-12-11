import 'server-only'

import { resolveDefaultTerm, type TermLike } from './oferta'
import { prisma } from './db'

/**
 * F7 — Consultas del dashboard del estudiante (RF-11, S1).
 *
 * Solo lectura: el estado y el timeline se reconstruyen desde las matrículas
 * y sus pagos ya existentes (S4), sin migraciones ni columnas nuevas. El
 * historial visible lo arma `buildEnrollmentTimeline` (app/lib/estado.ts).
 */

/**
 * Matrículas del estudiante con ciclo, ítems (sección → curso → docente y
 * horarios) e intentos de pago ordenados por `id`. Las matrículas vienen del
 * ciclo más reciente al más antiguo (mismo criterio que `getOfferTerms`).
 */
export async function getStudentEnrollmentsWithPayments(studentId: bigint) {
  return prisma.enrollment.findMany({
    where: { studentId },
    include: {
      term: true,
      payments: { orderBy: { id: 'asc' } },
      items: {
        orderBy: { id: 'asc' },
        include: {
          section: {
            include: {
              course: true,
              scheduleSlots: true,
            },
          },
        },
      },
    },
    orderBy: [
      { term: { enrollmentEnd: 'desc' } },
      { term: { enrollmentStart: 'desc' } },
      { term: { code: 'desc' } },
    ],
  })
}

export type StudentEnrollmentRow = Awaited<
  ReturnType<typeof getStudentEnrollmentsWithPayments>
>[number]

type FeaturedCandidate = { termId: bigint; term: TermLike }

/**
 * Matrícula destacada del dashboard (S1): la del ciclo por defecto
 * (`resolveDefaultTerm`: el activo, o el más reciente). Si el estudiante no
 * tiene matrícula en ese ciclo, cae a la más reciente de la lista.
 */
export function pickFeaturedEnrollment<T extends FeaturedCandidate>(
  enrollments: T[],
): T | null {
  if (enrollments.length === 0) return null
  const defaultTerm = resolveDefaultTerm(enrollments.map((enrollment) => enrollment.term))
  if (defaultTerm === null) return null
  return enrollments.find((enrollment) => enrollment.termId === defaultTerm.id) ?? enrollments[0]
}
