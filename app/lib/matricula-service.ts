import 'server-only'

import { EnrollmentStatus, StudentStatus } from '@/app/generated/prisma/enums'

import { prisma } from './db'
import { OCCUPYING_STATUSES } from './oferta'
import {
  buildEnrollmentCode,
  findDuplicatedCourseSections,
  findScheduleConflicts,
  findUnmetPrerequisites,
  isTermEnrollmentOpen,
  timeMinutes,
} from './matricula'

/**
 * F5 — Registro de matrícula (RF-06, RF-07).
 *
 * `registerEnrollment` valida todas las reglas de negocio y registra la
 * matrícula en UNA transacción interactiva (doc 02 §4): por cada sección
 * bloquea su fila con `SELECT ... FOR UPDATE` (RN-06) y recuenta la
 * ocupación contra `total_slots` antes de insertar. El mismo flujo lo usa
 * el estudiante (RF-06) y REGISTRAR en la matrícula presencial (RF-07).
 *
 * Toda validación fallida devuelve un rechazo tipado con la regla
 * incumplida y su mensaje en español: nunca lanza, nunca escribe a medias.
 */

export type EnrollmentRule = 'RN-03' | 'RN-04' | 'RN-05' | 'RN-06' | 'RN-07' | 'SELECCION' | 'UNICIDAD'

export type EnrollmentRejection = { ok: false; rule: EnrollmentRule; message: string }

export type EnrollmentSuccess = {
  ok: true
  enrollmentId: string
  code: string
  amount: string
}

export type EnrollmentResult = EnrollmentRejection | EnrollmentSuccess

export type RegisterEnrollmentInput = {
  studentId: bigint
  termId: bigint
  sectionIds: bigint[]
}

/**
 * Tope de secciones por matrícula (hallazgos R1-001/R4-003): sin tope, un
 * envío malicioso puede bloquear filas de toda la oferta mientras corre
 * la validación. 12 cubre con holgura una carga académica real.
 */
export const MAX_SELECTION_SECTIONS = 12

function reject(rule: EnrollmentRule, message: string): EnrollmentRejection {
  return { ok: false, rule, message }
}

