'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

import { deleteCourse, type CourseActionState } from '../actions'

/**
 * Acción destructiva separada del formulario de edición: siempre pide
 * confirmación y la acción explica las dependencias que la bloquean (S5).
 */
export function DeleteCourseForm({ id, code }: { id: number; code: string }) {
  const [state, formAction, pending] = useActionState<CourseActionState, FormData>(
    deleteCourse,
    null,
  )

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        if (!window.confirm('¿Eliminar este curso? Esta acción no se puede deshacer.')) {
          event.preventDefault()
        }
      }}
    >
      <input type="hidden" name="id" value={id} />

      <p className="type-body text-muted-foreground">
        Solo es posible si el curso no tiene secciones, no tiene prerrequisitos
        propios y ningún otro curso lo usa como prerrequisito.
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
        {pending ? 'Eliminando…' : `Eliminar ${code}`}
      </Button>
    </form>
  )
}
