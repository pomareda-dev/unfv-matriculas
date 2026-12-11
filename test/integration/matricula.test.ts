// Tests de integración del registro de matrícula (F5, T3): cada RN-03..08
// se cubre contra la base dedicada, con el servicio real en transacción.

import { beforeEach, describe, expect, it } from 'vitest'

import { AcademicTermStatus, EnrollmentStatus, StudentStatus } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import {
  createCurriculum,
  createCourse,
  createEnrollmentRecord,
  createSchool,
  createSection,
  createStudent,
  createTerm,
  dateFromToday,
  resetDb,
} from './helpers'

// El servicio llega con T3: este import rompe hasta que exista (RED).
import { MAX_SELECTION_SECTIONS, registerEnrollment } from '@/app/lib/matricula-service'

async function world() {
  const school = await createSchool()
  const curriculum = await createCurriculum(school.id)
  const term = await createTerm({ code: '2026-I', enrollmentFee: 350 })
  const student = await createStudent({ studentCode: '20230001' })
  return { school, curriculum, term, student }
}

beforeEach(resetDb)

describe('registerEnrollment — happy path (RF-06)', () => {
  it('registers PENDING_PAYMENT with items, code and fee copy (RN-08)', async () => {
    const { curriculum, term, student } = await world()
    const c1 = await createCourse(curriculum.id, { code: 'C1' })
    const c2 = await createCourse(curriculum.id, { code: 'C2' })
    const sA = await createSection(c1.id, term.id, {
      code: 'A',
      slots: [{ weekday: 1, start: '08:00', end: '10:00' }],
    })
    const sB = await createSection(c2.id, term.id, {
      code: 'B',
      slots: [{ weekday: 1, start: '10:00', end: '12:00' }],
    })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [sA.id, sB.id],
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.code).toBe('MAT-2026-I-20230001')
    expect(Number(result.amount)).toBe(350)

    const stored = await prisma.enrollment.findUniqueOrThrow({
      where: { id: BigInt(result.enrollmentId) },
      include: { items: true, term: true },
    })
    expect(stored.status).toBe(EnrollmentStatus.PENDING_PAYMENT)
    expect(stored.code).toBe('MAT-2026-I-20230001')
    expect(stored.amount.equals(stored.term.enrollmentFee)).toBe(true) // RN-08
    expect(stored.items.map((i) => i.sectionId).sort()).toEqual(
      [sA.id, sB.id].sort(),
    )

    // La matrícula pendiente ocupa vacante (decisión RN-06, doc 02 §4).
    const occupied = await prisma.enrollmentItem.count({ where: { sectionId: sA.id } })
    expect(occupied).toBe(1)
  })

  it('deduplicates repeated section ids in the input', async () => {
    const { curriculum, term, student } = await world()
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, { code: 'A' })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id, section.id],
    })

    expect(result.ok).toBe(true)
    const items = await prisma.enrollmentItem.count({ where: { sectionId: section.id } })
    expect(items).toBe(1)
  })
})

describe('registerEnrollment — RN-03 periodo habilitado', () => {
  it('rejects a CLOSED term inside its window', async () => {
    const { curriculum, student } = await world()
    const term = await createTerm({ code: '2026-C', status: AcademicTermStatus.CLOSED })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, { code: 'A' })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'RN-03' })
    expect(await prisma.enrollment.count()).toBe(0)
  })

  it('rejects an OPEN term whose window already ended', async () => {
    const { curriculum, student } = await world()
    const term = await createTerm({
      code: '2026-P',
      enrollmentStart: dateFromToday(-10),
      enrollmentEnd: dateFromToday(-1),
    })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, { code: 'A' })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'RN-03' })
  })

  it('rejects an OPEN term whose window has not started', async () => {
    const { curriculum, student } = await world()
    const term = await createTerm({
      code: '2026-F',
      enrollmentStart: dateFromToday(1),
      enrollmentEnd: dateFromToday(10),
    })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, { code: 'A' })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'RN-03' })
  })
})

