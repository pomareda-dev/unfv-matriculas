'use client'

import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select'

export type PaymentFilterOption = { value: string; label: string }

/**
 * Filtros del listado de pagos (S4). Formulario GET nativo: el estado y el
 * ciclo viajan en la URL y la página de servidor resuelve la consulta.
 */
export function PaymentFilters({
  status,
  termId,
  statusOptions,
  termOptions,
}: {
  status: string
  termId: string
  statusOptions: PaymentFilterOption[]
  termOptions: PaymentFilterOption[]
}) {
  return (
    <form
      method="get"
      className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4"
    >
      <Field className="w-full max-w-xs">
        <FieldLabel htmlFor="estado">Estado</FieldLabel>
        <NativeSelect id="estado" name="estado" defaultValue={status}>
          <NativeSelectOption value="">Todos</NativeSelectOption>
          {statusOptions.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      <Field className="w-full max-w-xs">
        <FieldLabel htmlFor="ciclo">Ciclo</FieldLabel>
        <NativeSelect id="ciclo" name="ciclo" defaultValue={termId}>
          <NativeSelectOption value="">Todos</NativeSelectOption>
          {termOptions.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      <Button type="submit" variant="outline">
        Filtrar
      </Button>
    </form>
  )
}
