import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { loadSectionOptions } from '../section-options'
import { NewSectionForm } from './new-section-form'

export const dynamic = 'force-dynamic'

export default async function NuevaSeccionPage() {
  await requireRole(UserRole.ACADEMIC)

  const { courseOptions, termOptions } = await loadSectionOptions()

  return (
    <div className="flex flex-col gap-4">
      <Link href="/academico/secciones" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a secciones
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">Nueva sección</h1>
        <p className="mt-1 text-sm text-gray-500">
          Registra una sección de un curso en un ciclo, con su docente,
          vacantes y horarios.
        </p>
        <NewSectionForm courseOptions={courseOptions} termOptions={termOptions} />
      </div>
    </div>
  )
}
