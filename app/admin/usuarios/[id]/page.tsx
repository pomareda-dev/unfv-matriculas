import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ArrowLeft, Warning } from '@phosphor-icons/react/dist/ssr'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import { getSessionUser } from '@/app/lib/session'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'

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
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/usuarios"
        className="inline-flex w-fit items-center gap-2 type-caption text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Volver a usuarios
      </Link>

      <div className="max-w-2xl rounded-xl border border-border bg-card p-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="type-display-2">{user.email}</h1>
          <Badge variant={user.active ? 'success' : 'secondary'}>
            {user.active ? 'Activo' : 'Desactivado'}
          </Badge>
        </header>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <dt className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
              Rol actual
            </dt>
            <dd className="type-body text-foreground">
              {ROLE_LABELS[user.role]}{' '}
              <span className="font-mono type-caption text-muted-foreground">
                ({user.role})
              </span>
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
              Cuenta de acceso
            </dt>
            <dd className="type-body text-foreground">
              {user.authUserId === null ? 'Sin vincular' : 'Vinculada'}
            </dd>
          </div>
        </dl>

        {isSelf ? (
          <Alert className="mt-6 border-border bg-card">
            <Warning aria-hidden="true" />
            <AlertDescription>
              Esta es tu propia cuenta: el sistema no permite modificar su rol
              ni su estado para evitar que quedes sin acceso.
            </AlertDescription>
          </Alert>
        ) : (
          <UserEditForm id={userId} role={user.role} active={user.active} />
        )}
      </div>
    </div>
  )
}
