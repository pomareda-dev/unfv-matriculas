'use client'

import { useActionState } from 'react'

import { deleteCourse, type CourseActionState } from '../actions'

/**
 * Destructive action kept apart from the edit form: it always asks for
 * confirmation, and the action explains the dependencies that block it (S5).
 */
export function DeleteCourseForm({ id, code }: { id: number; code: string }) {
  const [state, formAction, pending] = useActionState<CourseActionState, FormData>(
    deleteCourse,
    null,
  )

  return (
    <form
      action={formAction}
      className="mt-6 flex flex-col gap-3 border-t border-gray-200 pt-4"
      onSubmit={(event) => {
        if (!window.confirm('¿Eliminar este curso? Esta acción no se puede deshacer.')) {
          event.preventDefault()
        }
      }}
    >
      <input type="hidden" name="id" value={id} />

      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-gray-700">Eliminar curso</p>
        <p className="text-sm text-gray-500">
          Solo es posible si el curso no tiene secciones, no tiene prerrequisitos
          propios y ningún otro curso lo usa como prerrequisito.
        </p>
      </div>

      {state?.error !== undefined && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-60"
      >
        {pending ? 'Eliminando…' : `Eliminar ${code}`}
      </button>
    </form>
  )
}
