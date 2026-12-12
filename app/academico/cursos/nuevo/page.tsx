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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/cursos"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a cursos
        </Link>
        <h1 className="type-display-3">Nuevo curso</h1>
        <p className="type-caption text-muted-foreground">
          Registra un curso dentro de un plan de estudios y marca los
          prerrequisitos que debe aprobar el estudiante antes de llevarlo.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos del curso</h2>
        </header>
        <div className="px-4 py-4">
          <CourseForm
            action={createCourse}
            plans={options.plans}
            courseGroups={options.courseGroups}
            submitLabel="Crear curso"
            pendingLabel="Creando…"
          />
        </div>
      </section>
    </div>
  )
}
