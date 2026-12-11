import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  AcademicTermStatus,
  EnrollmentStatus,
} from '@/app/generated/prisma/enums'

const mocks = vi.hoisted(() => ({
  sectionFindMany: vi.fn(),
  academicTermFindMany: vi.fn(),
  studentFindFirst: vi.fn(),
}))

// The lib only reaches the database through prisma; tests replace it
// with in-memory fakes (same pattern as session.test.ts).
vi.mock('@/app/lib/db', () => ({
  prisma: {
    section: { findMany: mocks.sectionFindMany },
    academicTerm: { findMany: mocks.academicTermFindMany },
    student: { findFirst: mocks.studentFindFirst },
  },
}))

import {
  OCCUPYING_STATUSES,
  computeFreeSlots,
  getOfferTerms,
  getStudentForUser,
  getTermOffer,
  groupOfferBySchool,
  pickActiveTerm,
  resolveDefaultTerm,
  toOfferSection,
} from '../oferta'

// ── Fixtures ────────────────────────────────────────────────────────

function term(overrides: Record<string, unknown> = {}) {
  return {
    id: BigInt(1),
    code: '2026-I',
    status: AcademicTermStatus.OPEN,
    enrollmentStart: new Date('2026-03-01'),
    enrollmentEnd: new Date('2026-03-31'),
    enrollmentFee: BigInt(350),
    ...overrides,
  }
}

function slot(weekday: number, startHour: number, endHour: number) {
  return {
    weekday,
    startTime: new Date(Date.UTC(2000, 0, 1, startHour, 0)),
    endTime: new Date(Date.UTC(2000, 0, 1, endHour, 0)),
  }
}

function sectionRow(overrides: Record<string, unknown> = {}) {
  return {
    id: BigInt(100),
    code: 'A',
    teacher: 'Mg. Verónica Llerena Campos',
    totalSlots: 28,
    course: {
      code: 'AD301',
      name: 'Administración Estratégica',
      credits: 4,
      cycleLevel: 6,
      curriculum: {
        school: { id: BigInt(2), code: 'ADM', name: 'Administración' },
      },
    },
    scheduleSlots: [slot(1, 8, 10), slot(3, 8, 10)],
    _count: { enrollmentItems: 3 },
    ...overrides,
  }
}

// ── Regla de ocupación (S3) ─────────────────────────────────────────

describe('OCCUPYING_STATUSES (regla de vacante ocupada)', () => {
  it('covers exactly the non-rejected enrollment statuses', () => {
    expect([...OCCUPYING_STATUSES].sort()).toEqual(
      [
        EnrollmentStatus.PENDING_PAYMENT,
        EnrollmentStatus.IN_PAYMENT_VALIDATION,
        EnrollmentStatus.CONFIRMED,
      ].sort(),
    )
    expect(OCCUPYING_STATUSES).not.toContain(EnrollmentStatus.REJECTED)
  })
})

describe('computeFreeSlots', () => {
  it('subtracts occupied slots from the section capacity', () => {
    expect(computeFreeSlots(28, 3)).toBe(25)
    expect(computeFreeSlots(28, 28)).toBe(0)
  })

  it('never renders negative free slots for an overbooked section', () => {
    expect(computeFreeSlots(10, 12)).toBe(0)
  })
})

// ── Ciclo activo (S3: OPEN más reciente) ────────────────────────────

describe('pickActiveTerm', () => {
  it('returns null when no term is OPEN', () => {
    expect(
      pickActiveTerm([
        term({ id: BigInt(1), status: AcademicTermStatus.PLANNED }),
        term({ id: BigInt(2), status: AcademicTermStatus.CLOSED }),
      ]),
    ).toBeNull()
  })

  it('picks the OPEN term with the latest enrollmentEnd', () => {
    const latest = term({
      id: BigInt(5),
      code: '2026-II',
      enrollmentEnd: new Date('2026-09-30'),
    })
    const result = pickActiveTerm([
      term({ id: BigInt(4), enrollmentEnd: new Date('2026-03-31') }),
      latest,
      term({ id: BigInt(6), status: AcademicTermStatus.PLANNED }),
    ])
    expect(result?.id).toBe(BigInt(5))
  })

  it('tie-breaks on enrollmentStart and then code', () => {
    const laterStart = term({
      id: BigInt(7),
      code: '2027-I',
      enrollmentStart: new Date('2026-08-15'),
    })
    expect(
      pickActiveTerm([
        term({ id: BigInt(8), enrollmentStart: new Date('2026-08-01') }),
        laterStart,
      ])?.id,
    ).toBe(BigInt(7))
  })
})

