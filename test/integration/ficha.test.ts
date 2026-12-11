// Tests de integración de la ficha imprimible (F7, T2).
// Cubren S5 (solo el estudiante dueño y solo matrícula CONFIRMED) y S6
// (ficha completa: estudiante, escuela, ciclo, secciones con horarios y
// docentes, importe y pago validado) contra la base dedicada.

import { beforeEach, describe, expect, it } from 'vitest'

import {
  AcademicTermStatus,
  EnrollmentStatus,
  PaymentStatus,
} from '@/app/generated/prisma/enums'
import { summarizeSchedule } from '@/app/academico/secciones/section-format'
import { prisma } from '@/app/lib/db'
import { getConfirmedEnrollmentForStudent } from '@/app/lib/ficha'
import {
  createConfirmedEnrollment,
  createCourse,
  createCurriculum,
  createEnrollmentRecord,
  createSchool,
  createSection,
  createStudent,
  createTerm,
  dateFromToday,
  resetDb,
} from './helpers'

beforeEach(resetDb)

/** Fecha @db.Date como 'YYYY-MM-DD' (Prisma la lee como medianoche UTC). */
function dateKey(value: Date): string {
  return value.toISOString().slice(0, 10)
}

/** Intento de pago de una matrícula (no hay factory compartida: F6 la usa puntual). */
async function createPayment(input: {
  enrollmentId: bigint
  paymentCode: string
  status: PaymentStatus
  bankReference?: string | null
}) {
  const enrollment = await prisma.enrollment.findUniqueOrThrow({
    where: { id: input.enrollmentId },
  })
  return prisma.payment.create({
    data: {
      enrollmentId: input.enrollmentId,
      paymentCode: input.paymentCode,
      amount: enrollment.amount,
      status: input.status,
      bankReference: input.bankReference ?? null,
    },
  })
}

/** Ciclo anterior ya cerrado (más antiguo que el ciclo activo por defecto). */
async function closedTerm(code = '2025-II') {
  return createTerm({
    code,
    status: AcademicTermStatus.CLOSED,
    enrollmentStart: dateFromToday(-400),
    enrollmentEnd: dateFromToday(-380),
  })
}

type WorldOverrides = {
  enrollmentStatus?: EnrollmentStatus
  withValidatedPayment?: boolean
}

/**
 * Mundo de la ficha: escuela, ciclo OPEN, estudiante con curso y sección, y
 * su matrícula en el estado pedido (CONFIRMED por defecto).
 */
async function fichaWorld(overrides: WorldOverrides = {}) {
  const school = await createSchool('ESC-01')
  const term = await createTerm({ code: '2026-I', enrollmentFee: 350 })
  const student = await createStudent({
    studentCode: '20230045',
    schoolId: school.id,
    firstName: 'Ana',
    lastName: 'Quispe',
  })
  const curriculum = await createCurriculum(school.id, 'PLAN-01')
  const course = await createCourse(curriculum.id, {
    code: 'MAT101',
    name: 'Matemática I',
  })
  const section = await createSection(course.id, term.id, {
    code: 'A',
    teacher: 'Docente Uno',
    slots: [
      { weekday: 1, start: '08:00', end: '10:00' },
      { weekday: 3, start: '08:00', end: '10:00' },
    ],
  })
  const enrollment = await createEnrollmentRecord({
    studentId: student.id,
    termId: term.id,
    sectionIds: [section.id],
    // Dos matrículas del mismo estudiante exigen ciclos distintos (RN).
    status: overrides.enrollmentStatus ?? EnrollmentStatus.CONFIRMED,
    code: 'MAT-2026-I-20230045',
  })

  if (overrides.withValidatedPayment !== false) {
    // S13 (F6): intento rechazado previo + el validado que confirma.
    await createPayment({
      enrollmentId: enrollment.id,
      paymentCode: 'UNFV-20261-20230045-1',
      status: PaymentStatus.REJECTED,
      bankReference: null,
    })
    await createPayment({
      enrollmentId: enrollment.id,
      paymentCode: 'UNFV-20261-20230045',
      status: PaymentStatus.VALIDATED,
      bankReference: 'REF-0001',
    })
  }

  return { school, term, student, curriculum, course, section, enrollment }
}

