import Link from 'next/link'
import { notFound } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { DeleteSchoolForm } from './delete-school-form'
import { SchoolEditForm } from './school-edit-form'

export const dynamic = 'force-dynamic'

export default async function EscuelaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ACADEMIC)

  const { id } = await params
  const schoolId = Number(id)
  if (!Number.isInteger(schoolId) || schoolId <= 0) notFound()

  const school = await prisma.professionalSchool.findUnique({
    where: { id: BigInt(schoolId) },
    include: {
      faculty: { select: { name: true } },
      _count: { select: { curricula: true, students: true } },
    },
  })
  if (school === null) notFound()

  const faculties = await prisma.faculty.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  })
  // BigInt ids must stay server-side: the client form receives strings.
  const facultyOptions = faculties.map((faculty) => ({
    id: faculty.id.toString(),
    name: faculty.name,
  }))

  return (
    <div className="flex flex-col gap-4">
      <Link href="/academico/escuelas" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a escuelas
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">{school.name}</h1>
        <dl className="mt-4 flex flex-col gap-1 text-sm">
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Código:</dt>
            <dd className="text-gray-900">{school.code}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Facultad:</dt>
            <dd className="text-gray-900">{school.faculty.name}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Planes:</dt>
            <dd className="text-gray-900">{school._count.curricula}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Estudiantes:</dt>
            <dd className="text-gray-900">{school._count.students}</dd>
          </div>
        </dl>

        <SchoolEditForm
          id={school.id.toString()}
          code={school.code}
          name={school.name}
          facultyId={school.facultyId.toString()}
          faculties={facultyOptions}
        />
      </div>

      <div className="rounded-xl border border-red-200 bg-white p-6">
        <h2 className="text-lg font-bold text-gray-900">Eliminar escuela</h2>
        <p className="mt-1 text-sm text-gray-500">
          Solo se puede eliminar una escuela sin planes ni estudiantes
          asociados.
        </p>
        <DeleteSchoolForm id={school.id.toString()} />
      </div>
    </div>
  )
}
