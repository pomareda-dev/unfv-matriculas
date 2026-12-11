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

export default async function EscuelasPage() {
  await requireRole(UserRole.ACADEMIC)

  const schools = await prisma.professionalSchool.findMany({
    orderBy: { name: 'asc' },
    include: {
      faculty: { select: { name: true } },
      _count: { select: { curricula: true } },
    },
  })

  const countLabel = `${schools.length} ${
    schools.length === 1
      ? 'escuela profesional registrada'
      : 'escuelas profesionales registradas'
  }`

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="type-display-2">Escuelas</h1>
          <p className="type-caption text-muted-foreground">{countLabel}</p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href="/academico/escuelas/nuevo" />}
        >
          Nueva escuela
        </Button>
      </header>

      {schools.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
          <p className="type-body text-muted-foreground">
            Todavía no hay escuelas profesionales registradas.
          </p>
          <Button
            nativeButton={false}
            render={<Link href="/academico/escuelas/nuevo" />}
          >
            Nueva escuela
          </Button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
            <h2 className="type-label">Escuelas registradas</h2>
            <Badge variant="secondary" className="font-mono">
              {schools.length}
            </Badge>
          </header>
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Facultad</TableHead>
                <TableHead>Planes</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schools.map((school) => (
                <TableRow key={school.id.toString()}>
                  <TableCell className="font-medium">{school.code}</TableCell>
                  <TableCell>{school.name}</TableCell>
                  <TableCell>{school.faculty.name}</TableCell>
                  <TableCell>{school._count.curricula}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      aria-label={`Editar ${school.name}`}
                      render={
                        <Link
                          href={`/academico/escuelas/${school.id.toString()}`}
                        />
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
