'use client'

import { useActionState } from 'react'

import { StudentStatus } from '@/app/generated/prisma/enums'
import { studentStatusLabel } from '@/app/lib/registros'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

import { setStudentStatus, type StudentActionState } from './actions'

/**
 * Cambio rápido de estado (RN-04: la baja lógica). Se usa dentro de la
 * lista y en la ficha del estudiante; no existe borrado físico.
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
    <form action={formAction} className="flex flex-col items-start gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={nextStatus} />

      {state?.error !== undefined && (
        <Alert variant="destructive" className="py-2">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={pending}
        title={`Dejar al estudiante como ${studentStatusLabel(nextStatus).toLowerCase()}`}
      >
        {pending
          ? 'Guardando…'
          : status === StudentStatus.ENABLED
            ? 'Inhabilitar'
            : 'Habilitar'}
      </Button>
    </form>
  )
}
