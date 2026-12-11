import { describe, expect, it } from 'vitest'

import { AcademicTermStatus } from '@/app/generated/prisma/enums'

import {
  buildEnrollmentCode,
  findDuplicatedCourseSections,
  findScheduleConflicts,
  findUnmetPrerequisites,
  isTermEnrollmentOpen,
  readSelectedSectionIds,
  timeMinutes,
} from '../matricula'

// Fechas del ciclo: @db.Date llega como Date a medianoche UTC.
const term = (status: AcademicTermStatus) => ({
  status,
  enrollmentStart: new Date('2026-03-02T00:00:00.000Z'),
  enrollmentEnd: new Date('2026-03-20T00:00:00.000Z'),
})

describe('isTermEnrollmentOpen (RN-03)', () => {
  it('accepts today inside the window with status OPEN', () => {
    const now = new Date('2026-03-10T00:00:00.000Z')
    expect(isTermEnrollmentOpen(term(AcademicTermStatus.OPEN), now)).toBe(true)
  })

  it('accepts the first and last day of the window (inclusive bounds)', () => {
    expect(
      isTermEnrollmentOpen(term(AcademicTermStatus.OPEN), new Date('2026-03-02T00:00:00.000Z')),
    ).toBe(true)
    expect(
      isTermEnrollmentOpen(term(AcademicTermStatus.OPEN), new Date('2026-03-20T00:00:00.000Z')),
    ).toBe(true)
  })

  it('ignores the time of day: any hour of an in-window day is in window', () => {
    const now = new Date('2026-03-10T18:45:00.000Z')
    expect(isTermEnrollmentOpen(term(AcademicTermStatus.OPEN), now)).toBe(true)
  })

  it('rejects dates before the window starts', () => {
    expect(
      isTermEnrollmentOpen(term(AcademicTermStatus.OPEN), new Date('2026-03-01T23:59:59.000Z')),
    ).toBe(false)
  })

  it('rejects dates after the window ends', () => {
    expect(
      isTermEnrollmentOpen(term(AcademicTermStatus.OPEN), new Date('2026-03-21T00:00:00.000Z')),
    ).toBe(false)
  })

  it('rejects terms that are not OPEN even inside the window', () => {
    const now = new Date('2026-03-10T00:00:00.000Z')
    expect(isTermEnrollmentOpen(term(AcademicTermStatus.PLANNED), now)).toBe(false)
    expect(isTermEnrollmentOpen(term(AcademicTermStatus.CLOSED), now)).toBe(false)
  })
})

describe('timeMinutes', () => {
  it('converts a Date to minutes of day using UTC components', () => {
    expect(timeMinutes(new Date('1970-01-01T08:30:00.000Z'))).toBe(8 * 60 + 30)
    expect(timeMinutes(new Date('1970-01-01T00:00:00.000Z'))).toBe(0)
    expect(timeMinutes(new Date('1970-01-01T23:59:00.000Z'))).toBe(23 * 60 + 59)
  })
})

describe('findScheduleConflicts (RN-07)', () => {
  const slot = (
    sectionId: string,
    weekday: number,
    startMinutes: number,
    endMinutes: number,
  ) => ({ sectionId, sectionCode: sectionId, courseCode: 'C1', weekday, startMinutes, endMinutes })

  it('returns null for an empty selection', () => {
    expect(findScheduleConflicts([])).toBeNull()
  })

  it('returns null for slots on different weekdays', () => {
    expect(
      findScheduleConflicts([slot('A', 1, 480, 600), slot('B', 2, 480, 600)]),
    ).toBeNull()
  })

  it('returns null for back-to-back slots on the same day', () => {
    expect(
      findScheduleConflicts([slot('A', 1, 480, 600), slot('B', 1, 600, 720)]),
    ).toBeNull()
  })

  it('detects an overlap on the same weekday', () => {
    const conflict = findScheduleConflicts([
      slot('A', 1, 480, 660),
      slot('B', 1, 600, 720),
    ])
    expect(conflict).not.toBeNull()
    expect(conflict?.a.sectionCode).toBe('A')
    expect(conflict?.b.sectionCode).toBe('B')
  })

  it('detects identical slots as a conflict', () => {
    expect(
      findScheduleConflicts([slot('A', 3, 480, 600), slot('B', 3, 480, 600)]),
    ).not.toBeNull()
  })

  it('checks pairs across all slots, not only adjacent ones', () => {
    const conflict = findScheduleConflicts([
      slot('A', 1, 480, 600),
      slot('B', 1, 610, 720),
      slot('C', 1, 500, 520),
    ])
    expect(conflict).not.toBeNull()
    expect(conflict?.b.sectionCode).toBe('C')
  })

  it('ignores overlaps between slots of the same section (by id)', () => {
    // Same section is validated at CRUD time (F2); the enrollment rule only
    // compares slots belonging to different sections of the selection.
    expect(
      findScheduleConflicts([
        { ...slot('A', 1, 480, 600) },
        { ...slot('A', 1, 500, 700) },
      ]),
    ).toBeNull()
  })

  it('flags sections that share the display code but differ in id (R2-001)', () => {
    // section.code is NOT unique: two «A» of different courses with
    // overlapping schedules are a real RN-07 conflict.
    const conflict = findScheduleConflicts([
      { sectionId: '101', sectionCode: 'A', courseCode: 'C1', weekday: 1, startMinutes: 480, endMinutes: 600 },
      { sectionId: '202', sectionCode: 'A', courseCode: 'C2', weekday: 1, startMinutes: 540, endMinutes: 660 },
    ])
    expect(conflict).not.toBeNull()
    expect(conflict?.a.sectionId).toBe('101')
    expect(conflict?.b.sectionId).toBe('202')
  })
})

