import Link from 'next/link'

import { formatTermFee } from '@/app/academico/ciclos/term-format'
import { PaymentStatus } from '@/app/generated/prisma/enums'
import {
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_STYLES,
  listPayments,
} from '@/app/lib/pagos-queries'
import { getOfferTerms } from '@/app/lib/oferta'

/**
 * F6, T5 — Tesorería (S4): listado y supervisión de pagos. Read-only: las
 * transiciones de pago son automáticas vía webhook (RN-09/10); acá se
 * observa el estado de cada intento, con filtros por estado y ciclo.
 */

export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

function parseStatus(value: string | undefined): PaymentStatus | undefined {
  return value === 'PENDING' || value === 'VALIDATED' || value === 'REJECTED' ? value : undefined
}

export default async function TesoreriaPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const status = parseStatus(firstValue(params.estado))
  const termParam = firstValue(params.ciclo)
  const termId =
    termParam !== undefined && /^\d+$/.test(termParam) ? BigInt(termParam) : undefined

  const [terms, payments] = await Promise.all([
    getOfferTerms(),
    listPayments({ status, termId }),
  ])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-gray-900">Pagos</h1>
        <Link
          href="/banco-demo"
          className="text-sm font-medium text-blue-600 transition hover:text-blue-700"
        >
          Abrir el banco demo →
        </Link>
      </div>

      <p className="text-sm text-gray-600">
        Cada pago llega del webhook del banco demo (RN-09): los montos correctos
        confirman la matrícula (RN-10) y los incorrectos dejan el intento
        rechazado con un código nuevo para reintentar. Esta vista es de
        supervisión: no modifica pagos.
      </p>

      {/* Filtros (GET): estado y ciclo */}
      <form className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Estado
          <select
            name="estado"
            defaultValue={status ?? ''}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Todos</option>
            {Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Ciclo
          <select
            name="ciclo"
            defaultValue={termId === undefined ? '' : termId.toString()}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Todos</option>
            {terms.map((term) => (
              <option key={term.id.toString()} value={term.id.toString()}>
                {term.code}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Filtrar
        </button>
      </form>

      {payments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
          No hay pagos que coincidan con el filtro.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-2 font-semibold">Código</th>
                <th className="px-4 py-2 font-semibold">Estudiante</th>
                <th className="px-4 py-2 font-semibold">Matrícula</th>
                <th className="px-4 py-2 font-semibold">Ciclo</th>
                <th className="px-4 py-2 font-semibold">Monto</th>
                <th className="px-4 py-2 font-semibold">Estado</th>
                <th className="px-4 py-2 font-semibold">Referencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {payments.map((payment) => (
                <tr key={payment.id.toString()}>
                  <td className="px-4 py-3 font-mono text-xs text-gray-900">
                    {payment.paymentCode}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {payment.enrollment.student.firstName}{' '}
                    {payment.enrollment.student.lastName}{' '}
                    <span className="font-mono text-xs text-gray-500">
                      ({payment.enrollment.student.studentCode})
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-700">
                    {payment.enrollment.code}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{payment.enrollment.term.code}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {formatTermFee(payment.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                        PAYMENT_STATUS_STYLES[payment.status]
                      }`}
                    >
                      {PAYMENT_STATUS_LABELS[payment.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    {payment.bankReference ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
