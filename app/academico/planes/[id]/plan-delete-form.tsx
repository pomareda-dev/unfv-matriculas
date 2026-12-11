'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

import { deleteCurriculum, type CurriculumActionState } from '../actions'

export function PlanDeleteForm({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState<CurriculumActionState, FormData>(
    deleteCurriculum,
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
        {pending ? 'Eliminando…' : 'Eliminar plan'}
      </Button>
    </form>
  )
}
