import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export const dynamic = 'force-dynamic'

export default async function UsuariosPage() {
  await requireRole(UserRole.ADMIN)

  const users = await prisma.appUser.findMany({ orderBy: { id: 'asc' } })

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="type-display-2">Usuarios</h1>
          <p className="type-caption text-muted-foreground">
            Cuentas de acceso del sistema y su rol (RF-12). Cada cuenta tiene su
            usuario de Supabase Auth.
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href="/admin/usuarios/nuevo" />}
        >
          Nuevo usuario
        </Button>
      </header>

      {users.length === 0 ? (
        <Empty className="rounded-xl border border-dashed border-border bg-card">
          <EmptyHeader>
            <EmptyTitle>Todavía no hay usuarios</EmptyTitle>
            <EmptyDescription>
              Crea la primera cuenta con su rol para que pueda iniciar sesión.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/admin/usuarios/nuevo" />}
            >
              Nuevo usuario
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <section
          aria-labelledby="lista-usuarios"
          className="overflow-hidden rounded-xl border border-border bg-card"
        >
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
            <h2 id="lista-usuarios" className="type-label">
              Cuentas del sistema
            </h2>
            <Badge variant="secondary">{users.length} en total</Badge>
          </header>
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Correo</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Cuenta de acceso</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id.toString()}>
                  <TableCell className="font-medium">{user.email}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {ROLE_LABELS[user.role]}
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.active ? 'success' : 'secondary'}>
                      {user.active ? 'Activo' : 'Desactivado'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {user.authUserId === null ? 'Sin vincular' : 'Vinculada'}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      render={<Link href={`/admin/usuarios/${user.id}`} />}
                    >
                      Editar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </div>
  )
}
