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

import {
  updateCurriculum,
  type CurriculumActionState,
  type SchoolOption,
} from '../actions'

export function PlanEditForm({
  id,
  schoolId,
  code,
  name,
  schools,
}: {
  id: string
  schoolId: string
  code: string
  name: string
  schools: SchoolOption[]
}) {
  const [state, formAction, pending] = useActionState<CurriculumActionState, FormData>(
    updateCurriculum,
    null,
  )

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="plan-school">Escuela profesional</FieldLabel>
          <NativeSelect
            id="plan-school"
            name="schoolId"
            required
            defaultValue={schoolId}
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
            defaultValue={code}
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
            defaultValue={name}
          />
          <FieldDescription>Máximo 100 caracteres.</FieldDescription>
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
