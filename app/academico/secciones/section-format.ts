import { WEEKDAYS } from '@/app/lib/academico'

// "Lun", "Mar", … derived from the shared weekday labels (1 = Monday).
const WEEKDAY_SHORT: Record<number, string> = Object.fromEntries(
  WEEKDAYS.map((day) => [day.value, day.label.slice(0, 3)]),
)

// Course and term selects never carry BigInt ids across the boundary.
export type SectionOption = { id: string; label: string }

/** HH:MM for <input type="time">; @db.Time reads back as UTC epoch dates. */
export function toTimeInputValue(value: Date): string {
  const hours = value.getUTCHours().toString().padStart(2, '0')
  const minutes = value.getUTCMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

type SlotLike = { weekday: number; startTime: Date; endTime: Date }

/** "Lun 08:00–10:00" for one schedule slot. */
export function formatSlotLabel(slot: SlotLike): string {
  const day = WEEKDAY_SHORT[slot.weekday] ?? String(slot.weekday)
  return `${day} ${toTimeInputValue(slot.startTime)}–${toTimeInputValue(slot.endTime)}`
}

/** "Lun 08:00–10:00 · Mié 08:00–10:00", ordered by weekday and start time. */
export function summarizeSchedule(slots: SlotLike[]): string {
  if (slots.length === 0) return 'Sin horario'
  return [...slots]
    .sort(
      (a, b) => a.weekday - b.weekday || a.startTime.getTime() - b.startTime.getTime(),
    )
    .map(formatSlotLabel)
    .join(' · ')
}
