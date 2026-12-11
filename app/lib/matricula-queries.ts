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

export const ENROLLMENT_STATUS_STYLES: Record<EnrollmentStatus, string> = {
  [EnrollmentStatus.PENDING_PAYMENT]: 'bg-amber-50 text-amber-700 border-amber-200',
  [EnrollmentStatus.IN_PAYMENT_VALIDATION]: 'bg-blue-50 text-blue-700 border-blue-200',
  [EnrollmentStatus.CONFIRMED]: 'bg-green-50 text-green-700 border-green-200',
  [EnrollmentStatus.REJECTED]: 'bg-red-50 text-red-700 border-red-200',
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
