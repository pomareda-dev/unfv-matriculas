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

import { createCurriculum, type CurriculumActionState, type SchoolOption } from '../actions'

export function NewPlanForm({ schools }: { schools: SchoolOption[] }) {
  const [state, formAction, pending] = useActionState<CurriculumActionState, FormData>(
    createCurriculum,
    null,
  )

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="plan-school">Escuela profesional</FieldLabel>
          <NativeSelect
            id="plan-school"
            name="schoolId"
            required
            defaultValue=""
            className="w-full"
          >
            <NativeSelectOption value="" disabled>
              Selecciona una escuela
            </NativeSelectOption>
            {schools.map((school) => (
              <NativeSelectOption key={school.id} value={school.id}>
                {school.name} — {school.facultyName}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>

        <Field>
          <FieldLabel htmlFor="plan-code">Código</FieldLabel>
          <Input
            id="plan-code"
            type="text"
            name="code"
            required
            maxLength={20}
            placeholder="2017"
          />
          <FieldDescription>Máximo 20 caracteres.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="plan-name">Nombre</FieldLabel>
          <Input
            id="plan-name"
            type="text"
            name="name"
            required
            maxLength={100}
            placeholder="Plan de estudios 2017"
          />
          <FieldDescription>Máximo 100 caracteres.</FieldDescription>
        </Field>

        {state?.error !== undefined && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" disabled={pending}>
          {pending ? 'Creando…' : 'Crear plan'}
        </Button>
      </FieldGroup>
    </form>
  )
}
