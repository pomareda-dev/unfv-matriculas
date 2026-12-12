'use client'

import { useActionState } from 'react'

import { UserRole } from '@/app/generated/prisma/enums'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select'

import { createUser, type UserActionState } from '../actions'

export function NewUserForm() {
  const [state, formAction, pending] = useActionState<UserActionState, FormData>(
    createUser,
    null,
  )

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">Correo</FieldLabel>
          <Input
            id="email"
            type="email"
            name="email"
            required
            placeholder="nombre@demo"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="password">
            Contraseña (mínimo 8 caracteres)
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

        <Field>
          <FieldLabel htmlFor="role">Rol</FieldLabel>
          <NativeSelect id="role" name="role" required defaultValue={UserRole.STUDENT}>
            {(Object.values(UserRole) as UserRole[]).map((role) => (
              <NativeSelectOption key={role} value={role}>
                {ROLE_LABELS[role]}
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
          {pending ? 'Creando…' : 'Crear usuario'}
        </Button>
      </FieldGroup>
    </form>
  )
}