describe('registerEnrollment — RN-04 estudiante habilitado', () => {
  it('rejects a DISABLED student', async () => {
    const { curriculum, term } = await world()
    const student = await createStudent({ status: StudentStatus.DISABLED })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, { code: 'A' })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'RN-04' })
    expect(await prisma.enrollment.count()).toBe(0)
  })
})

describe('registerEnrollment — RN-05 prerrequisitos', () => {
  async function prereqWorld() {
    const { curriculum, term, student } = await world()
    const c1 = await createCourse(curriculum.id, { code: 'C1' })
    const c2 = await createCourse(curriculum.id, { code: 'C2' })
    return { curriculum, term, student, c1, c2 }
  }

  it('rejects when a prerequisite was never confirmed', async () => {
    const { term, student, c1, c2 } = await prereqWorld()
    await prisma.coursePrerequisite.create({
      data: { courseId: c2.id, prerequisiteCourseId: c1.id },
    })
    const section = await createSection(c2.id, term.id, { code: 'A' })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'RN-05' })
    if (!result.ok) expect(result.message).toContain('C1')
  })

  it('accepts when the prerequisite is CONFIRMED in an earlier term', async () => {
    const { term, student, c1, c2 } = await prereqWorld()
    await prisma.coursePrerequisite.create({
      data: { courseId: c2.id, prerequisiteCourseId: c1.id },
    })
    const previousTerm = await createTerm({
      code: '2025-II',
      enrollmentStart: dateFromToday(-90),
      enrollmentEnd: dateFromToday(-60),
    })
    const c1Section = await createSection(c1.id, previousTerm.id, { code: 'PREV' })
    await createEnrollmentRecord({
      studentId: student.id,
      termId: previousTerm.id,
      sectionIds: [c1Section.id],
      status: EnrollmentStatus.CONFIRMED,
    })
    const section = await createSection(c2.id, term.id, { code: 'A' })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result.ok).toBe(true)
  })

  it('ignores prerequisites confirmed in a later term', async () => {
    const { term, student, c1, c2 } = await prereqWorld()
    await prisma.coursePrerequisite.create({
      data: { courseId: c2.id, prerequisiteCourseId: c1.id },
    })
    const laterTerm = await createTerm({
      code: '2026-II',
      enrollmentStart: dateFromToday(60),
      enrollmentEnd: dateFromToday(90),
    })
    const c1Section = await createSection(c1.id, laterTerm.id, { code: 'LATER' })
    await createEnrollmentRecord({
      studentId: student.id,
      termId: laterTerm.id,
      sectionIds: [c1Section.id],
      status: EnrollmentStatus.CONFIRMED,
    })
    const section = await createSection(c2.id, term.id, { code: 'A' })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'RN-05' })
  })

  it('reports every missing prerequisite of a course', async () => {
    const { curriculum, term, student, c1, c2 } = await prereqWorld()
    const c0 = await createCourse(curriculum.id, { code: 'C0' })
    await prisma.coursePrerequisite.create({
      data: { courseId: c2.id, prerequisiteCourseId: c1.id },
    })
    await prisma.coursePrerequisite.create({
      data: { courseId: c2.id, prerequisiteCourseId: c0.id },
    })
    const section = await createSection(c2.id, term.id, { code: 'A' })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'RN-05' })
    if (!result.ok) {
      expect(result.message).toContain('C1')
      expect(result.message).toContain('C0')
    }
  })
})

describe('registerEnrollment — RN-06 vacantes', () => {
  it('rejects when the last slot is taken by a pending enrollment', async () => {
    const { curriculum, term, student } = await world()
    const other = await createStudent({ studentCode: '20230002' })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, { code: 'A', totalSlots: 1 })
    await createEnrollmentRecord({
      studentId: other.id,
      termId: term.id,
      sectionIds: [section.id],
      status: EnrollmentStatus.PENDING_PAYMENT,
    })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'RN-06' })
    if (!result.ok) expect(result.message).toContain('A')
    expect(await prisma.enrollment.count()).toBe(1)
  })

  it('frees the slot when the existing enrollment is REJECTED', async () => {
    const { curriculum, term, student } = await world()
    const other = await createStudent({ studentCode: '20230002' })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, { code: 'A', totalSlots: 1 })
    await createEnrollmentRecord({
      studentId: other.id,
      termId: term.id,
      sectionIds: [section.id],
      status: EnrollmentStatus.REJECTED,
    })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result.ok).toBe(true)
  })

  it('rejects a section with zero total slots', async () => {
    const { curriculum, term, student } = await world()
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, { code: 'A', totalSlots: 0 })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'RN-06' })
  })
})

