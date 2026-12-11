import Link from 'next/link'
import { notFound } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import { getSessionUser } from '@/app/lib/session'

import { UserEditForm } from './user-edit-form'

export const dynamic = 'force-dynamic'

export default async function UsuarioDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ADMIN)

  const { id } = await params
  const userId = Number(id)
  if (!Number.isInteger(userId) || userId <= 0) notFound()

  const user = await prisma.appUser.findUnique({ where: { id: BigInt(userId) } })
  if (user === null) notFound()

  const session = await getSessionUser()
  const isSelf = session !== null && session.id === userId

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/usuarios" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a usuarios
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">{user.email}</h1>
        <dl className="mt-4 flex flex-col gap-1 text-sm">
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Rol actual:</dt>
            <dd className="text-gray-900">{ROLE_LABELS[user.role]} ({user.role})</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Estado:</dt>
            <dd className="text-gray-900">{user.active ? 'Activo' : 'Desactivado'}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Cuenta de auth:</dt>
            <dd className="text-gray-900">
              {user.authUserId === null ? 'sin vincular' : 'vinculada'}
            </dd>
          </div>
        </dl>

        {isSelf ? (
          <p className="mt-6 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
            Esta es tu propia cuenta: el sistema no permite modificar su rol ni
            su estado para evitar quedarte sin acceso.
          </p>
        ) : (
          <UserEditForm
            id={userId}
            role={user.role}
            active={user.active}
          />
        )}
      </div>
    </div>
  )
}
