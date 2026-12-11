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

export default async function FacultadesPage() {
  await requireRole(UserRole.ACADEMIC)

  const faculties = await prisma.faculty.findMany({
    orderBy: { code: 'asc' },
    include: { _count: { select: { schools: true } } },
  })

  const countLabel = `${faculties.length} ${
    faculties.length === 1 ? 'facultad registrada' : 'facultades registradas'
  }`

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="type-display-2">Facultades</h1>
          <p className="type-caption text-muted-foreground">{countLabel}</p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href="/academico/facultades/nuevo" />}
        >
          Nueva facultad
        </Button>
      </header>

      {faculties.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
          <p className="type-body text-muted-foreground">
            Todavía no hay facultades registradas.
          </p>
          <Button
            nativeButton={false}
            render={<Link href="/academico/facultades/nuevo" />}
          >
            Nueva facultad
          </Button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
            <h2 className="type-label">Facultades registradas</h2>
            <Badge variant="secondary" className="font-mono">
              {faculties.length}
            </Badge>
          </header>
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Escuelas</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {faculties.map((faculty) => (
                <TableRow key={faculty.id.toString()}>
                  <TableCell className="font-medium">{faculty.code}</TableCell>
                  <TableCell>{faculty.name}</TableCell>
                  <TableCell>{faculty._count.schools}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      aria-label={`Editar ${faculty.name}`}
                      render={
                        <Link href={`/academico/facultades/${faculty.id}`} />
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
