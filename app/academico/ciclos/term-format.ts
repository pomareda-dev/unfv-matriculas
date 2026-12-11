import { AcademicTermStatus } from '@/app/generated/prisma/enums'

export const TERM_STATUS_LABELS: Record<AcademicTermStatus, string> = {
  [AcademicTermStatus.PLANNED]: 'Planificado',
  [AcademicTermStatus.OPEN]: 'Abierto',
  [AcademicTermStatus.CLOSED]: 'Cerrado',
}

/** YYYY-MM-DD for <input type="date">: @db.Date reads back as UTC midnight. */
export function toDateInputValue(value: Date): string {
  return value.toISOString().slice(0, 10)
}

/** dd/mm/yyyy for display. */
export function formatTermDate(value: Date): string {
  return toDateInputValue(value).split('-').reverse().join('/')
}

/** Plain "350.00" for the fee input; Decimal columns are decimal.js values. */
export function toFeeInputValue(value: { toString(): string }): string {
  return Number(value.toString()).toFixed(2)
}

/** "S/ 350.00" for the list and detail views. */
export function formatTermFee(value: { toString(): string }): string {
  return `S/ ${toFeeInputValue(value)}`
}