describe('getConfirmedEnrollmentForStudent — ficha del dueño (S6)', () => {
  it('returns the full ficha for the owner by explicit code', async () => {
    const { school, term, student, enrollment } = await fichaWorld()

    const ficha = await getConfirmedEnrollmentForStudent(student.id, enrollment.code)

    expect(ficha).not.toBeNull()
    if (ficha === null) return

    // Estudiante y escuela (S6: no hay campo plan en Student, no se muestra).
    expect(ficha.code).toBe('MAT-2026-I-20230045')
    expect(ficha.status).toBe(EnrollmentStatus.CONFIRMED)
    expect(ficha.student.studentCode).toBe('20230045')
    expect(ficha.student.firstName).toBe('Ana')
    expect(ficha.student.lastName).toBe('Quispe')
    expect(ficha.student.school.name).toBe(school.name)

    // Ciclo: código, ventana de matrícula e importe del ciclo.
    expect(ficha.term.code).toBe('2026-I')
    expect(dateKey(ficha.term.enrollmentStart)).toBe(dateKey(term.enrollmentStart))
    expect(dateKey(ficha.term.enrollmentEnd)).toBe(dateKey(term.enrollmentEnd))
    expect(Number(ficha.amount)).toBe(350)

    // Secciones: curso, docente y horarios.
    expect(ficha.items).toHaveLength(1)
    expect(ficha.items[0].section.code).toBe('A')
    expect(ficha.items[0].section.teacher).toBe('Docente Uno')
    expect(ficha.items[0].section.course.code).toBe('MAT101')
    expect(ficha.items[0].section.course.name).toBe('Matemática I')
    expect(ficha.items[0].section.scheduleSlots).toHaveLength(2)
    // R3-002: el string de horarios que renderiza la ficha (S6), ordenado.
    expect(summarizeSchedule(ficha.items[0].section.scheduleSlots)).toBe(
      'Lun 08:00–10:00 · Mié 08:00–10:00',
    )
  })

  it('surfaces only the VALIDATED payment of the enrollment', async () => {
    const { student, enrollment } = await fichaWorld()

    const ficha = await getConfirmedEnrollmentForStudent(student.id, enrollment.code)

    expect(ficha).not.toBeNull()
    if (ficha === null) return
    expect(ficha.payment).not.toBeNull()
    if (ficha.payment === null) return
    expect(ficha.payment.paymentCode).toBe('UNFV-20261-20230045')
    expect(ficha.payment.bankReference).toBe('REF-0001')
    expect(Number(ficha.payment.amount)).toBe(350)
  })

  it('returns a null payment for a confirmed enrollment without payment rows', async () => {
    const { student, enrollment } = await fichaWorld({ withValidatedPayment: false })

    const ficha = await getConfirmedEnrollmentForStudent(student.id, enrollment.code)

    expect(ficha).not.toBeNull()
    if (ficha === null) return
    expect(ficha.payment).toBeNull()
  })

  it('defaults to the latest CONFIRMED enrollment when no code is given', async () => {
    const { student } = await fichaWorld()
    const older = await closedTerm()
    await createConfirmedEnrollment({
      studentId: student.id,
      termId: older.id,
      sectionIds: [],
      code: 'MAT-2025-II-20230045',
    })

    const ficha = await getConfirmedEnrollmentForStudent(student.id)

    expect(ficha).not.toBeNull()
    if (ficha === null) return
    expect(ficha.code).toBe('MAT-2026-I-20230045')
    expect(ficha.term.code).toBe('2026-I')
  })

  it('skips non-confirmed enrollments when picking the default', async () => {
    const { student } = await fichaWorld()
    const newer = await createTerm({
      code: '2026-II',
      enrollmentStart: dateFromToday(30),
      enrollmentEnd: dateFromToday(60),
    })
    await createEnrollmentRecord({
      studentId: student.id,
      termId: newer.id,
      sectionIds: [],
      status: EnrollmentStatus.PENDING_PAYMENT,
      code: 'MAT-2026-II-20230045',
    })

    const ficha = await getConfirmedEnrollmentForStudent(student.id)

    expect(ficha).not.toBeNull()
    if (ficha === null) return
    expect(ficha.code).toBe('MAT-2026-I-20230045')
  })
})

describe('getConfirmedEnrollmentForStudent — guardas (S5)', () => {
  it('returns null for another student code (ownership guard)', async () => {
    const { student, enrollment } = await fichaWorld()
    const otherSchool = await createSchool('ESC-02')
    const otherStudent = await createStudent({
      studentCode: '20230099',
      schoolId: otherSchool.id,
    })

    expect(
      await getConfirmedEnrollmentForStudent(otherStudent.id, enrollment.code),
    ).toBeNull()
    // La guarda no rompe la lectura legítima del dueño.
    expect(await getConfirmedEnrollmentForStudent(student.id, enrollment.code)).not.toBeNull()
  })

  it('returns null for a PENDING_PAYMENT enrollment even for the owner', async () => {
    const { student, enrollment } = await fichaWorld({
      enrollmentStatus: EnrollmentStatus.PENDING_PAYMENT,
      withValidatedPayment: false,
    })

    expect(
      await getConfirmedEnrollmentForStudent(student.id, enrollment.code),
    ).toBeNull()
    expect(await getConfirmedEnrollmentForStudent(student.id)).toBeNull()
  })

  it('returns null for an IN_PAYMENT_VALIDATION enrollment even for the owner', async () => {
    const { student, enrollment } = await fichaWorld({
      enrollmentStatus: EnrollmentStatus.IN_PAYMENT_VALIDATION,
      withValidatedPayment: false,
    })

    expect(
      await getConfirmedEnrollmentForStudent(student.id, enrollment.code),
    ).toBeNull()
  })

  it('returns null for a nonexistent code', async () => {
    const { student } = await fichaWorld()

    expect(
      await getConfirmedEnrollmentForStudent(student.id, 'MAT-9999-X-00000000'),
    ).toBeNull()
  })

  it('returns null for a student without enrollments', async () => {
    const school = await createSchool('ESC-03')
    const student = await createStudent({ studentCode: '20230100', schoolId: school.id })

    expect(await getConfirmedEnrollmentForStudent(student.id)).toBeNull()
  })
})
