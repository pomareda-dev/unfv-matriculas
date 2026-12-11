'use client'

import { useActionState } from 'react'

import {
  updateStudent,
  type SchoolOption,
  type StudentActionState,
} from '../actions'

/**
 * Editable student fields (RF-03). The student code and email are immutable
 * once registered (S5), so the detail page shows them read-only instead.
 */
export function StudentEditForm({
  id,
  firstName,
  lastName,
  schoolId,
  schools,
}: {
  id: string
  firstName: string
  lastName: string
  schoolId: string
  schools: SchoolOption[]
}) {
  const [state, formAction, pending] = useActionState<StudentActionState, FormData>(
    updateStudent,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Nombres
        <input
          type="text"
          name="firstName"
          required
          maxLength={100}
          defaultValue={firstName}
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Apellidos
        <input
          type="text"
          name="lastName"
          required
          maxLength={100}
          defaultValue={lastName}
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Escuela profesional
        <select
          name="schoolId"
          required
          defaultValue={schoolId}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        >
          {schools.map((school) => (
            <option key={school.id} value={school.id}>
              {school.name} — {school.facultyName}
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
