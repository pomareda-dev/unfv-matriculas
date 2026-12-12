'use client'

import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select'

export type OfferFilterOption = { value: string; label: string }

/**
 * Filtro de la oferta presencial (GET): mantiene el código del estudiante
 * y el ciclo en la URL para que el servidor resuelva la misma selección.
 */
export function OfferFilterForm({
  studentCode,
  schools,
  terms,
  selectedSchool,
  selectedTerm,
}: {
  studentCode: string
  schools: OfferFilterOption[]
  terms: OfferFilterOption[]
  selectedSchool: string
  selectedTerm: string
}) {
  return (
    <form
      method="get"
      className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4"
    >
      <input type="hidden" name="codigo" value={studentCode} />

      <Field className="w-full max-w-xs">
        <FieldLabel htmlFor="escuela">Escuela</FieldLabel>
        <NativeSelect id="escuela" name="escuela" defaultValue={selectedSchool}>
          <NativeSelectOption value="todas">
            Todas las escuelas
          </NativeSelectOption>
          {schools.map((school) => (
            <NativeSelectOption key={school.value} value={school.value}>
              {school.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      <Field className="w-full max-w-xs">
        <FieldLabel htmlFor="ciclo">Ciclo</FieldLabel>
        <NativeSelect id="ciclo" name="ciclo" defaultValue={selectedTerm}>
          {terms.map((term) => (
            <NativeSelectOption key={term.value} value={term.value}>
              {term.label}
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