describe('registerEnrollment — RN-07 cruces de horario', () => {
  it('rejects two sections whose slots overlap', async () => {
    const { curriculum, term, student } = await world()
    const c1 = await createCourse(curriculum.id, { code: 'C1' })
    const c2 = await createCourse(curriculum.id, { code: 'C2' })
    const sA = await createSection(c1.id, term.id, {
      code: 'A',
      slots: [{ weekday: 3, start: '08:00', end: '10:00' }],
    })
    const sB = await createSection(c2.id, term.id, {
      code: 'B',
      slots: [{ weekday: 3, start: '09:00', end: '11:00' }],
    })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [sA.id, sB.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'RN-07' })
    if (!result.ok) {
      expect(result.message).toContain('A')
      expect(result.message).toContain('B')
    }
    expect(await prisma.enrollment.count()).toBe(0)
  })

  it('accepts back-to-back sections on the same day', async () => {
    const { curriculum, term, student } = await world()
    const c1 = await createCourse(curriculum.id, { code: 'C1' })
    const c2 = await createCourse(curriculum.id, { code: 'C2' })
    const sA = await createSection(c1.id, term.id, {
      code: 'A',
      slots: [{ weekday: 2, start: '08:00', end: '10:00' }],
    })
    const sB = await createSection(c2.id, term.id, {
      code: 'B',
      slots: [{ weekday: 2, start: '10:00', end: '12:00' }],
    })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [sA.id, sB.id],
    })

    expect(result.ok).toBe(true)
  })
})

describe('registerEnrollment — unicidad de la matrícula', () => {
  it('blocks a second enrollment of the same student in the same term', async () => {
    const { curriculum, term, student } = await world()
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, { code: 'A' })
    await createEnrollmentRecord({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
      status: EnrollmentStatus.PENDING_PAYMENT,
    })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'UNICIDAD' })
  })

  it('rejects two sections of the same course in one selection', async () => {
    const { curriculum, term, student } = await world()
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const sA = await createSection(course.id, term.id, {
      code: 'A',
      slots: [{ weekday: 1, start: '08:00', end: '10:00' }],
    })
    const sB = await createSection(course.id, term.id, {
      code: 'B',
      slots: [{ weekday: 2, start: '08:00', end: '10:00' }],
    })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [sA.id, sB.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'UNICIDAD' })
    if (!result.ok) expect(result.message).toContain('C1')
  })
})

describe('registerEnrollment — selección inválida', () => {
  it('rejects an empty selection', async () => {
    const { term, student } = await world()

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [],
    })

    expect(result).toMatchObject({ ok: false, rule: 'SELECCION' })
  })

  it('rejects a selection above the section cap before taking any lock (R1-001)', async () => {
    const { term, student } = await world()

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: Array.from({ length: MAX_SELECTION_SECTIONS + 1 }, (_, i) => BigInt(i + 1)),
    })

    expect(result).toMatchObject({ ok: false, rule: 'SELECCION' })
    if (!result.ok) {
      expect(result.message).toContain(String(MAX_SELECTION_SECTIONS))
    }
    expect(await prisma.enrollment.count()).toBe(0)
  })

  it('rejects a section id that does not exist', async () => {
    const { term, student } = await world()

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [BigInt(999)],
    })

    expect(result).toMatchObject({ ok: false, rule: 'SELECCION' })
  })

  it('rejects a section belonging to another term', async () => {
    const { curriculum, term, student } = await world()
    const otherTerm = await createTerm({ code: '2026-II' })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, otherTerm.id, { code: 'A' })

    const result = await registerEnrollment({
      studentId: student.id,
      termId: term.id,
      sectionIds: [section.id],
    })

    expect(result).toMatchObject({ ok: false, rule: 'SELECCION' })
  })
})
