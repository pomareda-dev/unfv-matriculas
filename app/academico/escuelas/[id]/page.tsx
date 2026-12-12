import Link from 'next/link'
import { notFound } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { DeleteSchoolForm } from './delete-school-form'
import { SchoolEditForm } from './school-edit-form'

export const dynamic = 'force-dynamic'

export default async function EscuelaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ACADEMIC)

  const { id } = await params
  const schoolId = Number(id)
  if (!Number.isInteger(schoolId) || schoolId <= 0) notFound()

  const school = await prisma.professionalSchool.findUnique({
    where: { id: BigInt(schoolId) },
    include: {
      faculty: { select: { name: true } },
      _count: { select: { curricula: true, students: true } },
    },
  })
  if (school === null) notFound()

  const faculties = await prisma.faculty.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  })
  // Los ids BigInt se quedan en el servidor: el formulario recibe strings.
  const facultyOptions = faculties.map((faculty) => ({
    id: faculty.id.toString(),
    name: faculty.name,
  }))

  const curriculumCount = school._count.curricula
  const studentCount = school._count.students

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/escuelas"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a escuelas
        </Link>
        <h1 className="type-display-3">{school.name}</h1>
        <p className="type-caption text-muted-foreground">
          Código {school.code} · {school.faculty.name} · {curriculumCount}{' '}
          {curriculumCount === 1 ? 'plan' : 'planes'} · {studentCount}{' '}
          {studentCount === 1 ? 'estudiante' : 'estudiantes'}
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos de la escuela</h2>
        </header>
        <dl className="grid gap-x-6 gap-y-2 px-4 py-4 sm:grid-cols-2">
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Código</dt>
            <dd className="text-muted-foreground">{school.code}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Facultad</dt>
            <dd className="text-muted-foreground">{school.faculty.name}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Planes</dt>
            <dd className="text-muted-foreground">{curriculumCount}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Estudiantes</dt>
            <dd className="text-muted-foreground">{studentCount}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Editar escuela</h2>
        </header>
        <div className="px-4 py-4">
          <SchoolEditForm
            id={school.id.toString()}
            code={school.code}
            name={school.name}
            facultyId={school.facultyId.toString()}
            faculties={facultyOptions}
          />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Eliminar escuela</h2>
        </header>
        <div className="flex flex-col gap-4 px-4 py-4">
          <p className="type-body text-muted-foreground">
            Solo se puede eliminar una escuela sin planes ni estudiantes
            asociados.
          </p>
          <DeleteSchoolForm id={school.id.toString()} />
        </div>
      </section>
    </div>
  )
}
