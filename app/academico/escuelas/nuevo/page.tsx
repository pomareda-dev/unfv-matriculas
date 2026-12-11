import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { NewSchoolForm } from './new-school-form'

export const dynamic = 'force-dynamic'

export default async function NuevaEscuelaPage() {
  await requireRole(UserRole.ACADEMIC)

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
        <h1 className="text-xl font-bold text-gray-900">Nueva escuela</h1>
        <p className="mt-1 text-sm text-gray-500">
          Registra una escuela profesional dentro de una facultad existente.
        </p>
        {facultyOptions.length === 0 && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
            No hay facultades registradas: crea primero una facultad para poder
            asociar la escuela.
          </p>
        )}
        <NewSchoolForm faculties={facultyOptions} />
      </div>
    </div>
  )
}
