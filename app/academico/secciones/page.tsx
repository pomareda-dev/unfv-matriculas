import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { summarizeSchedule } from './section-format'

export const dynamic = 'force-dynamic'

export default async function SeccionesPage() {
  await requireRole(UserRole.ACADEMIC)

  const sections = await prisma.section.findMany({
    include: { course: true, term: true, scheduleSlots: true },
    orderBy: [
      { term: { code: 'asc' } },
      { course: { code: 'asc' } },
      { code: 'asc' },
    ],
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Secciones</h1>
        <Link
          href="/academico/secciones/nuevo"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Nueva sección
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Sección</th>
              <th className="px-4 py-3 font-semibold">Curso</th>
              <th className="px-4 py-3 font-semibold">Ciclo</th>
              <th className="px-4 py-3 font-semibold">Docente</th>
              <th className="px-4 py-3 font-semibold">Vacantes</th>
              <th className="px-4 py-3 font-semibold">Horarios</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sections.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-gray-500">
                  Todavía no hay secciones registradas.
                </td>
              </tr>
            )}
            {sections.map((section) => (
              <tr key={section.id.toString()} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link
                    href={`/academico/secciones/${section.id.toString()}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {section.code}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-700">
                  {section.course.code} — {section.course.name}
                </td>
                <td className="px-4 py-3 text-gray-700">{section.term.code}</td>
                <td className="px-4 py-3 text-gray-700">{section.teacher}</td>
                <td className="px-4 py-3 text-gray-700">{section.totalSlots}</td>
                <td className="px-4 py-3 text-gray-700">
                  {summarizeSchedule(section.scheduleSlots)}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/academico/secciones/${section.id.toString()}`}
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
