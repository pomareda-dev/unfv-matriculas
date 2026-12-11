import Link from 'next/link'
import { notFound } from 'next/navigation'

import { StudentStatus, UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { studentStatusLabel } from '@/app/lib/registros'
import { requireRole } from '@/app/lib/require-role'

import { loadSchoolOptions } from '../school-options'
import { StudentStatusForm } from '../student-status-form'
import { StudentEditForm } from './student-edit-form'

export const dynamic = 'force-dynamic'

export default async function EstudianteDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.REGISTRAR)

  const { id } = await params
  const studentId = Number(id)
  if (!Number.isInteger(studentId) || studentId <= 0) notFound()

  const student = await prisma.student.findUnique({
    where: { id: BigInt(studentId) },
    include: { school: { include: { faculty: true } }, user: true },
  })
  if (student === null) notFound()

  const schools = await loadSchoolOptions()

  return (
    <div className="flex flex-col gap-4">
      <Link href="/registros/estudiantes" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a estudiantes
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">
          {student.firstName} {student.lastName}
        </h1>
        <dl className="mt-4 flex flex-col gap-1 text-sm">
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Código:</dt>
            <dd className="text-gray-900">{student.studentCode}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Escuela:</dt>
            <dd className="text-gray-900">
              {student.school.name} — {student.school.faculty.name}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Usuario:</dt>
            <dd className="text-gray-900">{student.user?.email ?? '—'}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Estado:</dt>
            <dd className="text-gray-900">{studentStatusLabel(student.status)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-gray-500">
          El código y el correo no se pueden modificar después del registro. El
          plan de estudios se elige al matricular al estudiante.
        </p>

        <StudentEditForm
          id={student.id.toString()}
          firstName={student.firstName}
          lastName={student.lastName}
          schoolId={student.schoolId.toString()}
          schools={schools}
        />

        <div className="mt-6 border-t border-gray-100 pt-6">
          <h2 className="text-sm font-semibold text-gray-900">Estado del estudiante</h2>
          <p className="mt-1 mb-3 text-sm text-gray-500">
            {student.status === StudentStatus.ENABLED
              ? 'El estudiante está habilitado. Inhabilitarlo es la baja del sistema: no se borra ningún registro.'
              : 'El estudiante está inhabilitado (baja). Podés habilitarlo nuevamente.'}
          </p>
          <StudentStatusForm id={student.id.toString()} status={student.status} />
        </div>
      </div>
    </div>
  )
}
