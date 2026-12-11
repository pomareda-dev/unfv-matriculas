'use client'

import { useActionState } from 'react'

import { signIn, type LoginState } from '@/app/actions/auth'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState | null, FormData>(
    signIn,
    null,
  )

  return (
    <form action={formAction} className="mt-6">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">Correo</FieldLabel>
          <Input
            id="email"
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="usuario@demo"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Contraseña</FieldLabel>
          <Input
            id="password"
            type="password"
            name="password"
            required
            autoComplete="current-password"
          />
        </Field>

        {state?.error !== undefined && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? 'Ingresando…' : 'Iniciar sesión'}
        </Button>
      </FieldGroup>
    </form>
  )
}
