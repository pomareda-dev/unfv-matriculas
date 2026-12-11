import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { loadSchoolOptions } from '../school-options'
import { NewStudentForm } from './new-student-form'

export const dynamic = 'force-dynamic'

export default async function NuevoEstudiantePage() {
  await requireRole(UserRole.REGISTRAR)

  const schools = await loadSchoolOptions()

  return (
    <div className="flex flex-col gap-4">
      <Link href="/registros/estudiantes" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a estudiantes
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">Nuevo estudiante</h1>
        <p className="mt-1 text-sm text-gray-500">
          Registrá al estudiante con su escuela profesional y creá su usuario de
          acceso (Supabase Auth). El plan de estudios se elige al matricularlo.
        </p>
        <NewStudentForm schools={schools} />
      </div>
    </div>
  )
}
