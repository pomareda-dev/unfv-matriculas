import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

export const dynamic = 'force-dynamic'

export default async function CursosPage() {
  await requireRole(UserRole.ACADEMIC)

  const courses = await prisma.course.findMany({
    include: {
      curriculum: true,
      _count: { select: { prerequisites: true } },
    },
    orderBy: [
      { curriculum: { name: 'asc' } },
      { cycleLevel: 'asc' },
      { code: 'asc' },
    ],
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Cursos</h1>
        <Link
          href="/academico/cursos/nuevo"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Nuevo curso
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Código</th>
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold">Plan</th>
              <th className="px-4 py-3 font-semibold">Créditos</th>
              <th className="px-4 py-3 font-semibold">Ciclo</th>
              <th className="px-4 py-3 font-semibold">Prerrequisitos</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {courses.map((course) => (
              <tr key={course.id.toString()} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link
                    href={`/academico/cursos/${course.id.toString()}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {course.code}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-700">{course.name}</td>
                <td className="px-4 py-3 text-gray-700">
                  {course.curriculum.code} — {course.curriculum.name}
                </td>
                <td className="px-4 py-3 text-gray-700">{course.credits}</td>
                <td className="px-4 py-3 text-gray-700">{course.cycleLevel}</td>
                <td className="px-4 py-3 text-gray-700">
                  {course._count.prerequisites}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/academico/cursos/${course.id.toString()}`}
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

      {courses.length === 0 && (
        <p className="text-sm text-gray-500">
          Todavía no hay cursos registrados. Crea el primero con «Nuevo curso».
        </p>
      )}
    </div>
  )
}
