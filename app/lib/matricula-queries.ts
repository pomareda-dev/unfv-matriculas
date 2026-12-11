import 'server-only'

import { EnrollmentStatus } from '@/app/generated/prisma/enums'

import { prisma } from './db'

/**
 * F5 — Consultas de vista para la matrícula (RF-06): las usan el estudiante
 * (/estudiante/matricula) y REGISTRAR en la matrícula presencial
 * (/registros/matricula). El registro y sus validaciones viven en
 * matricula-service; aquí solo la lectura para renderizar.
 */

export const ENROLLMENT_STATUS_LABELS: Record<EnrollmentStatus, string> = {
  [EnrollmentStatus.PENDING_PAYMENT]: 'Pendiente de pago',
  [EnrollmentStatus.IN_PAYMENT_VALIDATION]: 'En validación de pago',
  [EnrollmentStatus.CONFIRMED]: 'Confirmada',
  [EnrollmentStatus.REJECTED]: 'Rechazada',
}

/**
 * Clases del estado de matrícula sobre un `Badge` (docs/DESIGN.md):
 * superficies semánticas con etiqueta textual, nunca solo color. Cada
 * estado define borde, fondo y texto para que el mismo mapa sirva en
 * cualquier superficie del design system.
 */
export const ENROLLMENT_STATUS_STYLES: Record<EnrollmentStatus, string> = {
  [EnrollmentStatus.PENDING_PAYMENT]: 'border-border bg-muted text-foreground',
  [EnrollmentStatus.IN_PAYMENT_VALIDATION]:
    'border-ring/40 bg-background text-foreground',
  [EnrollmentStatus.CONFIRMED]: 'border-transparent bg-success-surface text-success',
  [EnrollmentStatus.REJECTED]:
    'border-destructive/40 bg-destructive/10 text-destructive',
}

/** Matrícula del estudiante en el ciclo, con ítems y horarios para la vista. */
export async function getEnrollmentForStudentTerm(studentId: bigint, termId: bigint) {
  return prisma.enrollment.findUnique({
    where: { studentId_termId: { studentId, termId } },
    include: {
      term: true,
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
  })
}

/** Estudiante por su código (matrícula presencial de REGISTRAR, RF-07). */
export async function getStudentByCode(studentCode: string) {
  return prisma.student.findFirst({
    where: { studentCode },
    include: { school: true },
  })
}

/** Detalle de una matrícula por su código (vista de REGISTRAR en F6+). */
export async function getEnrollmentByCode(code: string) {
  return prisma.enrollment.findUnique({
    where: { code },
    include: {
      term: true,
      student: { include: { school: true } },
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
  })
}

/**
 * Secciones seleccionadas para el resumen previo a confirmar: solo las del
 * ciclo pedido (ids de otro ciclo o inexistentes se descartan aquí; el
 * servicio igual los rechaza en la transacción).
 */
export async function getSelectedSections(termId: bigint, sectionIds: bigint[]) {
  if (sectionIds.length === 0) return []
  return prisma.section.findMany({
    where: { id: { in: sectionIds }, termId },
    include: {
      course: { include: { curriculum: { include: { school: true } } } },
      scheduleSlots: true,
    },
    orderBy: [{ course: { code: 'asc' } }, { code: 'asc' }],
  })
}
