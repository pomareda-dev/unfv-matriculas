import { redirect } from 'next/navigation'

import { getSessionUser } from '@/app/lib/session'

import { BancoDemoForm } from './banco-demo-form'

/**
 * F6, T4 — Banco demo (RF-09, S2/S11): simula la entidad bancaria del
 * documento. Requiere sesión (cualquier rol); sin sesión manda a /login,
 * como el resto de las áreas.
 *
 * R1-002 (revisión nativa): el banco NO consulta los datos del pago ni
 * muestra información del estudiante (los códigos son predecibles y
 * cualquier rol logueado puede pasar por acá). Como un banco real, solo
 * recibe el código y el monto que el estudiante le dicta; si algo no
 * coincide, responde el webhook de la universidad.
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

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
          Banco demo
        </p>
        <h1 className="text-xl font-bold text-gray-900">Pago de matrícula UNFV</h1>
        <p className="text-sm text-gray-600">
          Simulación de la ventanilla bancaria: como en un banco real, la
          ventanilla no conoce tu matrícula — ingresá el código de pago y el
          monto tal como figuran en tu vista de matrícula. La operación viaja
          firmada al webhook de la universidad (RN-09), que confirma la
          matrícula si el importe coincide (RN-10).
        </p>
      </header>

      <BancoDemoForm defaultCode={codeParam === '' ? undefined : codeParam} />
    </main>
  )
}
