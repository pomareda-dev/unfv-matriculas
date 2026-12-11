import { redirect } from 'next/navigation'

import { formatTermFee } from '@/app/academico/ciclos/term-format'
import { PAYMENT_STATUS_LABELS, getPaymentByCode } from '@/app/lib/pagos-queries'
import { getSessionUser } from '@/app/lib/session'

import { BancoDemoForm } from './banco-demo-form'

/**
 * F6, T4 — Banco demo (RF-09, S2/S11): simula la entidad bancaria del
 * documento. Requiere sesión (cualquier rol); sin sesión manda a /login,
 * como el resto de las áreas.
 */

export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export default async function BancoDemoPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getSessionUser()
  if (user === null) redirect('/login')

  const params = await searchParams
  const codeParam = firstValue(params.codigo)?.trim() ?? ''
  const payment = codeParam === '' ? null : await getPaymentByCode(codeParam)

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
          Banco demo
        </p>
        <h1 className="text-xl font-bold text-gray-900">Pago de matrícula UNFV</h1>
        <p className="text-sm text-gray-600">
          Simulación de la ventanilla bancaria: ingresá el código de pago de la
          matrícula y el monto. La operación viaja firmada al webhook de la
          universidad (RN-09), que confirma la matrícula si el importe coincide
          (RN-10).
        </p>
      </header>

      {codeParam !== '' && payment === null && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          No existe un pago con el código <span className="font-mono">{codeParam}</span>.
          Verificá el código en la vista de la matrícula.
        </p>
      )}

      {payment !== null && (
        <section className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700">
          <p>
            Pago <span className="font-semibold text-gray-900">{payment.paymentCode}</span> ·
            estado{' '}
            <span className="font-semibold text-gray-900">
              {PAYMENT_STATUS_LABELS[payment.status]}
            </span>
          </p>
          <p>
            {payment.enrollment.student.firstName}{' '}
            {payment.enrollment.student.lastName} (
            <span className="font-mono">{payment.enrollment.student.studentCode}</span>) ·
            ciclo <span className="font-semibold">{payment.enrollment.term.code}</span> · importe{' '}
            <span className="font-semibold text-gray-900">
              {formatTermFee(payment.amount)}
            </span>
          </p>
        </section>
      )}

      <BancoDemoForm
        defaultCode={codeParam === '' ? undefined : codeParam}
        defaultAmount={payment === null ? undefined : payment.amount.toString()}
      />
    </main>
  )
}