describe('resolveDefaultTerm', () => {
  it('prefers the active OPEN term over the most recent listed one', () => {
    const active = term({ id: BigInt(9), enrollmentEnd: new Date('2026-03-31') })
    const closedRecent = term({
      id: BigInt(10),
      status: AcademicTermStatus.CLOSED,
      enrollmentEnd: new Date('2027-03-31'),
    })
    expect(
      resolveDefaultTerm([closedRecent, active])?.id,
    ).toBe(BigInt(9))
  })

  it('falls back to the first listed term when nothing is OPEN', () => {
    const planned = term({ id: BigInt(11), status: AcademicTermStatus.PLANNED })
    expect(resolveDefaultTerm([planned])?.id).toBe(BigInt(11))
    expect(resolveDefaultTerm([])).toBeNull()
  })
})

// ── Vista de sección y agrupación por escuela ───────────────────────

describe('toOfferSection', () => {
  it('maps a query row to the offer view with free slots and string ids', () => {
    const view = toOfferSection(sectionRow())
    expect(view).toMatchObject({
      id: '100',
      sectionCode: 'A',
      teacher: 'Mg. Verónica Llerena Campos',
      courseCode: 'AD301',
      courseName: 'Administración Estratégica',
      credits: 4,
      cycleLevel: 6,
      totalSlots: 28,
      occupiedSlots: 3,
      freeSlots: 25,
      school: { id: '2', code: 'ADM', name: 'Administración' },
    })
    expect(view.scheduleSlots).toHaveLength(2)
  })
})

describe('groupOfferBySchool', () => {
  it('groups sections under their school, ordered by school name', () => {
    const views = [
      toOfferSection(sectionRow()), // Administración
      toOfferSection(
        sectionRow({
          id: BigInt(101),
          course: {
            ...sectionRow().course,
            curriculum: {
              school: { id: BigInt(3), code: 'IS', name: 'Ingeniería de Sistemas' },
            },
          },
        }),
      ),
      toOfferSection(
        sectionRow({ id: BigInt(102), code: 'B' }), // same school, keeps order
      ),
    ]
    const groups = groupOfferBySchool(views)
    expect(groups.map((g) => g.schoolName)).toEqual([
      'Administración',
      'Ingeniería de Sistemas',
    ])
    expect(groups[0].sections.map((s) => s.id)).toEqual(['100', '102'])
    expect(groups[1].sections).toHaveLength(1)
  })

  it('returns an empty list for an empty offer', () => {
    expect(groupOfferBySchool([])).toEqual([])
  })
})

// ── Consultas (helpers de Prisma con la regla aplicada) ─────────────

describe('getTermOffer', () => {
  beforeEach(() => {
    mocks.sectionFindMany.mockReset()
  })

  it('filters by school and counts only occupying enrollments', async () => {
    mocks.sectionFindMany.mockResolvedValue([sectionRow()])
    await getTermOffer(BigInt(1), BigInt(2))

    const call = mocks.sectionFindMany.mock.calls[0][0]
    expect(call.where).toEqual({
      termId: BigInt(1),
      course: { curriculum: { schoolId: BigInt(2) } },
    })
    expect(call.where._count).toBeUndefined()
    expect(
      call.include._count.select.enrollmentItems.where.enrollment.status.in,
    ).toEqual([...OCCUPYING_STATUSES])
    expect(call.orderBy).toEqual([{ course: { code: 'asc' } }, { code: 'asc' }])
  })

  it('queries every school when no school filter is given', async () => {
    mocks.sectionFindMany.mockResolvedValue([])
    await getTermOffer(BigInt(1), null)

    const call = mocks.sectionFindMany.mock.calls[0][0]
    expect(call.where).toEqual({ termId: BigInt(1) })
  })
})

describe('getOfferTerms', () => {
  it('lists only terms with sections, latest first', async () => {
    mocks.academicTermFindMany.mockResolvedValue([term()])
    await getOfferTerms()

    const call = mocks.academicTermFindMany.mock.calls[0][0]
    expect(call.where).toEqual({ sections: { some: {} } })
    expect(call.orderBy).toEqual([
      { enrollmentEnd: 'desc' },
      { enrollmentStart: 'desc' },
      { code: 'desc' },
    ])
  })
})

describe('getStudentForUser', () => {
  it('looks up the student linked to the session user', async () => {
    mocks.studentFindFirst.mockReset()
    mocks.studentFindFirst.mockResolvedValue({
      id: BigInt(20),
      schoolId: BigInt(2),
      userId: BigInt(10),
    })
    const student = await getStudentForUser(BigInt(10))

    expect(mocks.studentFindFirst).toHaveBeenCalledWith({
      where: { userId: BigInt(10) },
      include: { school: true },
    })
    expect(student?.schoolId).toBe(BigInt(2))
  })
})
