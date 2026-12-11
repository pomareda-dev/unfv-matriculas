import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { NewFacultyForm } from './new-faculty-form'

export default async function NuevaFacultadPage() {
  await requireRole(UserRole.ACADEMIC)

  return (
    <div className="flex flex-col gap-4">
      <Link href="/academico/facultades" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a facultades
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">Nueva facultad</h1>
        <p className="mt-1 text-sm text-gray-500">
          Registrá una facultad de la universidad. Las escuelas profesionales se
          crean luego desde la sección Escuelas.
        </p>
        <NewFacultyForm />
      </div>
    </div>
  )
}
