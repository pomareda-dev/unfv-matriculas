import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { createCourse } from '../actions'
import { CourseForm } from '../course-form'
import { loadCourseFormOptions } from '../course-options'

export const dynamic = 'force-dynamic'

export default async function NuevoCursoPage() {
  await requireRole(UserRole.ACADEMIC)

  const options = await loadCourseFormOptions(null)

  return (
    <div className="flex flex-col gap-4">
      <Link href="/academico/cursos" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver a cursos
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">Nuevo curso</h1>
        <p className="mt-1 text-sm text-gray-500">
          Registra un curso dentro de un plan de estudios y marca los
          prerrequisitos que debe aprobar el estudiante antes de llevarlo.
        </p>
        <CourseForm
          action={createCourse}
          plans={options.plans}
          courseGroups={options.courseGroups}
          submitLabel="Crear curso"
          pendingLabel="Creando…"
        />
      </div>
    </div>
  )
}
