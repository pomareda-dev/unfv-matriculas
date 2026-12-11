import Link from 'next/link'

import { AcademicTermStatus, UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { TERM_STATUS_LABELS, formatTermDate, formatTermFee } from './term-format'

export const dynamic = 'force-dynamic'

const STATUS_PILLS: Record<AcademicTermStatus, string> = {
  [AcademicTermStatus.OPEN]: 'bg-green-50 text-green-700',
  [AcademicTermStatus.PLANNED]: 'bg-gray-50 text-gray-700',
  [AcademicTermStatus.CLOSED]: 'bg-red-50 text-red-700',
}

export default async function CiclosPage() {
  await requireRole(UserRole.ACADEMIC)

  const terms = await prisma.academicTerm.findMany({ orderBy: { code: 'asc' } })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Ciclos académicos</h1>
        <Link
          href="/academico/ciclos/nuevo"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Nuevo ciclo
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Código</th>
              <th className="px-4 py-3 font-semibold">Inicio matrícula</th>
              <th className="px-4 py-3 font-semibold">Fin matrícula</th>
              <th className="px-4 py-3 font-semibold">Importe</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {terms.map((term) => (
              <tr key={term.id.toString()} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{term.code}</td>
                <td className="px-4 py-3 text-gray-700">
                  {formatTermDate(term.enrollmentStart)}
                </td>
                <td className="px-4 py-3 text-gray-700">
                  {formatTermDate(term.enrollmentEnd)}
                </td>
                <td className="px-4 py-3 text-gray-700">{formatTermFee(term.enrollmentFee)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_PILLS[term.status]}`}
                  >
                    {TERM_STATUS_LABELS[term.status]}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/academico/ciclos/${term.id.toString()}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
