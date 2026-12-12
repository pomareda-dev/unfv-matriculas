'use client'

import { useActionState } from 'react'

import { AcademicTermStatus } from '@/app/generated/prisma/enums'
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

import { createTerm, type TermActionState } from '../actions'
import { TERM_STATUS_LABELS } from '../term-format'

const STATUS_OPTIONS = Object.values(AcademicTermStatus) as AcademicTermStatus[]

export function NewTermForm() {
  const [state, formAction, pending] = useActionState<TermActionState, FormData>(
    createTerm,
    null,
  )

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="term-code">Código</FieldLabel>
          <Input
            id="term-code"
            type="text"
            name="code"
            required
            maxLength={20}
            placeholder="2026-I"
          />
          <FieldDescription>
            Máximo 20 caracteres, por ejemplo 2026-I.
          </FieldDescription>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="term-start">Inicio de matrícula</FieldLabel>
            <Input
              id="term-start"
              type="date"
              name="enrollmentStart"
              required
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="term-end">Fin de matrícula</FieldLabel>
            <Input id="term-end" type="date" name="enrollmentEnd" required />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="term-fee">Importe (S/)</FieldLabel>
          <Input
            id="term-fee"
            type="text"
            name="enrollmentFee"
            required
            inputMode="decimal"
            placeholder="350.00"
          />
          <FieldDescription>
            Importe de la matrícula en soles, por ejemplo 350.00.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="term-status">Estado</FieldLabel>
          <NativeSelect
            id="term-status"
            name="status"
            required
            defaultValue={AcademicTermStatus.PLANNED}
            className="w-full"
          >
            {STATUS_OPTIONS.map((status) => (
              <NativeSelectOption key={status} value={status}>
                {TERM_STATUS_LABELS[status]}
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
          {pending ? 'Creando…' : 'Crear ciclo'}
        </Button>
      </FieldGroup>
    </form>
  )
}