describe('findUnmetPrerequisites (RN-05)', () => {
  it('returns empty for a selection without prerequisites', () => {
    expect(findUnmetPrerequisites([{ courseCode: 'C1', prerequisiteCodes: [] }], new Set())).toEqual(
      [],
    )
  })

  it('returns empty when every prerequisite is in confirmed enrollments', () => {
    expect(
      findUnmetPrerequisites(
        [{ courseCode: 'C2', prerequisiteCodes: ['C1', 'C0'] }],
        new Set(['C1', 'C0', 'CX']),
      ),
    ).toEqual([])
  })

  it('reports every missing prerequisite of a course', () => {
    const unmet = findUnmetPrerequisites(
      [{ courseCode: 'C3', prerequisiteCodes: ['C1', 'C2'] }],
      new Set(['C1']),
    )
    expect(unmet).toEqual([{ courseCode: 'C3', missingCodes: ['C2'] }])
  })

  it('reports each affected course separately', () => {
    const unmet = findUnmetPrerequisites(
      [
        { courseCode: 'C3', prerequisiteCodes: ['C1'] },
        { courseCode: 'C4', prerequisiteCodes: ['C2'] },
      ],
      new Set(),
    )
    expect(unmet).toEqual([
      { courseCode: 'C3', missingCodes: ['C1'] },
      { courseCode: 'C4', missingCodes: ['C2'] },
    ])
  })
})

describe('findDuplicatedCourseSections (unicidad: un curso, una sección)', () => {
  it('returns null when each course appears once', () => {
    expect(
      findDuplicatedCourseSections([
        { courseCode: 'C1' },
        { courseCode: 'C2' },
      ]),
    ).toBeNull()
  })

  it('returns the course code taken by two sections', () => {
    expect(
      findDuplicatedCourseSections([
        { courseCode: 'C1' },
        { courseCode: 'C1' },
        { courseCode: 'C2' },
      ]),
    ).toBe('C1')
  })
})

describe('buildEnrollmentCode (S10/L5)', () => {
  it('derives the enrollment code from term and student codes', () => {
    expect(buildEnrollmentCode('2026-I', '20230001')).toBe('MAT-2026-I-20230001')
  })
})

describe('readSelectedSectionIds', () => {
  it('returns an empty list for missing or empty input', () => {
    expect(readSelectedSectionIds(undefined)).toEqual([])
    expect(readSelectedSectionIds('')).toEqual([])
    expect(readSelectedSectionIds([])).toEqual([])
  })

  it('accepts a single id', () => {
    expect(readSelectedSectionIds('42')).toEqual(['42'])
  })

  it('accepts repeated params and keeps first-seen order', () => {
    expect(readSelectedSectionIds(['7', '42', '7'])).toEqual(['7', '42'])
  })

  it('accepts a comma-separated value and trims spaces', () => {
    expect(readSelectedSectionIds(' 7 , 42 ')).toEqual(['7', '42'])
  })

  it('drops non-numeric values instead of throwing', () => {
    expect(readSelectedSectionIds(['7', 'abc', ' 42'])).toEqual(['7', '42'])
  })
})
