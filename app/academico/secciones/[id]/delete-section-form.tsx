'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

import { deleteSection, type SectionActionState } from '../actions'

export function DeleteSectionForm({ id }: { id: number }) {
  const [state, formAction, pending] = useActionState<SectionActionState, FormData>(
    deleteSection,
    null,
  )

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />

      <p className="type-body text-muted-foreground">
        Eliminar la sección también borra sus horarios. No se puede deshacer.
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
