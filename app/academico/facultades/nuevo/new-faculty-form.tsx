'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'

import { createFaculty, type FacultyActionState } from '../actions'

export function NewFacultyForm() {
  const [state, formAction, pending] = useActionState<FacultyActionState, FormData>(
    createFaculty,
    null,
  )

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="faculty-code">Código</FieldLabel>
          <Input
            id="faculty-code"
            type="text"
            name="code"
            required
            maxLength={20}
            placeholder="FIEI"
          />
          <FieldDescription>Hasta 20 caracteres, sin espacios.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="faculty-name">Nombre</FieldLabel>
          <Input
            id="faculty-name"
            type="text"
            name="name"
            required
            maxLength={100}
            placeholder="Facultad de Ingeniería Electrónica e Informática"
          />
          <FieldDescription>
            Nombre completo de la facultad, hasta 100 caracteres.
          </FieldDescription>
        </Field>

        {state?.error !== undefined && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" disabled={pending}>
          {pending ? 'Creando…' : 'Crear facultad'}
        </Button>
      </FieldGroup>
    </form>
  )
}
