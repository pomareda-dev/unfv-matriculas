'use client'

import { useActionState } from 'react'

import { createFaculty, type FacultyActionState } from '../actions'

export function NewFacultyForm() {
  const [state, formAction, pending] = useActionState<FacultyActionState, FormData>(
    createFaculty,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Código
        <input
          type="text"
          name="code"
          required
          maxLength={20}
          placeholder="FIEI"
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Nombre
        <input
          type="text"
          name="name"
          required
          maxLength={100}
          placeholder="Facultad de Ingeniería Electrónica e Informática"
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      {state?.error !== undefined && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? 'Creando…' : 'Crear facultad'}
      </button>
    </form>
  )
}
