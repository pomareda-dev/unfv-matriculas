import Link from 'next/link'

import { StudentStatus, UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { studentStatusLabel } from '@/app/lib/registros'
import { requireRole } from '@/app/lib/require-role'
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

import { StudentStatusForm } from './student-status-form'

export const dynamic = 'force-dynamic'

export default async function EstudiantesPage() {
  await requireRole(UserRole.REGISTRAR)

  const students = await prisma.student.findMany({
    include: { school: true, user: true },
    orderBy: { studentCode: 'asc' },
  })

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="type-display-2">Estudiantes</h1>
          <p className="type-caption text-muted-foreground">
            Alta, edición y baja lógica de estudiantes (RF-02/RF-03). El código
            y el correo quedan fijos después del registro.
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href="/registros/estudiantes/nuevo" />}
        >
          Nuevo estudiante
        </Button>
      </header>

      {students.length === 0 ? (
        <Empty className="rounded-xl border border-dashed border-border bg-card">
          <EmptyHeader>
            <EmptyTitle>Todavía no hay estudiantes registrados</EmptyTitle>
            <EmptyDescription>
              Da de alta al primer estudiante con su escuela profesional y su
              usuario de acceso para poder matricularlo.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/registros/estudiantes/nuevo" />}
            >
              Nuevo estudiante
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <section
          aria-labelledby="lista-estudiantes"
          className="overflow-hidden rounded-xl border border-border bg-card"
        >
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
            <h2 id="lista-estudiantes" className="type-label">
              Estudiantes registrados
            </h2>
            <Badge variant="secondary">{students.length} en total</Badge>
          </header>
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Escuela</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => (
                <TableRow key={student.id.toString()}>
                  <TableCell className="font-mono font-medium">
                    {student.studentCode}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/registros/estudiantes/${student.id}`}
                      className="font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      {student.firstName} {student.lastName}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {student.school.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {student.user?.email ?? '—'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        student.status === StudentStatus.ENABLED
                          ? 'success'
                          : 'secondary'
                      }
                    >
                      {studentStatusLabel(student.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        nativeButton={false}
                        render={
                          <Link href={`/registros/estudiantes/${student.id}`} />
                        }
                      >
                        Ver y editar
                      </Button>
                      <StudentStatusForm
                        id={student.id.toString()}
                        status={student.status}
                      />
                    </div>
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
