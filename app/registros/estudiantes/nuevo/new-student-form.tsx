'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select'

import {
  createStudent,
  type SchoolOption,
  type StudentActionState,
} from '../actions'

export function NewStudentForm({ schools }: { schools: SchoolOption[] }) {
  const [state, formAction, pending] = useActionState<StudentActionState, FormData>(
    createStudent,
    null,
  )

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="studentCode">
            Código de estudiante (6 a 12 dígitos)
          </FieldLabel>
          <Input
            id="studentCode"
            type="text"
            name="studentCode"
            required
            inputMode="numeric"
            pattern="\d{6,12}"
            maxLength={12}
            placeholder="20230045"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="firstName">Nombres</FieldLabel>
          <Input
            id="firstName"
            type="text"
            name="firstName"
            required
            maxLength={100}
            placeholder="María Elena"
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
            placeholder="Quispe Ramos"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="schoolId">Escuela profesional</FieldLabel>
          <NativeSelect id="schoolId" name="schoolId" required defaultValue="">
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
          <FieldLabel htmlFor="email">
            Correo (será su usuario del sistema)
          </FieldLabel>
          <Input
            id="email"
            type="email"
            name="email"
            required
            placeholder="maria.quispe@unfv.edu.pe"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="password">
            Contraseña inicial (mínimo 8 caracteres)
          </FieldLabel>
          <Input
            id="password"
            type="password"
            name="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </Field>

        {state?.error !== undefined && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? 'Registrando…' : 'Registrar estudiante'}
        </Button>
      </FieldGroup>
    </form>
  )
}
