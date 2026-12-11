'use client'

import { useActionState } from 'react'

import { registerMyEnrollment, type EnrollmentActionState } from './actions'

/**
 * Confirmación de la matrícula (RF-06): la selección viaja oculta y el
 * servidor revalida TODO en la transacción (RN-03..08) antes de registrar.
 */
export function ConfirmEnrollmentForm({
  termId,
  sectionIds,
}: {
  termId: string
  sectionIds: string[]
}) {
  const [state, formAction, pending] = useActionState<EnrollmentActionState, FormData>(
    registerMyEnrollment,
    null,
  )

  return (
    <form action={formAction} className="flex flex-col gap-4">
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
        className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? 'Registrando…' : 'Confirmar matrícula'}
      </button>
      <p className="text-xs text-gray-500">
        Al confirmar se validan periodo, habilitación, prerrequisitos,
        vacantes y cruces de horario en una sola transacción.
      </p>
    </form>
  )
}
