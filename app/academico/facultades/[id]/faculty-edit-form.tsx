'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

import { updateFaculty, type FacultyActionState } from '../actions'

export function FacultyEditForm({
  id,
  code,
  name,
}: {
  id: number
  code: string
  name: string
}) {
  const [state, formAction, pending] = useActionState<FacultyActionState, FormData>(
    updateFaculty,
    null,
  )

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="faculty-code">Código</FieldLabel>
          <Input
            id="faculty-code"
            type="text"
            name="code"
            required
            maxLength={20}
            defaultValue={code}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="faculty-name">Nombre</FieldLabel>
          <Input
            id="faculty-name"
            type="text"
            name="name"
            required
            maxLength={100}
            defaultValue={name}
          />
        </Field>

        {state?.error !== undefined && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </FieldGroup>
    </form>
  )
}
