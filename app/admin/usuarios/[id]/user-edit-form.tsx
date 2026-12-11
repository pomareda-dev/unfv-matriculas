'use client'

import { useActionState } from 'react'

import { UserRole } from '@/app/generated/prisma/enums'
import { ROLE_LABELS } from '@/app/lib/role-labels'

import { updateUser, type UserActionState } from '../actions'

export function UserEditForm({
  id,
  role,
  active,
}: {
  id: number
  role: UserRole
  active: boolean
}) {
  const [state, formAction, pending] = useActionState<UserActionState, FormData>(
    updateUser,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Rol
        <select
          name="role"
          defaultValue={role}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        >
          {(Object.values(UserRole) as UserRole[]).map((value) => (
            <option key={value} value={value}>
              {ROLE_LABELS[value]} ({value})
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-2 text-sm font-medium text-gray-700">
        <legend>Estado de la cuenta</legend>
        <label className="flex items-center gap-2 font-normal">
          <input
            type="radio"
            name="active"
            value="true"
            defaultChecked={active}
            className="accent-blue-600"
          />
          Activo — puede iniciar sesión
        </label>
        <label className="flex items-center gap-2 font-normal">
          <input
            type="radio"
            name="active"
            value="false"
            defaultChecked={!active}
            className="accent-blue-600"
          />
          Desactivado — se le bloquea el acceso
        </label>
      </fieldset>

      {state?.error !== undefined && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state === null && pending && (
        <p className="text-sm text-gray-500">Guardando…</p>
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
