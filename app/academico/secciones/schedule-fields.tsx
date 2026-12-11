'use client'

import { useState } from 'react'

import { WEEKDAYS } from '@/app/lib/academico'

export type ScheduleRow = { weekday: string; start: string; end: string }

const EMPTY_ROW: ScheduleRow = { weekday: '1', start: '', end: '' }

/**
 * Dynamic schedule rows for the section form. Rows are serialized as
 * slot_<n>_weekday/start/end, matching the server-side parser in ../actions.ts.
 */
export function ScheduleFields({ initialRows }: { initialRows: ScheduleRow[] }) {
  const [rows, setRows] = useState<ScheduleRow[]>(initialRows)

  function updateRow(index: number, patch: Partial<ScheduleRow>) {
    setRows((current) =>
      current.map((row, position) =>
        position === index ? { ...row, ...patch } : row,
      ),
    )
  }

  function removeRow(index: number) {
    setRows((current) => current.filter((_, position) => position !== index))
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-medium text-gray-700">Horarios</legend>

      {rows.length === 0 && (
        <p className="text-sm text-gray-500">
          Sin horarios cargados. Usa «Agregar horario» para cada bloque de clases.
        </p>
      )}

      {rows.map((row, index) => (
        <div
          key={index}
          className="flex flex-col gap-2 rounded-lg border border-gray-200 p-3 sm:flex-row sm:items-end"
        >
          <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-gray-700">
            Día
            <select
              name={`slot_${index}_weekday`}
              value={row.weekday}
              onChange={(event) => updateRow(index, { weekday: event.target.value })}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
            >
              {WEEKDAYS.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
            Inicio
            <input
              type="time"
              name={`slot_${index}_start`}
              value={row.start}
              onChange={(event) => updateRow(index, { start: event.target.value })}
              className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
            Fin
            <input
              type="time"
              name={`slot_${index}_end`}
              value={row.end}
              onChange={(event) => updateRow(index, { end: event.target.value })}
              className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
            />
          </label>

          <button
            type="button"
            onClick={() => removeRow(index)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
          >
            Quitar
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={() => setRows((current) => [...current, EMPTY_ROW])}
        className="self-start rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-50"
      >
        Agregar horario
      </button>
    </fieldset>
  )
}
