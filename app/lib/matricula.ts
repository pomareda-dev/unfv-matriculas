// Helpers de validación compartidos por el registro de matrícula (F5, RF-06/RF-07).
// Solo funciones puras: sin acceso a base de datos, totalmente testeables por unidad.
// Los mensajes de error los ve el usuario, así que van en español por convención.
// El servicio transaccional que usa estas reglas vive en
// `app/lib/matricula-service.ts`.

import { AcademicTermStatus } from '@/app/generated/prisma/enums'

// ── RN-03: periodo de matrícula habilitado ───────────────────────────

export type EnrollmentWindowLike = {
  status: AcademicTermStatus
  enrollmentStart: Date
  enrollmentEnd: Date
}

function startOfDayUtc(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

/**
 * RN-03 (doc 02 §4): `enrollment_start <= hoy <= enrollment_end` Y
 * `term.status = OPEN`. Las fechas del ciclo son @db.Date (medianoche UTC),
 * así que se comparan por día: cualquier hora del día cuenta como dentro.
 */
export function isTermEnrollmentOpen(window: EnrollmentWindowLike, now: Date): boolean {
  if (window.status !== AcademicTermStatus.OPEN) return false
  const today = startOfDayUtc(now)
  return (
    startOfDayUtc(window.enrollmentStart) <= today &&
    today <= startOfDayUtc(window.enrollmentEnd)
  )
}

// ── RN-07: cruces de horario ─────────────────────────────────────────

/** Minutos del día (0..1439) a partir de una hora @db.Time en componentes UTC. */
export function timeMinutes(time: Date): number {
  return time.getUTCHours() * 60 + time.getUTCMinutes()
}

export type ConflictSlot = {
  /** Identidad real de la sección: el código de sección NO es único. */
  sectionId: string
  sectionCode: string
  courseCode: string
  weekday: number
  startMinutes: number
  endMinutes: number
}

export type ScheduleConflict = { a: ConflictSlot; b: ConflictSlot }

/**
 * RN-07 (doc 02 §4): dos slots se solapan si `weekday` coincide Y
 * `start < otherEnd AND otherStart < end`. Solo se comparan slots de
 * secciones DISTINTAS de la selección, discriminadas por id: dos
 * secciones de cursos distintos pueden compartir código (p. ej. dos
 * «A»), y un cruce entre ellas es un cruce real de RN-07. Los cruces
 * internos de una misma sección los valida el CRUD de F2. Devuelve el
 * primer cruce o null.
 */
export function findScheduleConflicts(slots: ConflictSlot[]): ScheduleConflict | null {
  for (let i = 0; i < slots.length; i += 1) {
    for (let j = i + 1; j < slots.length; j += 1) {
      const a = slots[i]
      const b = slots[j]
      if (a.sectionId === b.sectionId) continue
      const overlaps =
        a.weekday === b.weekday && a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes
      if (overlaps) return { a, b }
    }
  }
  return null
}

// ── RN-05: prerrequisitos cumplidos ──────────────────────────────────

export type CourseRequirement = {
  courseCode: string
  prerequisiteCodes: string[]
}

export type UnmetPrerequisite = {
  courseCode: string
  missingCodes: string[]
}

/**
 * RN-05 (doc 02 §4): para cada curso seleccionado, todos sus
 * `course_prerequisite` deben existir en `enrollment_item` de matrículas
 * CONFIRMED del mismo estudiante en ciclos anteriores. El proxy de
 * «aprobado» es «matriculado y confirmado» (decisión documentada en el
 * doc 01 §5.5). Sin prerrequisitos, pasa.
 */
export function findUnmetPrerequisites(
  courses: CourseRequirement[],
  confirmedCourseCodes: ReadonlySet<string>,
): UnmetPrerequisite[] {
  const unmet: UnmetPrerequisite[] = []
  for (const course of courses) {
    const missing = course.prerequisiteCodes.filter((code) => !confirmedCourseCodes.has(code))
    if (missing.length > 0) {
      unmet.push({ courseCode: course.courseCode, missingCodes: missing })
    }
  }
  return unmet
}

// ── Unicidad de la selección ─────────────────────────────────────────

/**
 * Un curso, una sección (doc 02 §4): la selección no puede tomar dos
 * secciones del mismo curso. Devuelve el código del curso duplicado o null.
 */
export function findDuplicatedCourseSections(
  sections: Array<{ courseCode: string }>,
): string | null {
  const seen = new Set<string>()
  for (const section of sections) {
    if (seen.has(section.courseCode)) return section.courseCode
    seen.add(section.courseCode)
  }
  return null
}

// ── Código e importe de la matrícula ─────────────────────────────────

/** Código de matrícula: MAT-<ciclo>-<estudiante> (decisión L5 del doc ODD). */
export function buildEnrollmentCode(termCode: string, studentCode: string): string {
  return `MAT-${termCode}-${studentCode}`
}

// ── Entrada del formulario de selección ───────────────────────────────

/**
 * Lee los ids de sección enviados por el formulario de la oferta. Acepta
 * parámetros repetidos (`secciones=1&secciones=2`) o una lista separada por
 * comas, descarta valores no numéricos y deduplica conservando el orden
 * (Set: lineal en el tamaño de la entrada, hallazgo R1-002 de la revisión).
 */
export function readSelectedSectionIds(
  raw: string | string[] | undefined,
): string[] {
  const values = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw]
  const seen = new Set<string>()
  const ids: string[] = []
  for (const chunk of values) {
    for (const piece of chunk.split(',')) {
      const id = piece.trim()
      if (/^\d+$/.test(id) && !seen.has(id)) {
        seen.add(id)
        ids.push(id)
      }
    }
  }
  return ids
}
