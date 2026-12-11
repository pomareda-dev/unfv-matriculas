'use client'

import { useActionState } from 'react'

import { UserRole } from '@/app/generated/prisma/enums'

import { createUser, type UserActionState } from '../actions'

export function NewUserForm() {
  const [state, formAction, pending] = useActionState<UserActionState, FormData>(
    createUser,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Correo
        <input
          type="email"
          name="email"
          required
          placeholder="nombre@demo"
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Contraseña (mínimo 8 caracteres)
        <input
          type="password"
          name="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Rol
        <select
          name="role"
          required
          defaultValue={UserRole.STUDENT}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        >
          {(Object.values(UserRole) as UserRole[]).map((role) => (
            <option key={role} value={role}>
              {role}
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
        {pending ? 'Creando…' : 'Crear usuario'}
      </button>
    </form>
  )
}
