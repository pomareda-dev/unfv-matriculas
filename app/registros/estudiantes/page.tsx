import Link from 'next/link'

import { StudentStatus, UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { studentStatusLabel } from '@/app/lib/registros'
import { requireRole } from '@/app/lib/require-role'

import { StudentStatusForm } from './student-status-form'

export const dynamic = 'force-dynamic'

export default async function EstudiantesPage() {
  await requireRole(UserRole.REGISTRAR)

  const students = await prisma.student.findMany({
    include: { school: true, user: true },
    orderBy: { studentCode: 'asc' },
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Estudiantes</h1>
        <Link
          href="/registros/estudiantes/nuevo"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Nuevo estudiante
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Código</th>
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold">Escuela</th>
              <th className="px-4 py-3 font-semibold">Usuario</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {students.map((student) => (
              <tr key={student.id.toString()} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">
                  {student.studentCode}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/registros/estudiantes/${student.id}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {student.firstName} {student.lastName}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-700">{student.school.name}</td>
                <td className="px-4 py-3 text-gray-700">{student.user?.email ?? '—'}</td>
                <td className="px-4 py-3">
                  {student.status === StudentStatus.ENABLED ? (
                    <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                      {studentStatusLabel(student.status)}
                    </span>
                  ) : (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                      {studentStatusLabel(student.status)}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={`/registros/estudiantes/${student.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      Ver
                    </Link>
                    <Link
                      href={`/registros/estudiantes/${student.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      Editar
                    </Link>
                    <StudentStatusForm
                      id={student.id.toString()}
                      status={student.status}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {students.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                  Todavía no hay estudiantes registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
