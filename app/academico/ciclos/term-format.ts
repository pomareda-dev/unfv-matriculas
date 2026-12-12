import { AcademicTermStatus } from '@/app/generated/prisma/enums'

export const TERM_STATUS_LABELS: Record<AcademicTermStatus, string> = {
  [AcademicTermStatus.PLANNED]: 'Planificado',
  [AcademicTermStatus.OPEN]: 'Abierto',
  [AcademicTermStatus.CLOSED]: 'Cerrado',
}

/** YYYY-MM-DD para <input type="date">: @db.Date vuelve como medianoche UTC. */
export function toDateInputValue(value: Date): string {
  return value.toISOString().slice(0, 10)
}

/** dd/mm/yyyy para mostrar. */
export function formatTermDate(value: Date): string {
  return toDateInputValue(value).split('-').reverse().join('/')
}

/** «350.00» simple para el campo de importe; las columnas Decimal son valores de decimal.js. */
export function toFeeInputValue(value: { toString(): string }): string {
  return Number(value.toString()).toFixed(2)
}

/** «S/ 350.00» para las vistas de listado y detalle. */
export function formatTermFee(value: { toString(): string }): string {
  return `S/ ${toFeeInputValue(value)}`
}
