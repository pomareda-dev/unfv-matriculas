import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

export const dynamic = 'force-dynamic'

export default async function PlanesPage() {
  await requireRole(UserRole.ACADEMIC)

  const curricula = await prisma.curriculum.findMany({
    include: {
      school: { include: { faculty: true } },
      _count: { select: { courses: true } },
    },
    orderBy: { id: 'asc' },
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Planes de estudio</h1>
        <Link
          href="/academico/planes/nuevo"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Nuevo plan
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Código</th>
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold">Escuela</th>
              <th className="px-4 py-3 font-semibold">Cursos</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {curricula.map((curriculum) => (
              <tr key={curriculum.id.toString()} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link
                    href={`/academico/planes/${curriculum.id}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {curriculum.code}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-700">{curriculum.name}</td>
                <td className="px-4 py-3 text-gray-700">
                  {curriculum.school.name} — {curriculum.school.faculty.name}
                </td>
                <td className="px-4 py-3 text-gray-700">
                  {curriculum._count.courses}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/academico/planes/${curriculum.id}`}
                    className="text-blue-600 hover:underline"
                  >
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
            {curricula.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                  Todavía no hay planes de estudio registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
