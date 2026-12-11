'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup } from '@/components/ui/field'

import { registerMyEnrollment, type EnrollmentActionState } from './actions'

/**
 * Confirmación de la matrícula (RF-06): la selección viaja oculta y el
 * servidor revalida todo en la transacción (RN-03..08) antes de registrar.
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

      <FieldGroup>
        {state !== null && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Field>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? 'Registrando…' : 'Confirmar matrícula'}
          </Button>
          <FieldDescription>
            Al confirmar se validan periodo, habilitación, prerrequisitos,
            vacantes y cruces de horario en una sola transacción.
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
