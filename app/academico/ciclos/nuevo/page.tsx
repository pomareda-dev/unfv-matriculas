import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { NewTermForm } from './new-term-form'

export default async function NuevoCicloPage() {
  await requireRole(UserRole.ACADEMIC)

  return (
    <div className="flex flex-col gap-4">
      <Link href="/academico/ciclos" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a ciclos
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">Nuevo ciclo</h1>
        <p className="mt-1 text-sm text-gray-500">
          Registra un ciclo académico con su ventana de matrícula, importe y
          estado.
        </p>
        <NewTermForm />
      </div>
    </div>
  )
}
