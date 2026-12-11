import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ArrowLeft } from '@phosphor-icons/react/dist/ssr'

import { StudentStatus, UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { studentStatusLabel } from '@/app/lib/registros'
import { requireRole } from '@/app/lib/require-role'
import { Badge } from '@/components/ui/badge'

import { loadSchoolOptions } from '../school-options'
import { StudentStatusForm } from '../student-status-form'
import { StudentEditForm } from './student-edit-form'

export const dynamic = 'force-dynamic'

export default async function EstudianteDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.REGISTRAR)

  const { id } = await params
  const studentId = Number(id)
  if (!Number.isInteger(studentId) || studentId <= 0) notFound()

  const student = await prisma.student.findUnique({
    where: { id: BigInt(studentId) },
    include: { school: { include: { faculty: true } }, user: true },
  })
  if (student === null) notFound()

  const schools = await loadSchoolOptions()

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/registros/estudiantes"
        className="inline-flex w-fit items-center gap-2 type-caption text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Volver a estudiantes
      </Link>

      <div className="max-w-2xl rounded-xl border border-border bg-card p-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="type-display-2">
            {student.firstName} {student.lastName}
          </h1>
          <Badge
            variant={
              student.status === StudentStatus.ENABLED ? 'success' : 'secondary'
            }
          >
            {studentStatusLabel(student.status)}
          </Badge>
        </header>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <dt className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
              Código
            </dt>
            <dd className="font-mono type-body text-foreground">
              {student.studentCode}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
              Usuario
            </dt>
            <dd className="type-body text-foreground">
              {student.user?.email ?? '—'}
            </dd>
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <dt className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
              Escuela
            </dt>
            <dd className="type-body text-foreground">
              {student.school.name} — {student.school.faculty.name}
            </dd>
          </div>
        </dl>

        <p className="mt-4 type-caption text-muted-foreground">
          El código y el correo no se pueden modificar después del registro. El
          plan de estudios se elige al matricular al estudiante.
        </p>

        <StudentEditForm
          id={student.id.toString()}
          firstName={student.firstName}
          lastName={student.lastName}
          schoolId={student.schoolId.toString()}
          schools={schools}
        />
      </div>

      <section
        aria-labelledby="estado-estudiante"
        className="max-w-2xl rounded-xl border border-border bg-card p-6"
      >
        <h2 id="estado-estudiante" className="type-display-1">
          Estado del estudiante
        </h2>
        <p className="mt-2 mb-4 type-caption text-muted-foreground">
          {student.status === StudentStatus.ENABLED
            ? 'El estudiante está habilitado. Inhabilitarlo es la baja del sistema: no se borra ningún registro.'
            : 'El estudiante está inhabilitado (baja). Puedes habilitarlo nuevamente.'}
        </p>
        <StudentStatusForm id={student.id.toString()} status={student.status} />
      </section>
    </div>
  )
}
