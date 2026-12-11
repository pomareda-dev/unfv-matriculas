'use client'

import { useActionState } from 'react'

import { deleteSchool, type SchoolActionState } from '../actions'

export function DeleteSchoolForm({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState<SchoolActionState, FormData>(
    deleteSchool,
    null,
  )

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />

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
        {pending ? 'Eliminando…' : 'Eliminar escuela'}
      </button>
    </form>
  )
}
