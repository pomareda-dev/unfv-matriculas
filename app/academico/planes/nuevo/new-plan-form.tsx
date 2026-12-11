'use client'

import { useActionState } from 'react'

import { createCurriculum, type CurriculumActionState, type SchoolOption } from '../actions'

export function NewPlanForm({ schools }: { schools: SchoolOption[] }) {
  const [state, formAction, pending] = useActionState<CurriculumActionState, FormData>(
    createCurriculum,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Escuela profesional
        <select
          name="schoolId"
          required
          defaultValue=""
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        >
          <option value="" disabled>
            Selecciona una escuela
          </option>
          {schools.map((school) => (
            <option key={school.id} value={school.id}>
              {school.name} — {school.facultyName}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Código (máximo 20 caracteres)
        <input
          type="text"
          name="code"
          required
          maxLength={20}
          placeholder="2017"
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
          placeholder="Plan de estudios 2017"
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
        {pending ? 'Creando…' : 'Crear plan'}
      </button>
    </form>
  )
}
