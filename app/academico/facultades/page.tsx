import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

export const dynamic = 'force-dynamic'

export default async function FacultadesPage() {
  await requireRole(UserRole.ACADEMIC)

  const faculties = await prisma.faculty.findMany({
    orderBy: { code: 'asc' },
    include: { _count: { select: { schools: true } } },
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Facultades</h1>
        <Link
          href="/academico/facultades/nuevo"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Nueva facultad
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Código</th>
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold">Escuelas</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {faculties.map((faculty) => (
              <tr key={faculty.id.toString()} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{faculty.code}</td>
                <td className="px-4 py-3">
                  <Link
                    href={`/academico/facultades/${faculty.id}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {faculty.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-700">{faculty._count.schools}</td>
                <td className="px-4 py-3">
                  <Link
                    href={`/academico/facultades/${faculty.id}`}
                    className="text-blue-600 hover:underline"
                  >
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
            {faculties.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-gray-500">
                  Todavía no hay facultades registradas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
