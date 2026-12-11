import Link from 'next/link'
import { notFound } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { FacultyDeleteForm } from './faculty-delete-form'
import { FacultyEditForm } from './faculty-edit-form'

export const dynamic = 'force-dynamic'

export default async function FacultadDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ACADEMIC)

  const { id } = await params
  const facultyId = Number(id)
  if (!Number.isInteger(facultyId) || facultyId <= 0) notFound()

  const faculty = await prisma.faculty.findUnique({
    where: { id: BigInt(facultyId) },
    include: { _count: { select: { schools: true } } },
  })
  if (faculty === null) notFound()

  return (
    <div className="flex flex-col gap-4">
      <Link href="/academico/facultades" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a facultades
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">{faculty.name}</h1>
        <dl className="mt-4 flex flex-col gap-1 text-sm">
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Código:</dt>
            <dd className="text-gray-900">{faculty.code}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Escuelas asociadas:</dt>
            <dd className="text-gray-900">{faculty._count.schools}</dd>
          </div>
        </dl>

        <FacultyEditForm
          id={facultyId}
          code={faculty.code}
          name={faculty.name}
        />

        <FacultyDeleteForm id={facultyId} />
      </div>
    </div>
  )
}
