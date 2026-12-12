'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

import { deleteFaculty, type FacultyActionState } from '../actions'

export function FacultyDeleteForm({ id }: { id: number }) {
  const [state, formAction, pending] = useActionState<FacultyActionState, FormData>(
    deleteFaculty,
    null,
  )

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />

      <p className="type-body text-muted-foreground">
        Eliminar una facultad es definitivo. Si todavía tiene escuelas
        asociadas, el sistema no lo permitirá.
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
