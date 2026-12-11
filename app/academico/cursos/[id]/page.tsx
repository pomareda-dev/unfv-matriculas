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

  return (
    <div className="flex flex-col gap-4">
      <Link href="/academico/cursos" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a cursos
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">{course.code}</h1>
        <p className="mt-1 text-sm text-gray-500">{course.name}</p>

        <dl className="mt-4 flex flex-col gap-1 text-sm">
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Plan de estudios:</dt>
            <dd className="text-gray-900">
              {course.curriculum.code} — {course.curriculum.name} (
              {course.curriculum.school.name})
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Créditos:</dt>
            <dd className="text-gray-900">{course.credits}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Ciclo:</dt>
            <dd className="text-gray-900">{course.cycleLevel}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Prerrequisitos:</dt>
            <dd className="text-gray-900">{course.prerequisites.length}</dd>
          </div>
        </dl>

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

        <DeleteCourseForm id={courseId} code={course.code} />
      </div>
    </div>
  )
}
