'use client'

import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

/**
 * Búsqueda del estudiante por código (GET): el código viaja en la URL, así
 * la página de servidor resuelve el flujo y el enlace se puede compartir.
 */
export function SearchStudentForm({ defaultCode }: { defaultCode?: string }) {
  return (
    <form
      method="get"
      className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4"
    >
      <Field className="w-full max-w-xs">
        <FieldLabel htmlFor="codigo">Código de estudiante</FieldLabel>
        <Input
          id="codigo"
          type="text"
          name="codigo"
          required
          inputMode="numeric"
          pattern="\d{6,12}"
          maxLength={12}
          placeholder="20230045"
          defaultValue={defaultCode}
        />
      </Field>
      <Button type="submit">Buscar</Button>
    </form>
  )
}
