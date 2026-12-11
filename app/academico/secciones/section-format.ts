import { WEEKDAYS } from '@/app/lib/academico'

// «Lun», «Mar», … derivados de las etiquetas de día compartidas (1 = lunes).
const WEEKDAY_SHORT: Record<number, string> = Object.fromEntries(
  WEEKDAYS.map((day) => [day.value, day.label.slice(0, 3)]),
)

// Los selectores de curso y ciclo nunca llevan ids BigInt a través del límite.
export type SectionOption = { id: string; label: string }

/** HH:MM para <input type="time">; @db.Time vuelve como fechas de época UTC. */
export function toTimeInputValue(value: Date): string {
  const hours = value.getUTCHours().toString().padStart(2, '0')
  const minutes = value.getUTCMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

type SlotLike = { weekday: number; startTime: Date; endTime: Date }

/** «Lun 08:00–10:00» para un horario. */
export function formatSlotLabel(slot: SlotLike): string {
  const day = WEEKDAY_SHORT[slot.weekday] ?? String(slot.weekday)
  return `${day} ${toTimeInputValue(slot.startTime)}–${toTimeInputValue(slot.endTime)}`
}

/** «Lun 08:00–10:00 · Mié 08:00–10:00», ordenado por día y hora de inicio. */
export function summarizeSchedule(slots: SlotLike[]): string {
  if (slots.length === 0) return 'Sin horario'
  return [...slots]
    .sort(
      (a, b) => a.weekday - b.weekday || a.startTime.getTime() - b.startTime.getTime(),
    )
    .map(formatSlotLabel)
    .join(' · ')
}
