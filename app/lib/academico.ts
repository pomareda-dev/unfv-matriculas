// Shared validation helpers for the ACADEMIC offer CRUD (F2, RF-04).
// Pure functions only: no database access, fully unit-testable.
// Error strings are user-facing, so they are in Spanish by convention.

export type WeekdayOption = { value: number; label: string }

// schedule_slot.weekday mapping: 1 = Monday … 7 = Sunday.
export const WEEKDAYS: WeekdayOption[] = [
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
  { value: 7, label: 'Domingo' },
]

export type SlotInput = { weekday: number; start: string; end: string }

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

// Parses an ISO date strictly: components must round-trip, so rolled
// dates like 2026-02-30 are rejected instead of silently overflowing.
function toUtcMs(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const ms = Date.UTC(year, month - 1, day)
  const date = new Date(ms)
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return ms
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':')
  return Number(hours) * 60 + Number(minutes)
}

// Validates a section's schedule slots: each slot needs a valid weekday and
// time range, and no two slots of the same section may overlap on one day.
// Returns a Spanish error message, or null when every slot is valid.
export function validateScheduleSlots(slots: SlotInput[]): string | null {
  for (const slot of slots) {
    if (!Number.isInteger(slot.weekday) || slot.weekday < 1 || slot.weekday > 7) {
      return 'Cada horario necesita un día de la semana válido.'
    }
    if (!TIME_PATTERN.test(slot.start) || !TIME_PATTERN.test(slot.end)) {
      return 'Cada horario necesita horas de inicio y fin válidas (HH:MM).'
    }
    if (toMinutes(slot.start) >= toMinutes(slot.end)) {
      return 'La hora de inicio de cada horario debe ser anterior a la hora de fin.'
    }
  }

  for (let i = 0; i < slots.length; i += 1) {
    for (let j = i + 1; j < slots.length; j += 1) {
      const a = slots[i]
      const b = slots[j]
      const overlaps =
        a.weekday === b.weekday &&
        toMinutes(a.start) < toMinutes(b.end) &&
        toMinutes(b.start) < toMinutes(a.end)
      if (overlaps) {
        return 'Dos horarios de la misma sección se solapan el mismo día.'
      }
    }
  }

  return null
}

// Validates an academic term's enrollment window (RN-03 dates).
// A same-day window is valid; start after end is not.
export function validateTermDates(start: string, end: string): string | null {
  const startMs = toUtcMs(start)
  const endMs = toUtcMs(end)
  if (startMs === null || endMs === null) {
    return 'Las fechas de matrícula deben ser fechas reales con formato AAAA-MM-DD.'
  }
  if (startMs > endMs) {
    return 'La fecha de inicio de matrícula no puede ser posterior a la fecha de fin.'
  }
  return null
}

// adjacency maps courseId -> list of prerequisite courseIds ("requires" edges).
// Would adding courseId -> prerequisiteCourseId close a directed cycle?
// A cycle exists when courseId is already reachable from prerequisiteCourseId.
export function createsPrerequisiteCycle(
  adjacency: Record<number, number[]>,
  courseId: number,
  prerequisiteCourseId: number,
): boolean {
  if (courseId === prerequisiteCourseId) return true

  const seen = new Set<number>()
  const queue = [prerequisiteCourseId]
  while (queue.length > 0) {
    const current = queue.shift()
    if (current === undefined) break
    if (current === courseId) return true
    if (seen.has(current)) continue
    seen.add(current)
    for (const next of adjacency[current] ?? []) {
      if (!seen.has(next)) queue.push(next)
    }
  }
  return false
}
