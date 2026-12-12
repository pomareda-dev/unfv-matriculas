import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export const dynamic = 'force-dynamic'

export default async function PlanesPage() {
  await requireRole(UserRole.ACADEMIC)

  const curricula = await prisma.curriculum.findMany({
    include: {
      school: { include: { faculty: true } },
      _count: { select: { courses: true } },
    },
    orderBy: { id: 'asc' },
  })

  const countLabel = `${curricula.length} ${
    curricula.length === 1 ? 'plan registrado' : 'planes registrados'
  }`

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="type-display-2">Planes de estudio</h1>
          <p className="type-caption text-muted-foreground">{countLabel}</p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href="/academico/planes/nuevo" />}
        >
          Nuevo plan
        </Button>
      </header>

      {curricula.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
          <p className="type-body text-muted-foreground">
            Todavía no hay planes de estudio registrados.
          </p>
          <Button
            nativeButton={false}
            render={<Link href="/academico/planes/nuevo" />}
          >
            Nuevo plan
          </Button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
            <h2 className="type-label">Planes registrados</h2>
            <Badge variant="secondary" className="font-mono">
              {curricula.length}
            </Badge>
          </header>
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Escuela</TableHead>
                <TableHead>Cursos</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {curricula.map((curriculum) => (
                <TableRow key={curriculum.id.toString()}>
                  <TableCell className="font-medium">
                    {curriculum.code}
                  </TableCell>
                  <TableCell>{curriculum.name}</TableCell>
                  <TableCell>
                    {curriculum.school.name} — {curriculum.school.faculty.name}
                  </TableCell>
                  <TableCell>{curriculum._count.courses}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      aria-label={`Editar ${curriculum.name}`}
                      render={
                        <Link href={`/academico/planes/${curriculum.id}`} />
                      }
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