/** Ordena y deduplica los ids: determinista y sin bloqueos cruzados. */
function normalizeSectionIds(sectionIds: bigint[]): bigint[] {
  return [...new Set(sectionIds)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}

/**
 * Carrera concurrente sobre unique(student_id, term_id): dos envíos del
 * mismo estudiante con secciones DISJINTAS no comparten lock y chocan en
 * el INSERT. En el INSERT de enrollment tanto student_id_term_id como
 * enrollment_code_key (el código deriva de estudiante+ciclo) significan
 * exactamente esta colisión; se detectan por nombre para no tragarse
 * violaciones de unicidad ajenas. El resto de errores se propagan.
 */
function isConcurrentEnrollmentViolation(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const message = error.message
  const isUnique = /P2002|23505|duplicate key|unique constraint/i.test(message)
  const isEnrollmentCollision =
    /enrollment_student_id_term_id_key|studentId_termId|enrollment_code_key/i.test(message)
  return isUnique && isEnrollmentCollision
}

export async function registerEnrollment(
  input: RegisterEnrollmentInput,
): Promise<EnrollmentResult> {
  const sectionIds = normalizeSectionIds(input.sectionIds)
  if (sectionIds.length === 0) {
    return reject('SELECCION', 'Seleccioná al menos una sección.')
  }
  if (sectionIds.length > MAX_SELECTION_SECTIONS) {
    return reject(
      'SELECCION',
      `La selección excede el máximo de ${MAX_SELECTION_SECTIONS} secciones por matrícula.`,
    )
  }

  try {
    return await prisma.$transaction(async (tx) => {
      // ── RN-04: estudiante habilitado ─────────────────────────────────
      const student = await tx.student.findUnique({ where: { id: input.studentId } })
      if (student === null) {
        return reject('SELECCION', 'El estudiante no existe.')
      }
      if (student.status !== StudentStatus.ENABLED) {
        return reject(
          'RN-04',
          `El estudiante ${student.studentCode} está inhabilitado para matricularse.`,
        )
      }

      // ── RN-03: periodo de matrícula habilitado ───────────────────────
      const term = await tx.academicTerm.findUnique({ where: { id: input.termId } })
      if (term === null) {
        return reject('SELECCION', 'El ciclo académico no existe.')
      }
      if (!isTermEnrollmentOpen(term, new Date())) {
        return reject(
          'RN-03',
          `El periodo de matrícula del ciclo ${term.code} no está abierto.`,
        )
      }

      // ── Unicidad (pre-lock): una matrícula por estudiante y ciclo ───────
      // Chequeo rápido ANTES de tomar locks (hallazgo R1-001): el caso
      // común del ya-matriculado rechaza sin bloquear filas. No reemplaza
      // al chequeo post-lock, que es el autoritativo en la carrera real.
      const existingBeforeLock = await tx.enrollment.findUnique({
        where: { studentId_termId: { studentId: input.studentId, termId: input.termId } },
      })
      if (existingBeforeLock !== null) {
        return reject(
          'UNICIDAD',
          `Ya existe una matrícula del estudiante en el ciclo ${term.code}.`,
        )
      }

      // ── RN-06: bloqueo de fila por sección, en orden ascendente de id ───
      // El lock se toma ANTES de contar y ANTES del chequeo de existencia:
      // así, dos envíos del mismo estudiante que comparten sección se
      // serializan y el segundo VE la matrícula del primero ya commiteada.
      for (const sectionId of sectionIds) {
        const locked = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM "section" WHERE id = ${sectionId.toString()} FOR UPDATE
        `
        if (locked.length === 0) {
          return reject(
            'SELECCION',
            'Alguna sección seleccionada no existe o no pertenece al ciclo.',
          )
        }
      }

      // ── Unicidad: una matrícula por estudiante y ciclo ─────────────────
      // Después del lock: en la carrera del doble envío, el perdedor ya ve
      // la matrícula del ganador y rechaza con el mensaje correcto.
      const existing = await tx.enrollment.findUnique({
        where: { studentId_termId: { studentId: input.studentId, termId: input.termId } },
      })
      if (existing !== null) {
        return reject(
          'UNICIDAD',
          `Ya existe una matrícula del estudiante en el ciclo ${term.code}.`,
        )
      }

      const sections = await tx.section.findMany({
        where: { id: { in: sectionIds } },
        include: { course: true, scheduleSlots: true },
      })
      if (sections.some((section) => section.termId !== term.id)) {
        return reject(
          'SELECCION',
          'Alguna sección seleccionada no existe o no pertenece al ciclo.',
        )
      }

      // ── Unicidad: un curso, una sección ──────────────────────────────
      const duplicatedCourse = findDuplicatedCourseSections(
        sections.map((section) => ({ courseCode: section.course.code })),
      )
      if (duplicatedCourse !== null) {
        return reject(
          'UNICIDAD',
          `El curso ${duplicatedCourse} está repetido en la selección: solo puede tomar una sección por curso.`,
        )
      }

      // ── RN-07: sin cruces de horario dentro de la selección ───────────
      // Discriminación por sectionId (hallazgos R2-001/R4-001): el código
      // de sección no es único y dos «A» de cursos distintos sí cruzan.
      const conflict = findScheduleConflicts(
        sections.flatMap((section) =>
          section.scheduleSlots.map((slot) => ({
            sectionId: section.id.toString(),
            sectionCode: section.code,
            courseCode: section.course.code,
            weekday: slot.weekday,
            startMinutes: timeMinutes(slot.startTime),
            endMinutes: timeMinutes(slot.endTime),
          })),
        ),
      )
      if (conflict !== null) {
        return reject(
          'RN-07',
          `Las secciones ${conflict.a.sectionCode} y ${conflict.b.sectionCode} tienen horarios que se cruzan.`,
        )
      }

      // ── RN-05: prerrequisitos en ciclos anteriores confirmados ───────
      const requirements = await tx.coursePrerequisite.findMany({
        where: { courseId: { in: sections.map((section) => section.courseId) } },
        include: {
          course: { select: { code: true } },
          prerequisiteCourse: { select: { code: true } },
        },
      })
      if (requirements.length > 0) {
        const courseRequirements = sections.map((section) => ({
          courseCode: section.course.code,
          prerequisiteCodes: requirements
            .filter((req) => req.courseId === section.courseId)
            .map((req) => req.prerequisiteCourse.code),
        }))
        // «Ciclos anteriores» (decisión L5): ciclos cuyo enrollmentStart
        // es anterior al que se matricula.
        const confirmedItems = await tx.enrollmentItem.findMany({
          where: {
            enrollment: {
              studentId: input.studentId,
              status: EnrollmentStatus.CONFIRMED,
              term: { enrollmentStart: { lt: term.enrollmentStart } },
            },
          },
          include: { section: { include: { course: { select: { code: true } } } } },
        })
        const completed = new Set(
          confirmedItems.map((item) => item.section.course.code),
        )
        const unmet = findUnmetPrerequisites(courseRequirements, completed)
        if (unmet.length > 0) {
          const first = unmet[0]
          return reject(
            'RN-05',
            `Faltan prerrequisitos: el curso ${first.courseCode} requiere ${first.missingCodes.join(', ')}.`,
          )
        }
      }

      // ── RN-06: recuento de ocupación bajo lock ────────────────────────
      for (const section of sections) {
        const occupied = await tx.enrollmentItem.count({
          where: {
            sectionId: section.id,
            enrollment: { status: { in: [...OCCUPYING_STATUSES] } },
          },
        })
        if (occupied >= section.totalSlots) {
          return reject(
            'RN-06',
            `La sección ${section.code} (${section.course.code}) ya no tiene vacantes libres.`,
          )
        }
      }

      // ── Registro: PENDING_PAYMENT con importe del ciclo (RN-08) ───────
      const created = await tx.enrollment.create({
        data: {
          studentId: input.studentId,
          termId: input.termId,
          code: buildEnrollmentCode(term.code, student.studentCode),
          status: EnrollmentStatus.PENDING_PAYMENT,
          amount: term.enrollmentFee, // RN-08: copia del ciclo.
          items: {
            create: sectionIds.map((sectionId) => ({ sectionId })),
          },
        },
      })

      return {
        ok: true,
        enrollmentId: created.id.toString(),
        code: created.code,
        amount: created.amount.toString(),
      }
    })
  } catch (error) {
    if (isConcurrentEnrollmentViolation(error)) {
      return reject('UNICIDAD', 'Ya existe una matrícula del estudiante en este ciclo.')
    }
    throw error
  }
}
