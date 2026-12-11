import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { NewUserForm } from './new-user-form'

export default async function NuevoUsuarioPage() {
  await requireRole(UserRole.ADMIN)

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/usuarios" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a usuarios
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">Nuevo usuario</h1>
        <p className="mt-1 text-sm text-gray-500">
          Crea la cuenta de autenticación (Supabase Auth) y su rol en el
          sistema. El usuario ingresa luego desde /login.
        </p>
        <NewUserForm />
      </div>
    </div>
  )
}
