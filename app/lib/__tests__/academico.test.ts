import { describe, expect, it } from 'vitest'

import {
  WEEKDAYS,
  createsPrerequisiteCycle,
  validateScheduleSlots,
  validateTermDates,
} from '../academico'

describe('WEEKDAYS', () => {
  it('maps 1=Lunes through 7=Domingo without gaps', () => {
    expect(WEEKDAYS).toHaveLength(7)
    expect(WEEKDAYS[0]).toEqual({ value: 1, label: 'Lunes' })
    expect(WEEKDAYS[6]).toEqual({ value: 7, label: 'Domingo' })
    const values = WEEKDAYS.map((day) => day.value)
    expect(new Set(values).size).toBe(7)
  })
})

describe('validateScheduleSlots', () => {
  it('accepts an empty slot list', () => {
    expect(validateScheduleSlots([])).toBeNull()
  })

  it('accepts valid, non-overlapping slots', () => {
    expect(
      validateScheduleSlots([
        { weekday: 1, start: '08:00', end: '10:00' },
        { weekday: 1, start: '10:00', end: '12:00' },
        { weekday: 3, start: '08:00', end: '10:00' },
      ]),
    ).toBeNull()
  })

  it('rejects an out-of-range weekday', () => {
    expect(
      validateScheduleSlots([{ weekday: 0, start: '08:00', end: '10:00' }]),
    ).not.toBeNull()
    expect(
      validateScheduleSlots([{ weekday: 8, start: '08:00', end: '10:00' }]),
    ).not.toBeNull()
  })

  it('rejects malformed times', () => {
    expect(
      validateScheduleSlots([{ weekday: 1, start: '8:00', end: '10:00' }]),
    ).not.toBeNull()
    expect(
      validateScheduleSlots([{ weekday: 1, start: '08:00', end: '24:00' }]),
    ).not.toBeNull()
  })

  it('rejects a slot that ends before or exactly when it starts', () => {
    expect(
      validateScheduleSlots([{ weekday: 2, start: '10:00', end: '09:00' }]),
    ).not.toBeNull()
    expect(
      validateScheduleSlots([{ weekday: 2, start: '10:00', end: '10:00' }]),
    ).not.toBeNull()
  })

  it('rejects two slots overlapping on the same weekday', () => {
    expect(
      validateScheduleSlots([
        { weekday: 1, start: '08:00', end: '10:00' },
        { weekday: 1, start: '09:30', end: '11:00' },
      ]),
    ).not.toBeNull()
  })

  it('ignores overlaps between different weekdays and exact duplicates', () => {
    expect(
      validateScheduleSlots([
        { weekday: 1, start: '08:00', end: '10:00' },
        { weekday: 2, start: '08:00', end: '10:00' },
      ]),
    ).toBeNull()
    expect(
      validateScheduleSlots([
        { weekday: 1, start: '08:00', end: '10:00' },
        { weekday: 1, start: '08:00', end: '10:00' },
      ]),
    ).not.toBeNull()
  })
})

describe('validateTermDates', () => {
  it('accepts start before or equal to end', () => {
    expect(validateTermDates('2026-03-02', '2026-03-20')).toBeNull()
    expect(validateTermDates('2026-03-02', '2026-03-02')).toBeNull()
  })

  it('rejects start after end', () => {
    expect(validateTermDates('2026-03-21', '2026-03-20')).not.toBeNull()
  })

  it('rejects malformed or non-existent dates', () => {
    expect(validateTermDates('21/03/2026', '2026-03-20')).not.toBeNull()
    expect(validateTermDates('2026-02-30', '2026-03-20')).not.toBeNull()
  })
})

describe('createsPrerequisiteCycle', () => {
  it('reports a self-reference as a cycle', () => {
    expect(createsPrerequisiteCycle({}, 1, 1)).toBe(true)
  })

  it('accepts a new edge on an empty graph', () => {
    expect(createsPrerequisiteCycle({}, 1, 2)).toBe(false)
  })

  it('detects an indirect cycle', () => {
    // 2 requires 3, 3 requires 1: adding 1 -> 2 closes the loop.
    const adjacency: Record<number, number[]> = { 2: [3], 3: [1] }
    expect(createsPrerequisiteCycle(adjacency, 1, 2)).toBe(true)
  })

  it('accepts a new edge that does not loop back', () => {
    const adjacency: Record<number, number[]> = { 2: [3] }
    expect(createsPrerequisiteCycle(adjacency, 1, 3)).toBe(false)
  })

  it('handles graphs that already contain their own cycles without hanging', () => {
    const adjacency: Record<number, number[]> = { 2: [3], 3: [2] }
    expect(createsPrerequisiteCycle(adjacency, 1, 2)).toBe(false)
  })
})
