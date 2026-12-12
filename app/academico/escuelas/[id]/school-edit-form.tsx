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
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'

import { updateSchool, type SchoolActionState } from '../actions'

type FacultyOption = { id: string; name: string }

export function SchoolEditForm({
  id,
  code,
  name,
  facultyId,
  faculties,
}: {
  id: string
  code: string
  name: string
  facultyId: string
  faculties: FacultyOption[]
}) {
  const [state, formAction, pending] = useActionState<SchoolActionState, FormData>(
    updateSchool,
    null,
  )

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="school-code">Código</FieldLabel>
          <Input
            id="school-code"
            type="text"
            name="code"
            required
            maxLength={20}
            defaultValue={code}
          />
          <FieldDescription>Máximo 20 caracteres.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="school-name">Nombre</FieldLabel>
          <Input
            id="school-name"
            type="text"
            name="name"
            required
            maxLength={100}
            defaultValue={name}
          />
          <FieldDescription>Máximo 100 caracteres.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="school-faculty">Facultad</FieldLabel>
          <NativeSelect
            id="school-faculty"
            name="facultyId"
            required
            defaultValue={facultyId}
            className="w-full"
          >
            {faculties.map((faculty) => (
              <NativeSelectOption key={faculty.id} value={faculty.id}>
                {faculty.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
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
