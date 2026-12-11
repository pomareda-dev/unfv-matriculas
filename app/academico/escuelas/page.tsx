import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

export const dynamic = 'force-dynamic'

export default async function EscuelasPage() {
  await requireRole(UserRole.ACADEMIC)

  const schools = await prisma.professionalSchool.findMany({
    orderBy: { name: 'asc' },
    include: {
      faculty: { select: { name: true } },
      _count: { select: { curricula: true } },
    },
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Escuelas</h1>
        <Link
          href="/academico/escuelas/nuevo"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Nueva escuela
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Código</th>
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold">Facultad</th>
              <th className="px-4 py-3 font-semibold">Planes</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {schools.map((school) => (
              <tr key={school.id.toString()} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-700">{school.code}</td>
                <td className="px-4 py-3 font-medium text-gray-900">{school.name}</td>
                <td className="px-4 py-3 text-gray-700">{school.faculty.name}</td>
                <td className="px-4 py-3 text-gray-700">{school._count.curricula}</td>
                <td className="px-4 py-3">
                  <Link
                    href={`/academico/escuelas/${school.id.toString()}`}
                    className="text-sm font-medium text-blue-600 hover:underline"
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
