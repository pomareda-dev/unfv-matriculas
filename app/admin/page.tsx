import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export const dynamic = 'force-dynamic'

/** Panel del área: acceso a la gestión de usuarios y roles (RF-12). */
export default async function AdminPage() {
  await requireRole(UserRole.ADMIN)

  const [totalUsers, activeUsers] = await Promise.all([
    prisma.appUser.count(),
    prisma.appUser.count({ where: { active: true } }),
  ])

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="type-display-3">Administración</h1>
        <p className="type-caption text-muted-foreground">
          {totalUsers} usuarios del sistema · {activeUsers} activos. Gestiona las
          cuentas de acceso y el rol de cada persona en el sistema.
        </p>
      </header>

      <section aria-labelledby="tareas-administracion" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="tareas-administracion" className="type-display-1">
            Tareas del área
          </h2>
          <Badge variant="secondary">RF-12</Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="type-label">Usuarios y roles</CardTitle>
            <CardDescription>
              Alta de cuentas con su rol, cambio de rol y activación o
              desactivación del acceso. La cuenta de autenticación se crea junto
              con el usuario.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button nativeButton={false} render={<Link href="/admin/usuarios" />}>
              Gestionar usuarios
            </Button>
          </CardFooter>
        </Card>
      </section>
    </div>
  )
}
