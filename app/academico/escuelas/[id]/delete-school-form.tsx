'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

import { deleteSchool, type SchoolActionState } from '../actions'

export function DeleteSchoolForm({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState<SchoolActionState, FormData>(
    deleteSchool,
    null,
  )

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />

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
        {pending ? 'Eliminando…' : 'Eliminar escuela'}
      </Button>
    </form>
  )
}
