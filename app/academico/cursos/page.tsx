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

export default async function CursosPage() {
  await requireRole(UserRole.ACADEMIC)

  const courses = await prisma.course.findMany({
    include: {
      curriculum: true,
      _count: { select: { prerequisites: true } },
    },
    orderBy: [
      { curriculum: { name: 'asc' } },
      { cycleLevel: 'asc' },
      { code: 'asc' },
    ],
  })

  const countLabel = `${courses.length} ${
    courses.length === 1 ? 'curso registrado' : 'cursos registrados'
  }`

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="type-display-2">Cursos</h1>
          <p className="type-caption text-muted-foreground">{countLabel}</p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href="/academico/cursos/nuevo" />}
        >
          Nuevo curso
        </Button>
      </header>

      {courses.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
          <p className="type-body text-muted-foreground">
            Todavía no hay cursos registrados.
          </p>
          <Button
            nativeButton={false}
            render={<Link href="/academico/cursos/nuevo" />}
          >
            Nuevo curso
          </Button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
            <h2 className="type-label">Cursos registrados</h2>
            <Badge variant="secondary" className="font-mono">
              {courses.length}
            </Badge>
          </header>
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Créditos</TableHead>
                <TableHead>Ciclo</TableHead>
                <TableHead>Prerrequisitos</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {courses.map((course) => (
                <TableRow key={course.id.toString()}>
                  <TableCell className="font-medium">{course.code}</TableCell>
                  <TableCell>{course.name}</TableCell>
                  <TableCell>
                    {course.curriculum.code} — {course.curriculum.name}
                  </TableCell>
                  <TableCell>{course.credits}</TableCell>
                  <TableCell>{course.cycleLevel}</TableCell>
                  <TableCell>{course._count.prerequisites}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      aria-label={`Editar ${course.code}`}
                      render={
                        <Link href={`/academico/cursos/${course.id.toString()}`} />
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
