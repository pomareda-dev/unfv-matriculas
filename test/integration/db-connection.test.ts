// Smoke test de la infra de integración (F5, T2): prueba que la base
// dedicada está migrada, que `app/lib/db` conecta a ella vía
// TEST_DATABASE_URL y que el TRUNCATE del beforeEach deja la base vacía.

import { describe, expect, it } from 'vitest'

import { prisma } from '@/app/lib/db'

import {
  createSection,
  createStudent,
  createTerm,
  createCurriculum,
  createCourse,
  createSchool,
  resetDb,
} from './helpers'

describe('infraestructura de integración', () => {
  it('conecta a la base dedicada y responde consultas crudas', async () => {
    const rows = await prisma.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`
    expect(rows.length).toBe(1)
  })

  it('crea fixtures completos y los lee de vuelta', async () => {
    const school = await createSchool()
    const curriculum = await createCurriculum(school.id)
    const course = await createCourse(curriculum.id)
    const term = await createTerm({ code: 'SMOKE-1' })
    const section = await createSection(course.id, term.id, {
      slots: [{ weekday: 2, start: '09:00', end: '11:00' }],
    })
    const student = await createStudent()

    expect(section.totalSlots).toBe(30)
    expect(section.scheduleSlots[0].weekday).toBe(2)
    expect(section.scheduleSlots[0].startTime.toISOString()).toBe(
      '1970-01-01T09:00:00.000Z',
    )

    const stored = await prisma.section.findUniqueOrThrow({
      where: { id: section.id },
      include: { scheduleSlots: true, course: true },
    })
    expect(stored.course.code).toBe(course.code)
    expect(stored.scheduleSlots.length).toBe(1)

    const found = await prisma.student.findUniqueOrThrow({
      where: { id: student.id },
    })
    expect(found.studentCode).toBe(student.studentCode)
  })

  it('resetDb deja la base vacía entre tests', async () => {
    await resetDb()
    const [sections, students, terms] = await Promise.all([
      prisma.section.count(),
      prisma.student.count(),
      prisma.academicTerm.count(),
    ])
    expect(sections).toBe(0)
    expect(students).toBe(0)
    expect(terms).toBe(0)

    // El test anterior creó SMOKE-1: tras el truncate se puede reutilizar
    // el mismo código único sin conflicto.
    const term = await createTerm({ code: 'SMOKE-1' })
    expect(term.code).toBe('SMOKE-1')
    await resetDb()
  })
})
