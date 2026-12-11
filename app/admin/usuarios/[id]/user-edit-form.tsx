'use client'

import { useActionState } from 'react'

import { UserRole } from '@/app/generated/prisma/enums'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select'

import { updateUser, type UserActionState } from '../actions'

export function UserEditForm({
  id,
  role,
  active,
}: {
  id: number
  role: UserRole
  active: boolean
}) {
  const [state, formAction, pending] = useActionState<UserActionState, FormData>(
    updateUser,
    null,
  )

  return (
    <form action={formAction} className="mt-6">
      <input type="hidden" name="id" value={id} />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="role">Rol</FieldLabel>
          <NativeSelect id="role" name="role" defaultValue={role}>
            {(Object.values(UserRole) as UserRole[]).map((value) => (
              <NativeSelectOption key={value} value={value}>
                {ROLE_LABELS[value]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>

        <FieldSet>
          <FieldLegend>Estado de la cuenta</FieldLegend>
          <Field orientation="horizontal" className="gap-2">
            <input
              id="active-true"
              type="radio"
              name="active"
              value="true"
              defaultChecked={active}
              className="size-5 accent-primary-pressed"
            />
            <Label htmlFor="active-true" className="font-normal">
              Activo — puede iniciar sesión
            </Label>
          </Field>
          <Field orientation="horizontal" className="gap-2">
            <input
              id="active-false"
              type="radio"
              name="active"
              value="false"
              defaultChecked={!active}
              className="size-5 accent-primary-pressed"
            />
            <Label htmlFor="active-false" className="font-normal">
              Desactivado — se le bloquea el acceso
            </Label>
          </Field>
        </FieldSet>

        {state?.error !== undefined && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}
        {state === null && pending && (
          <p className="type-caption text-muted-foreground">Guardando…</p>
        )}

        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </FieldGroup>
    </form>
  )
}
