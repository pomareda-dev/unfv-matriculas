'use client'

import { useActionState } from 'react'

import { updateSchool, type SchoolActionState } from '../actions'

type FacultyOption = { id: string; name: string }

export function SchoolEditForm({
  id,
  code,
  name,
  facultyId,
  faculties,
}: {
  id: string
  code: string
  name: string
  facultyId: string
  faculties: FacultyOption[]
}) {
  const [state, formAction, pending] = useActionState<SchoolActionState, FormData>(
    updateSchool,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Código (máximo 20 caracteres)
        <input
          type="text"
          name="code"
          required
          maxLength={20}
          defaultValue={code}
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Nombre (máximo 100 caracteres)
        <input
          type="text"
          name="name"
          required
          maxLength={100}
          defaultValue={name}
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Facultad
        <select
          name="facultyId"
          required
          defaultValue={facultyId}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        >
          {faculties.map((faculty) => (
            <option key={faculty.id} value={faculty.id}>
              {faculty.name}
            </option>
          ))}
        </select>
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
        {pending ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </form>
  )
}
