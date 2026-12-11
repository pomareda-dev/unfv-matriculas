'use client'

import { useState } from 'react'

import { Plus } from '@phosphor-icons/react'

import { WEEKDAYS } from '@/app/lib/academico'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'

export type ScheduleRow = { weekday: string; start: string; end: string }

const EMPTY_ROW: ScheduleRow = { weekday: '1', start: '', end: '' }

/**
 * Filas de horario dinámicas del formulario de sección. Cada fila se
 * serializa como slot_<n>_weekday/start/end, igual que el parser del
 * servidor en ../actions.ts.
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
    <FieldSet>
      <FieldLegend variant="label">Horarios</FieldLegend>
      <FieldDescription>
        Cada bloque de clases se registra con su día y su rango de horas. La
        validación de cruces se hace al guardar.
      </FieldDescription>

      {rows.length === 0 && (
        <p className="type-caption text-muted-foreground">
          Sin horarios cargados. Usa «Agregar horario» para cada bloque de
          clases.
        </p>
      )}

      {rows.map((row, index) => (
        <div
          key={index}
          className="flex flex-col gap-3 rounded-sm border border-border p-3 sm:flex-row sm:items-end"
        >
          <Field className="sm:flex-1">
            <FieldLabel htmlFor={`slot-${index}-weekday`}>Día</FieldLabel>
            <NativeSelect
              id={`slot-${index}-weekday`}
              name={`slot_${index}_weekday`}
              value={row.weekday}
              onChange={(event) => updateRow(index, { weekday: event.target.value })}
              className="w-full"
            >
              {WEEKDAYS.map((day) => (
                <NativeSelectOption key={day.value} value={day.value}>
                  {day.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>

          <Field className="sm:flex-1">
            <FieldLabel htmlFor={`slot-${index}-start`}>Inicio</FieldLabel>
            <Input
              id={`slot-${index}-start`}
              type="time"
              name={`slot_${index}_start`}
              value={row.start}
              onChange={(event) => updateRow(index, { start: event.target.value })}
            />
          </Field>

          <Field className="sm:flex-1">
            <FieldLabel htmlFor={`slot-${index}-end`}>Fin</FieldLabel>
            <Input
              id={`slot-${index}-end`}
              type="time"
              name={`slot_${index}_end`}
              value={row.end}
              onChange={(event) => updateRow(index, { end: event.target.value })}
            />
          </Field>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => removeRow(index)}
          >
            Quitar
          </Button>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        className="self-start"
        onClick={() => setRows((current) => [...current, EMPTY_ROW])}
      >
        <Plus data-icon="inline-start" />
        Agregar horario
      </Button>
    </FieldSet>
  )
}
