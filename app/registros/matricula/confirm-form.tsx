'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

import { registerEnrollmentPresencial, type PresencialActionState } from './actions'

/**
 * Confirmación presencial (RF-07): la selección viaja oculta y el servidor
 * revalida todo en la transacción (RN-03..08) a nombre del estudiante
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
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" size="lg" disabled={pending} className="self-start">
        {pending ? 'Registrando…' : 'Confirmar matrícula'}
      </Button>
      <p className="type-caption text-muted-foreground">
        Al confirmar se validan periodo, habilitación, prerrequisitos, vacantes
        y cruces de horario en una sola transacción, a nombre del estudiante
        buscado.
      </p>
    </form>
  )
}
