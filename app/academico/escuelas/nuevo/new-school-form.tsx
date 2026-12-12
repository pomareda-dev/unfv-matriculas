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

import { createSchool, type SchoolActionState } from '../actions'

type FacultyOption = { id: string; name: string }

export function NewSchoolForm({ faculties }: { faculties: FacultyOption[] }) {
  const [state, formAction, pending] = useActionState<SchoolActionState, FormData>(
    createSchool,
    null,
  )

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="school-code">Código</FieldLabel>
          <Input
            id="school-code"
            type="text"
            name="code"
            required
            maxLength={20}
            placeholder="SIS"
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
            placeholder="Escuela Profesional de Ingeniería de Sistemas"
          />
          <FieldDescription>Máximo 100 caracteres.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="school-faculty">Facultad</FieldLabel>
          <NativeSelect
            id="school-faculty"
            name="facultyId"
            required
            defaultValue=""
            className="w-full"
          >
            <NativeSelectOption value="" disabled>
              Selecciona una facultad
            </NativeSelectOption>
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
          {pending ? 'Creando…' : 'Crear escuela'}
        </Button>
      </FieldGroup>
    </form>
  )
}
