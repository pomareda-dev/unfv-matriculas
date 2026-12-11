import 'server-only'

import {
  AcademicTermStatus,
  EnrollmentStatus,
} from '@/app/generated/prisma/enums'
import { prisma } from './db'

/**
 * F4 — Consulta de oferta (RF-05).
 *
 * Regla de vacante ocupada (S3, decisión del usuario): toda matrícula no
 * rechazada ocupa vacante; solo REJECTED libera. Una matrícula pendiente de
 * pago retiene su vacante, lo que es consistente con la prevención de
 * sobreventa (RN-06) que llega en F5.
 */
export const OCCUPYING_STATUSES: readonly EnrollmentStatus[] = [
  EnrollmentStatus.PENDING_PAYMENT,
  EnrollmentStatus.IN_PAYMENT_VALIDATION,
  EnrollmentStatus.CONFIRMED,
]

/** Vacantes libres para mostrar: nunca negativas (sección sobrevendida → 0). */
export function computeFreeSlots(totalSlots: number, occupiedSlots: number): number {
  return Math.max(0, totalSlots - occupiedSlots)
}

// ── Ciclo activo ────────────────────────────────────────────────────

export type TermLike = {
  id: bigint
  code: string
  status: AcademicTermStatus
  enrollmentStart: Date
  enrollmentEnd: Date
}

/**
 * El «ciclo activo» (S3): el término OPEN más reciente. Se ordena por
 * enrollmentEnd (desempate enrollmentStart, luego code). Null si no hay
 * ningún término abierto.
 */
export function pickActiveTerm<T extends TermLike>(terms: T[]): T | null {
  const openTerms = terms.filter((t) => t.status === AcademicTermStatus.OPEN)
  if (openTerms.length === 0) return null
  return [...openTerms].sort(
    (a, b) =>
      b.enrollmentEnd.getTime() - a.enrollmentEnd.getTime() ||
      b.enrollmentStart.getTime() - a.enrollmentStart.getTime() ||
      b.code.localeCompare(a.code),
  )[0]
}

/**
 * Ciclo por defecto de la consulta (S3): el activo; si ninguno está OPEN,
 * el más reciente con secciones para que el selector nunca caiga en vacío.
 * `terms` debe venir ordenado de más reciente a más antiguo (getOfferTerms).
 */
export function resolveDefaultTerm<T extends TermLike>(terms: T[]): T | null {
  return pickActiveTerm(terms) ?? (terms.length > 0 ? terms[0] : null)
}

// ── Vista de la oferta ──────────────────────────────────────────────

type SlotLike = { weekday: number; startTime: Date; endTime: Date }

export type OfferSectionView = {
  id: string
  sectionCode: string
  teacher: string
  courseCode: string
  courseName: string
  credits: number
  cycleLevel: number
  totalSlots: number
  occupiedSlots: number
  freeSlots: number
  school: { id: string; code: string; name: string }
  scheduleSlots: SlotLike[]
}

/** Fila devuelta por getTermOffer (prisma include: course→curriculum→school). */
export type SectionRow = {
  id: bigint
  code: string
  teacher: string
  totalSlots: number
  course: {
    code: string
    name: string
    credits: number
    cycleLevel: number
    curriculum: {
      school: { id: bigint; code: string; name: string }
    }
  }
  scheduleSlots: SlotLike[]
  _count: { enrollmentItems: number }
}

export function toOfferSection(row: SectionRow): OfferSectionView {
  const school = row.course.curriculum.school
  return {
    id: row.id.toString(),
    sectionCode: row.code,
    teacher: row.teacher,
    courseCode: row.course.code,
    courseName: row.course.name,
    credits: row.course.credits,
    cycleLevel: row.course.cycleLevel,
    totalSlots: row.totalSlots,
    occupiedSlots: row._count.enrollmentItems,
    freeSlots: computeFreeSlots(row.totalSlots, row._count.enrollmentItems),
    school: {
      id: school.id.toString(),
      code: school.code,
      name: school.name,
    },
    scheduleSlots: row.scheduleSlots,
  }
}

export type OfferSchoolGroup = {
  schoolId: string
  schoolCode: string
  schoolName: string
  sections: OfferSectionView[]
}

/** Secciones agrupadas por escuela (RF-05), escuelas ordenadas por nombre. */
export function groupOfferBySchool(sections: OfferSectionView[]): OfferSchoolGroup[] {
  const groups = new Map<string, OfferSchoolGroup>()
  for (const section of sections) {
    let group = groups.get(section.school.id)
    if (group === undefined) {
      group = {
        schoolId: section.school.id,
        schoolCode: section.school.code,
        schoolName: section.school.name,
        sections: [],
      }
      groups.set(section.school.id, group)
    }
    group.sections.push(section)
  }
  return [...groups.values()].sort((a, b) =>
    a.schoolName.localeCompare(b.schoolName),
  )
}

// ── Consultas ───────────────────────────────────────────────────────

/** Términos con al menos una sección (para el selector), de más reciente a más antiguo. */
export async function getOfferTerms() {
  return prisma.academicTerm.findMany({
    where: { sections: { some: {} } },
    orderBy: [
      { enrollmentEnd: 'desc' },
      { enrollmentStart: 'desc' },
      { code: 'desc' },
    ],
    include: { _count: { select: { sections: true } } },
  })
}

/**
 * Secciones del ciclo (RF-05): curso, docente, horarios y vacantes libres.
 * `schoolId` filtra a una escuela; null consulta todas.
 */
export async function getTermOffer(
  termId: bigint,
  schoolId: bigint | null,
): Promise<OfferSectionView[]> {
  const rows = await prisma.section.findMany({
    where: {
      termId,
      ...(schoolId !== null
        ? { course: { curriculum: { schoolId } } }
        : {}),
    },
    include: {
      course: { include: { curriculum: { include: { school: true } } } },
      scheduleSlots: true,
      _count: {
        select: {
          enrollmentItems: {
            where: { enrollment: { status: { in: [...OCCUPYING_STATUSES] } } },
          },
        },
      },
    },
    orderBy: [{ course: { code: 'asc' } }, { code: 'asc' }],
  })
  return rows.map(toOfferSection)
}

/** Estudiante vinculado al usuario de sesión (para el filtro de su escuela). */
export async function getStudentForUser(userId: bigint) {
  return prisma.student.findFirst({
    where: { userId },
    include: { school: true },
  })
}
