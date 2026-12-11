'use client'

import { useActionState } from 'react'

import { deleteSection, type SectionActionState } from '../actions'

export function DeleteSectionForm({ id }: { id: number }) {
  const [state, formAction, pending] = useActionState<SectionActionState, FormData>(
    deleteSection,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />

      <p className="text-sm text-gray-500">
        Eliminar la sección también borra sus horarios. No se puede deshacer.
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
