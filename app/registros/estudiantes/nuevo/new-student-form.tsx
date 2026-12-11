'use client'

import { useActionState } from 'react'

import {
  createStudent,
  type SchoolOption,
  type StudentActionState,
} from '../actions'

export function NewStudentForm({ schools }: { schools: SchoolOption[] }) {
  const [state, formAction, pending] = useActionState<StudentActionState, FormData>(
    createStudent,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Código de estudiante (6 a 12 dígitos)
        <input
          type="text"
          name="studentCode"
          required
          inputMode="numeric"
          pattern="\d{6,12}"
          maxLength={12}
          placeholder="20230045"
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Nombres
        <input
          type="text"
          name="firstName"
          required
          maxLength={100}
          placeholder="María Elena"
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
          placeholder="Quispe Ramos"
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Escuela profesional
        <select
          name="schoolId"
          required
          defaultValue=""
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        >
          <option value="" disabled>
            Seleccioná una escuela
          </option>
          {schools.map((school) => (
            <option key={school.id} value={school.id}>
              {school.name} — {school.facultyName}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Correo (será su usuario del sistema)
        <input
          type="email"
          name="email"
          required
          placeholder="maria.quispe@unfv.edu.pe"
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Contraseña inicial (mínimo 8 caracteres)
        <input
          type="password"
          name="password"
          required
          minLength={8}
          autoComplete="new-password"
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
        {pending ? 'Registrando…' : 'Registrar estudiante'}
      </button>
    </form>
  )
}
