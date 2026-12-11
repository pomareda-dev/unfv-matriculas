import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { loadSchoolOptions } from '../school-options'
import { NewPlanForm } from './new-plan-form'

export const dynamic = 'force-dynamic'

export default async function NuevoPlanPage() {
  await requireRole(UserRole.ACADEMIC)

  const schools = await loadSchoolOptions()

  return (
    <div className="flex flex-col gap-4">
      <Link href="/academico/planes" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a planes
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">Nuevo plan de estudios</h1>
        <p className="mt-1 text-sm text-gray-500">
          Registra un plan de estudios asociado a una escuela profesional. Los
          cursos se agregan luego desde el CRUD de cursos.
        </p>
        <NewPlanForm schools={schools} />
      </div>
    </div>
  )
}
