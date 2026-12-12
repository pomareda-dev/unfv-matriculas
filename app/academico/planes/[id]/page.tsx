import Link from 'next/link'
import { notFound } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { loadSchoolOptions } from '../school-options'
import { PlanDeleteForm } from './plan-delete-form'
import { PlanEditForm } from './plan-edit-form'

export const dynamic = 'force-dynamic'

export default async function PlanDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ACADEMIC)

  const { id } = await params
  const curriculumId = Number(id)
  if (!Number.isInteger(curriculumId) || curriculumId <= 0) notFound()

  const curriculum = await prisma.curriculum.findUnique({
    where: { id: BigInt(curriculumId) },
    include: {
      school: { include: { faculty: true } },
      _count: { select: { courses: true } },
    },
  })
  if (curriculum === null) notFound()

  const schools = await loadSchoolOptions()
  const courseCount = curriculum._count.courses

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/planes"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a planes
        </Link>
        <h1 className="type-display-3">{curriculum.name}</h1>
        <p className="type-caption text-muted-foreground">
          Código {curriculum.code} · {curriculum.school.name} · {courseCount}{' '}
          {courseCount === 1 ? 'curso' : 'cursos'}
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos del plan</h2>
        </header>
        <dl className="grid gap-x-6 gap-y-2 px-4 py-4 sm:grid-cols-2">
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Código</dt>
            <dd className="text-muted-foreground">{curriculum.code}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Escuela</dt>
            <dd className="text-muted-foreground">
              {curriculum.school.name} — {curriculum.school.faculty.name}
            </dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Cursos</dt>
            <dd className="text-muted-foreground">{courseCount}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Editar plan</h2>
        </header>
        <div className="px-4 py-4">
          <PlanEditForm
            id={curriculumId.toString()}
            schoolId={curriculum.schoolId.toString()}
            code={curriculum.code}
            name={curriculum.name}
            schools={schools}
          />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Eliminar plan</h2>
        </header>
        <div className="flex flex-col gap-4 px-4 py-4">
          <p className="type-body text-muted-foreground">
            {courseCount > 0
              ? `Este plan tiene ${courseCount} curso(s) asociado(s): no se puede eliminar mientras existan.`
              : 'El plan no tiene cursos asociados y se puede eliminar.'}
          </p>
          <PlanDeleteForm id={curriculumId.toString()} />
        </div>
      </section>
    </div>
  )
}
