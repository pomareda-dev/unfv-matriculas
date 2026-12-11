'use client'

import { useActionState } from 'react'

import { StudentStatus } from '@/app/generated/prisma/enums'
import { studentStatusLabel } from '@/app/lib/registros'

import { setStudentStatus, type StudentActionState } from './actions'

/**
 * Quick status toggle (RN-04: the soft "baja"). Used inline in the list and
 * on the detail page; there is no hard delete for students.
 */
export function StudentStatusForm({
  id,
  status,
}: {
  id: string
  status: StudentStatus
}) {
  const nextStatus =
    status === StudentStatus.ENABLED ? StudentStatus.DISABLED : StudentStatus.ENABLED
  const [state, formAction, pending] = useActionState<StudentActionState, FormData>(
    setStudentStatus,
    null,
  )

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={nextStatus} />

      {state?.error !== undefined && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        title={`Dejar al estudiante como ${studentStatusLabel(nextStatus).toLowerCase()}`}
        className="self-start rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-60"
      >
        {pending
          ? 'Guardando…'
          : status === StudentStatus.ENABLED
            ? 'Inhabilitar'
            : 'Habilitar'}
      </button>
    </form>
  )
}
