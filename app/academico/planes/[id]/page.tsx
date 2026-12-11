import Link from 'next/link'
import { notFound } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { loadSchoolOptions } from '../school-options'
import { PlanDeleteForm } from './plan-delete-form'
import { PlanEditForm } from './plan-edit-form'

export const dynamic = 'force-dynamic'

export default async function PlanDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ACADEMIC)

  const { id } = await params
  const curriculumId = Number(id)
  if (!Number.isInteger(curriculumId) || curriculumId <= 0) notFound()

  const curriculum = await prisma.curriculum.findUnique({
    where: { id: BigInt(curriculumId) },
    include: {
      school: { include: { faculty: true } },
      _count: { select: { courses: true } },
    },
  })
  if (curriculum === null) notFound()

  const schools = await loadSchoolOptions()
  const courseCount = curriculum._count.courses

  return (
    <div className="flex flex-col gap-4">
      <Link href="/academico/planes" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">{curriculum.name}</h1>
        <dl className="mt-4 flex flex-col gap-1 text-sm">
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Código:</dt>
            <dd className="text-gray-900">{curriculum.code}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Escuela:</dt>
            <dd className="text-gray-900">
              {curriculum.school.name} — {curriculum.school.faculty.name}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Cursos:</dt>
            <dd className="text-gray-900">{courseCount}</dd>
          </div>
        </dl>

        <PlanEditForm
          id={curriculumId.toString()}
          schoolId={curriculum.schoolId.toString()}
          code={curriculum.code}
          name={curriculum.name}
          schools={schools}
        />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-bold text-gray-900">Eliminar plan</h2>
        <p className="mt-1 text-sm text-gray-500">
          {courseCount > 0
            ? `Este plan tiene ${courseCount} curso(s) asociado(s): no se puede eliminar mientras existan.`
            : 'El plan no tiene cursos asociados y se puede eliminar.'}
        </p>
        <PlanDeleteForm id={curriculumId.toString()} />
      </div>
    </div>
  )
}
