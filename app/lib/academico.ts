// Helpers de validación compartidos por el CRUD de oferta académica de ACADÉMICO (F2, RF-04).
// Solo funciones puras: sin acceso a base de datos, totalmente testeables por unidad.
// Los mensajes de error los ve el usuario, así que van en español por convención.

export type WeekdayOption = { value: number; label: string }

// Mapeo de schedule_slot.weekday: 1 = lunes … 7 = domingo.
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

// Parsea una fecha ISO de forma estricta: los componentes deben ida y vuelta,
// así las fechas corridas como 2026-02-30 se rechazan en vez de desbordarse en silencio.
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

// Valida los horarios de una sección: cada slot necesita un día de la semana y
// un rango de horas válidos, y dos slots de la misma sección no pueden solaparse
// en un mismo día. Devuelve un mensaje de error en español, o null si todo es válido.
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

// Valida la ventana de matrícula de un ciclo académico (fechas de RN-03).
// Una ventana del mismo día es válida; inicio posterior al fin no lo es.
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

// adjacency mapea courseId -> lista de courseId prerrequisitos (aristas «requiere»).
// ¿Agregar courseId -> prerequisiteCourseId cerraría un ciclo dirigido?
// Hay ciclo cuando courseId ya es alcanzable desde prerequisiteCourseId.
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
