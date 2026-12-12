'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

import { deleteTerm, type TermActionState } from '../actions'

export function DeleteTermForm({ id }: { id: number }) {
  const [state, formAction, pending] = useActionState<TermActionState, FormData>(
    deleteTerm,
    null,
  )

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />

      <p className="type-body text-muted-foreground">
        Eliminar el ciclo es permanente. No se puede deshacer.
      </p>

      {state?.error !== undefined && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <Button
        type="submit"
        variant="destructive"
        disabled={pending}
        className="self-start"
      >
        {pending ? 'Eliminando…' : 'Eliminar'}
      </Button>
    </form>
  )
}
