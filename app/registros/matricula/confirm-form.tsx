'use client'

import { useActionState } from 'react'

import { registerEnrollmentPresencial, type PresencialActionState } from './actions'

/**
 * Confirmación presencial (RF-07): la selección viaja oculta y el servidor
 * revalida TODO en la transacción (RN-03..08) a nombre del estudiante
 * buscado por código.
 */
export function ConfirmPresencialForm({
  studentCode,
  termId,
  sectionIds,
}: {
  studentCode: string
  termId: string
  sectionIds: string[]
}) {
  const [state, formAction, pending] = useActionState<PresencialActionState, FormData>(
    registerEnrollmentPresencial,
    null,
  )

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="codigo" value={studentCode} />
      <input type="hidden" name="ciclo" value={termId} />
      {sectionIds.map((id) => (
        <input key={id} type="hidden" name="secciones" value={id} />
      ))}

      {state !== null && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? 'Registrando…' : 'Confirmar matrícula'}
      </button>
      <p className="text-xs text-gray-500">
        Al confirmar se validan periodo, habilitación, prerrequisitos,
        vacantes y cruces de horario en una sola transacción, a nombre del
        estudiante buscado.
      </p>
    </form>
  )
}
