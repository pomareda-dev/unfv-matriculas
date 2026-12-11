'use client'

import { useActionState } from 'react'

import { deleteFaculty, type FacultyActionState } from '../actions'

export function FacultyDeleteForm({ id }: { id: number }) {
  const [state, formAction, pending] = useActionState<FacultyActionState, FormData>(
    deleteFaculty,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4 border-t border-gray-100 pt-6">
      <input type="hidden" name="id" value={id} />

      <p className="text-sm text-gray-500">
        Eliminar una facultad es definitivo. Si todavía tiene escuelas asociadas,
        el sistema no lo permitirá.
      </p>

      {state?.error !== undefined && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-60"
      >
        {pending ? 'Eliminando…' : 'Eliminar'}
      </button>
    </form>
  )
}
