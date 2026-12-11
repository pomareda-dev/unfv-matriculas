import Link from 'next/link'
import { notFound } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import {
  TERM_STATUS_LABELS,
  formatTermDate,
  formatTermFee,
  toDateInputValue,
  toFeeInputValue,
} from '../term-format'
import { DeleteTermForm } from './delete-term-form'
import { TermEditForm } from './term-edit-form'

export const dynamic = 'force-dynamic'

export default async function CicloDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ACADEMIC)

  const { id } = await params
  const termId = Number(id)
  if (!Number.isInteger(termId) || termId <= 0) notFound()

  const term = await prisma.academicTerm.findUnique({ where: { id: BigInt(termId) } })
  if (term === null) notFound()

  return (
    <div className="flex flex-col gap-4">
      <Link href="/academico/ciclos" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">{term.code}</h1>
        <dl className="mt-4 flex flex-col gap-1 text-sm">
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Inicio de matrícula:</dt>
            <dd className="text-gray-900">{formatTermDate(term.enrollmentStart)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Fin de matrícula:</dt>
            <dd className="text-gray-900">{formatTermDate(term.enrollmentEnd)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Importe:</dt>
            <dd className="text-gray-900">{formatTermFee(term.enrollmentFee)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Estado:</dt>
            <dd className="text-gray-900">{TERM_STATUS_LABELS[term.status]}</dd>
          </div>
        </dl>

        <TermEditForm
          id={termId}
          code={term.code}
          enrollmentStart={toDateInputValue(term.enrollmentStart)}
          enrollmentEnd={toDateInputValue(term.enrollmentEnd)}
          enrollmentFee={toFeeInputValue(term.enrollmentFee)}
          status={term.status}
        />
      </div>

      <div className="rounded-xl border border-red-200 bg-white p-6">
        <h2 className="text-base font-bold text-gray-900">Eliminar ciclo</h2>
        <DeleteTermForm id={termId} />
      </div>
    </div>
  )
}
