// Test concurrente de RN-06 (F5, T4): la última vacante no se sobrevende.
//
// Varias matrículas paralelas compiten por la misma sección: el
// `SELECT ... FOR UPDATE` del servicio serializa el recuento y el INSERT,
// así que exactamente `totalSlots` registros ganan y el resto recibe el
// rechazo RN-06. Se prueban también la carrera del doble envío del mismo
// estudiante (unique student+term) y que el lock no sobrerrestringe cuando
// hay vacantes para todos.

import { beforeEach, describe, expect, it } from 'vitest'

import { prisma } from '@/app/lib/db'
import { registerEnrollment } from '@/app/lib/matricula-service'

import {
  createCurriculum,
  createCourse,
  createSchool,
  createSection,
  createStudent,
  createTerm,
  resetDb,
} from './helpers'

beforeEach(resetDb)

describe('RN-06 concurrencia: FOR UPDATE en la última vacante', () => {
  it('two parallel registrations for one slot: exactly one wins', async () => {
    const school = await createSchool()
    const curriculum = await createCurriculum(school.id)
    const term = await createTerm({ code: '2026-I' })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, {
      code: 'A',
      totalSlots: 1,
    })
    const s1 = await createStudent({ studentCode: '20230001' })
    const s2 = await createStudent({ studentCode: '20230002' })

    const [r1, r2] = await Promise.all([
      registerEnrollment({ studentId: s1.id, termId: term.id, sectionIds: [section.id] }),
      registerEnrollment({ studentId: s2.id, termId: term.id, sectionIds: [section.id] }),
    ])

    const results = [r1, r2]
    const winners = results.filter((r) => r.ok)
    const losers = results.filter((r) => !r.ok)

    expect(winners).toHaveLength(1)
    expect(losers).toHaveLength(1)
    expect(losers[0]).toMatchObject({ ok: false, rule: 'RN-06' })

    // La base quedó consistente: una sola vacante ocupada.
    const occupied = await prisma.enrollmentItem.count({ where: { sectionId: section.id } })
    expect(occupied).toBe(1)
    expect(await prisma.enrollment.count()).toBe(1)
  })

  it('ten parallel registrations for three slots: exactly three win', async () => {
    const school = await createSchool()
    const curriculum = await createCurriculum(school.id)
    const term = await createTerm({ code: '2026-I' })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, {
      code: 'A',
      totalSlots: 3,
    })
    const students = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        createStudent({ studentCode: `202300${String(i + 1).padStart(2, '0')}` }),
      ),
    )

    const results = await Promise.all(
      students.map((student) =>
        registerEnrollment({
          studentId: student.id,
          termId: term.id,
          sectionIds: [section.id],
        }),
      ),
    )

    expect(results.filter((r) => r.ok)).toHaveLength(3)
    expect(results.filter((r) => !r.ok && r.rule === 'RN-06')).toHaveLength(7)

    const occupied = await prisma.enrollmentItem.count({ where: { sectionId: section.id } })
    expect(occupied).toBe(3) // nunca más que totalSlots
  })

  it('parallel registrations fit when there are slots for everyone', async () => {
    const school = await createSchool()
    const curriculum = await createCurriculum(school.id)
    const term = await createTerm({ code: '2026-I' })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, {
      code: 'A',
      totalSlots: 5,
    })
    const students = await Promise.all([
      createStudent({ studentCode: '20230001' }),
      createStudent({ studentCode: '20230002' }),
    ])

    const results = await Promise.all(
      students.map((student) =>
        registerEnrollment({
          studentId: student.id,
          termId: term.id,
          sectionIds: [section.id],
        }),
      ),
    )

    expect(results.every((r) => r.ok)).toBe(true)
    const occupied = await prisma.enrollmentItem.count({ where: { sectionId: section.id } })
    expect(occupied).toBe(2)
  })
})

describe('concurrencia: doble envío del mismo estudiante', () => {
  it('parallel duplicate submissions leave one enrollment', async () => {
    const school = await createSchool()
    const curriculum = await createCurriculum(school.id)
    const term = await createTerm({ code: '2026-I' })
    const course = await createCourse(curriculum.id, { code: 'C1' })
    const section = await createSection(course.id, term.id, { code: 'A' })
    const student = await createStudent({ studentCode: '20230001' })

    const [r1, r2] = await Promise.all([
      registerEnrollment({ studentId: student.id, termId: term.id, sectionIds: [section.id] }),
      registerEnrollment({ studentId: student.id, termId: term.id, sectionIds: [section.id] }),
    ])

    // Exactamente un registro sobrevive (unique student_id+term_id); el
    // otro llega al chequeo posterior al lock o choca el constraint:
    // en ambos casos, rechazo de unicidad y sin escritura duplicada.
    const results = [r1, r2]
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    const loser = results.find((r) => !r.ok)
    expect(loser).toMatchObject({ ok: false, rule: 'UNICIDAD' })

    expect(await prisma.enrollment.count()).toBe(1)
    const occupied = await prisma.enrollmentItem.count({ where: { sectionId: section.id } })
    expect(occupied).toBe(1)
  })

  it('disjoint parallel submissions: the constraint backstop maps the loser to UNICIDAD (R3-UNIQUE-COVERAGE)', async () => {
    const school = await createSchool()
    const curriculum = await createCurriculum(school.id)
    const term = await createTerm({ code: '2026-I' })
    const courseA = await createCourse(curriculum.id, { code: 'CA' })
    const courseB = await createCourse(curriculum.id, { code: 'CB' })
    // Secciones disjuntas: NINGÚN lock compartido serializa las dos
    // transacciones, así que el perdedor llega al INSERT y choca contra
    // el constraint unique(student_id, term_id) (o el código derivado).
    const sectionA = await createSection(courseA.id, term.id, {
      code: 'A',
      slots: [{ weekday: 1, start: '08:00', end: '10:00' }],
    })
    const sectionB = await createSection(courseB.id, term.id, {
      code: 'B',
      slots: [{ weekday: 2, start: '08:00', end: '10:00' }],
    })
    const student = await createStudent({ studentCode: '20230001' })

    const [r1, r2] = await Promise.all([
      registerEnrollment({
        studentId: student.id,
        termId: term.id,
        sectionIds: [sectionA.id],
      }),
      registerEnrollment({
        studentId: student.id,
        termId: term.id,
        sectionIds: [sectionB.id],
      }),
    ])

    const results = [r1, r2]
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    const loser = results.find((r) => !r.ok)
    expect(loser).toMatchObject({ ok: false, rule: 'UNICIDAD' })

    // Sin escrituras parciales del perdedor: una sola matrícula y un item.
    expect(await prisma.enrollment.count()).toBe(1)
    const items = await prisma.enrollmentItem.count({
      where: { sectionId: { in: [sectionA.id, sectionB.id] } },
    })
    expect(items).toBe(1)
  })
})
