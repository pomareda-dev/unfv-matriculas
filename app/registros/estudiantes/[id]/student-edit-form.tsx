'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select'

import {
  updateStudent,
  type SchoolOption,
  type StudentActionState,
} from '../actions'

/**
 * Campos editables del estudiante (RF-03). El código y el correo no se
 * pueden modificar una vez registrados (S5), por eso la ficha los muestra
 * como solo lectura.
 */
export function StudentEditForm({
  id,
  firstName,
  lastName,
  schoolId,
  schools,
}: {
  id: string
  firstName: string
  lastName: string
  schoolId: string
  schools: SchoolOption[]
}) {
  const [state, formAction, pending] = useActionState<StudentActionState, FormData>(
    updateStudent,
    null,
  )

  return (
    <form action={formAction} className="mt-6">
      <input type="hidden" name="id" value={id} />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="firstName">Nombres</FieldLabel>
          <Input
            id="firstName"
            type="text"
            name="firstName"
            required
            maxLength={100}
            defaultValue={firstName}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="lastName">Apellidos</FieldLabel>
          <Input
            id="lastName"
            type="text"
            name="lastName"
            required
            maxLength={100}
            defaultValue={lastName}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="schoolId">Escuela profesional</FieldLabel>
          <NativeSelect id="schoolId" name="schoolId" required defaultValue={schoolId}>
            {schools.map((school) => (
              <NativeSelectOption key={school.id} value={school.id}>
                {school.name} — {school.facultyName}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>

        {state?.error !== undefined && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </FieldGroup>
    </form>
  )
}
