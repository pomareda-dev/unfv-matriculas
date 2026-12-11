import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
import { ROLE_LABELS } from '@/app/lib/role-labels'

export const dynamic = 'force-dynamic'

export default async function UsuariosPage() {
  await requireRole(UserRole.ADMIN)

  const users = await prisma.appUser.findMany({ orderBy: { id: 'asc' } })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Usuarios</h1>
        <Link
          href="/admin/usuarios/nuevo"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Nuevo usuario
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Correo</th>
              <th className="px-4 py-3 font-semibold">Rol</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Vinculado a Auth</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((user) => (
              <tr key={user.id.toString()} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/usuarios/${user.id}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {user.email}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-700">{ROLE_LABELS[user.role]}</td>
                <td className="px-4 py-3">
                  {user.active ? (
                    <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                      Activo
                    </span>
                  ) : (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                      Desactivado
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-400">
                  {user.authUserId === null ? '—' : 'Sí'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
