// Helpers de los tests de integración de matrícula (F5, T2).
// Contra la base dedicada (TEST_DATABASE_URL): reset por TRUNCATE total y
// factories mínimas para armar los fixtures de cada RN.

import {
  AcademicTermStatus,
  EnrollmentStatus,
  StudentStatus,
} from '@/app/generated/prisma/enums'

import { prisma } from '@/app/lib/db'

// Orden irrelevante: TRUNCATE ... CASCADE corta las FKs.
const TABLES = [
  'faculty',
  'professional_school',
  'curriculum',
  'course',
  'course_prerequisite',
  'academic_term',
  'section',
  'schedule_slot',
  'app_user',
  'student',
  'enrollment',
  'enrollment_item',
  'payment',
]

/** Deja la base vacía. Corre en beforeEach de cada test file. */
export async function resetDb(): Promise<void> {
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`,
  )
}

// ── Fechas/horas ─────────────────────────────────────────────────────

/** 'HH:MM' → Date @db.Time (epoch UTC), el formato que devuelve Prisma. */
export function timeDate(hhmm: string): Date {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm)
  if (match === null) throw new Error(`Hora inválida: ${hhmm}`)
  return new Date(Date.UTC(1970, 0, 1, Number(match[1]), Number(match[2])))
}

/** Fecha @db.Date (medianoche UTC) a n días de hoy. */
export function dateFromToday(days: number): Date {
  const now = new Date()
  const base = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return new Date(base + days * 86_400_000)
}

// ── Factories ────────────────────────────────────────────────────────

let seq = 0

/** Ciclo OPEN con ventana que incluye hoy (RN-03 ok) por defecto. */
export async function createTerm(
  overrides: Partial<{
    code: string
    status: AcademicTermStatus
    enrollmentStart: Date
    enrollmentEnd: Date
    enrollmentFee: number
  }> = {},
) {
  seq += 1
  return prisma.academicTerm.create({
    data: {
      code: overrides.code ?? `TEST-${seq}`,
      enrollmentStart: overrides.enrollmentStart ?? dateFromToday(-7),
      enrollmentEnd: overrides.enrollmentEnd ?? dateFromToday(7),
      enrollmentFee: overrides.enrollmentFee ?? 350,
      status: overrides.status ?? AcademicTermStatus.OPEN,
    },
  })
}

/** Facultad + escuela nuevas (la escuela necesita su facultad). */
export async function createSchool(code?: string) {
  seq += 1
  const faculty = await prisma.faculty.create({
    data: { code: `F-${seq}`, name: `Facultad ${seq}` },
  })
  const school = await prisma.professionalSchool.create({
    data: {
      facultyId: faculty.id,
      code: code ?? `ESC-${seq}`,
      name: `Escuela ${seq}`,
    },
  })
  return school
}

export async function createCurriculum(schoolId: bigint, code?: string) {
  seq += 1
  return prisma.curriculum.create({
    data: { schoolId, code: code ?? `PLAN-${seq}`, name: `Plan ${seq}` },
  })
}

export async function createCourse(
  curriculumId: bigint,
  overrides: Partial<{ code: string; name: string; credits: number; cycleLevel: number }> = {},
) {
  seq += 1
  return prisma.course.create({
    data: {
      curriculumId,
      code: overrides.code ?? `CUR-${seq}`,
      name: overrides.name ?? `Curso ${seq}`,
      credits: overrides.credits ?? 4,
      cycleLevel: overrides.cycleLevel ?? 1,
    },
  })
}

export async function addPrerequisite(courseId: bigint, prerequisiteCourseId: bigint) {
  return prisma.coursePrerequisite.create({ data: { courseId, prerequisiteCourseId } })
}

export type SlotSpec = { weekday: number; start: string; end: string }

/** Sección con horarios 'HH:MM' y vacantes; default: Lunes 08:00-10:00. */
export async function createSection(
  courseId: bigint,
  termId: bigint,
  overrides: Partial<{
    code: string
    teacher: string
    totalSlots: number
    slots: SlotSpec[]
  }> = {},
) {
  seq += 1
  const slots = overrides.slots ?? [{ weekday: 1, start: '08:00', end: '10:00' }]
  return prisma.section.create({
    data: {
      courseId,
      termId,
      code: overrides.code ?? `SEC-${seq}`,
      teacher: overrides.teacher ?? `Docente ${seq}`,
      totalSlots: overrides.totalSlots ?? 30,
      scheduleSlots: {
        create: slots.map((slot) => ({
          weekday: slot.weekday,
          startTime: timeDate(slot.start),
          endTime: timeDate(slot.end),
        })),
      },
    },
    include: { scheduleSlots: true },
  })
}

/** Estudiante ENABLED sin usuario auth (el servicio opera por studentId). */
export async function createStudent(
  overrides: Partial<{
    studentCode: string
    status: StudentStatus
    schoolId: bigint
    firstName: string
    lastName: string
  }> = {},
) {
  seq += 1
  const schoolId =
    overrides.schoolId ?? (await createSchool(`ESC-${seq}`)).id
  return prisma.student.create({
    data: {
      studentCode: overrides.studentCode ?? `20230${String(seq).padStart(3, '0')}`,
      firstName: overrides.firstName ?? 'Nombre',
      lastName: overrides.lastName ?? 'Apellido',
      status: overrides.status ?? StudentStatus.ENABLED,
      schoolId,
    },
  })
}

/**
 * Matrícula con estado e ítems de las secciones dadas: fabrica la
 * «historia académica» que RN-05 exige (CONFIRMED) o la ocupación de
 * vacantes que RN-06 cuenta (PENDING_PAYMENT / REJECTED / …).
 */
export async function createEnrollmentRecord(input: {
  studentId: bigint
  termId: bigint
  sectionIds: bigint[]
  status: EnrollmentStatus
  code?: string
}) {
  seq += 1
  const term = await prisma.academicTerm.findUniqueOrThrow({
    where: { id: input.termId },
  })
  const student = await prisma.student.findUniqueOrThrow({
    where: { id: input.studentId },
  })
  return prisma.enrollment.create({
    data: {
      studentId: input.studentId,
      termId: input.termId,
      code: input.code ?? `MAT-${term.code}-${student.studentCode}-${seq}`,
      status: input.status,
      amount: term.enrollmentFee,
      items: {
        create: input.sectionIds.map((sectionId) => ({ sectionId })),
      },
    },
  })
}

/** Matrícula CONFIRMED con ítems de las secciones dadas (historia para RN-05). */
export async function createConfirmedEnrollment(input: {
  studentId: bigint
  termId: bigint
  sectionIds: bigint[]
  code?: string
}) {
  return createEnrollmentRecord({
    ...input,
    status: EnrollmentStatus.CONFIRMED,
  })
}
