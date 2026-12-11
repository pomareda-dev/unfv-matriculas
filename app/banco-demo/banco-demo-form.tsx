'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

import { payInBancoDemo, type BancoDemoActionState } from './actions'

/**
 * F6, T4 — Formulario del banco demo (S2): código + monto + referencia.
 * La firma HMAC y el envío al webhook ocurren en la server action; acá
 * solo se recoge el resultado. R1-002: el banco no prellena ni muestra
 * datos del pago — el estudiante dicta código y monto.
 */
export function BancoDemoForm({ defaultCode }: { defaultCode?: string }) {
  const [state, formAction, pending] = useActionState<BancoDemoActionState, FormData>(
    payInBancoDemo,
    null,
  )

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="codigo">Código de pago</FieldLabel>
          <Input
            id="codigo"
            name="codigo"
            defaultValue={defaultCode ?? ''}
            required
            placeholder="UNFV-20261-20230045"
            className="font-mono"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="monto">Monto a pagar (S/)</FieldLabel>
          <Input
            id="monto"
            name="monto"
            required
            inputMode="decimal"
            placeholder="350.00"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="referencia">
            Referencia bancaria (opcional)
          </FieldLabel>
          <Input
            id="referencia"
            name="referencia"
            placeholder="OP-123456"
            className="font-mono"
          />
        </Field>

        {state !== null && 'error' in state && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}
        {state !== null && 'success' in state && (
          <Alert className="border-success-surface bg-success-surface text-success">
            <AlertDescription className="font-medium text-success">
              {state.success}
            </AlertDescription>
          </Alert>
        )}

        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? 'Procesando…' : 'Pagar'}
        </Button>

        <p className="type-caption text-muted-foreground">
          El banco demo firma la operación con HMAC y la envía al webhook de la
          universidad, que confirma o rechaza el pago según el importe
          (RN-09/RN-10). Un monto distinto al de la matrícula genera un código
          nuevo para reintentar.
        </p>
      </FieldGroup>
    </form>
  )
}
