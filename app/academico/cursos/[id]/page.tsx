import Link from 'next/link'
import { notFound } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { updateCourse } from '../actions'
import { CourseForm } from '../course-form'
import { loadCourseFormOptions } from '../course-options'
import { DeleteCourseForm } from './delete-course-form'

export const dynamic = 'force-dynamic'

export default async function CursoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ACADEMIC)

  const { id } = await params
  const courseId = Number(id)
  if (!Number.isInteger(courseId) || courseId <= 0) notFound()

  const course = await prisma.course.findUnique({
    where: { id: BigInt(courseId) },
    include: {
      curriculum: { include: { school: true } },
      prerequisites: { select: { prerequisiteCourseId: true } },
    },
  })
  if (course === null) notFound()

  const options = await loadCourseFormOptions(courseId)
  const prerequisiteCount = course.prerequisites.length

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/cursos"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a cursos
        </Link>
        <h1 className="type-display-3">{course.code}</h1>
        <p className="type-caption text-muted-foreground">
          {course.name} · {course.credits}{' '}
          {course.credits === 1 ? 'crédito' : 'créditos'} · ciclo{' '}
          {course.cycleLevel}
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos del curso</h2>
        </header>
        <dl className="grid gap-x-6 gap-y-2 px-4 py-4 sm:grid-cols-2">
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Plan de estudios</dt>
            <dd className="text-muted-foreground">
              {course.curriculum.code} — {course.curriculum.name} (
              {course.curriculum.school.name})
            </dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Créditos</dt>
            <dd className="text-muted-foreground">{course.credits}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Ciclo</dt>
            <dd className="text-muted-foreground">{course.cycleLevel}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Prerrequisitos</dt>
            <dd className="text-muted-foreground">{prerequisiteCount}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Editar curso</h2>
        </header>
        <div className="px-4 py-4">
          <CourseForm
            action={updateCourse}
            plans={options.plans}
            courseGroups={options.courseGroups}
            initial={{
              id: courseId,
              curriculumId: Number(course.curriculumId),
              code: course.code,
              name: course.name,
              credits: course.credits,
              cycleLevel: course.cycleLevel,
              prerequisiteIds: course.prerequisites.map((edge) =>
                Number(edge.prerequisiteCourseId),
              ),
            }}
            submitLabel="Guardar cambios"
            pendingLabel="Guardando…"
          />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Eliminar curso</h2>
        </header>
        <div className="px-4 py-4">
          <DeleteCourseForm id={courseId} code={course.code} />
        </div>
      </section>
    </div>
  )
}
