'use client'

import { useActionState } from 'react'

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
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Código de pago
        <input
          name="codigo"
          defaultValue={defaultCode ?? ''}
          required
          placeholder="UNFV-20261-20230045"
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 font-mono text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Monto a pagar (S/)
        <input
          name="monto"
          required
          inputMode="decimal"
          placeholder="350.00"
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Referencia bancaria (opcional)
        <input
          name="referencia"
          placeholder="OP-123456"
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
      </label>

      {state !== null && 'error' in state && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state !== null && 'success' in state && (
        <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? 'Procesando…' : 'Pagar'}
      </button>

      <p className="text-xs text-gray-500">
        El banco demo firma la operación con HMAC y la envía al webhook de la
        universidad, que confirma o rechaza el pago según el importe (RN-09/10).
        Un monto distinto al de la matrícula genera un código nuevo para
        reintentar.
      </p>
    </form>
  )
}
