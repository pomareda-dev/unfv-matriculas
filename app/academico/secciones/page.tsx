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

import { summarizeSchedule } from './section-format'

export const dynamic = 'force-dynamic'

export default async function SeccionesPage() {
  await requireRole(UserRole.ACADEMIC)

  const sections = await prisma.section.findMany({
    include: { course: true, term: true, scheduleSlots: true },
    orderBy: [
      { term: { code: 'asc' } },
      { course: { code: 'asc' } },
      { code: 'asc' },
    ],
  })

  const countLabel = `${sections.length} ${
    sections.length === 1 ? 'sección registrada' : 'secciones registradas'
  }`

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="type-display-2">Secciones</h1>
          <p className="type-caption text-muted-foreground">
            {countLabel} con docente, vacantes y horarios
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href="/academico/secciones/nuevo" />}
        >
          Nueva sección
        </Button>
      </header>

      {sections.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
          <p className="type-body text-muted-foreground">
            Todavía no hay secciones registradas.
          </p>
          <Button
            nativeButton={false}
            render={<Link href="/academico/secciones/nuevo" />}
          >
            Nueva sección
          </Button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
            <h2 className="type-label">Secciones registradas</h2>
            <Badge variant="secondary" className="font-mono">
              {sections.length}
            </Badge>
          </header>
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Sección</TableHead>
                <TableHead>Curso</TableHead>
                <TableHead>Ciclo</TableHead>
                <TableHead>Docente</TableHead>
                <TableHead>Vacantes</TableHead>
                <TableHead>Horarios</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sections.map((section) => (
                <TableRow key={section.id.toString()}>
                  <TableCell className="font-medium">{section.code}</TableCell>
                  <TableCell>
                    {section.course.code} — {section.course.name}
                  </TableCell>
                  <TableCell>{section.term.code}</TableCell>
                  <TableCell>{section.teacher}</TableCell>
                  <TableCell>{section.totalSlots}</TableCell>
                  <TableCell>
                    {summarizeSchedule(section.scheduleSlots)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      aria-label={`Editar sección ${section.code}`}
                      render={
                        <Link
                          href={`/academico/secciones/${section.id.toString()}`}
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
