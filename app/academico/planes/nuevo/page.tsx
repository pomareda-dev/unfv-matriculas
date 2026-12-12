import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { loadSchoolOptions } from '../school-options'
import { NewPlanForm } from './new-plan-form'

export const dynamic = 'force-dynamic'

export default async function NuevoPlanPage() {
  await requireRole(UserRole.ACADEMIC)

  const schools = await loadSchoolOptions()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/planes"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a planes
        </Link>
        <h1 className="type-display-3">Nuevo plan de estudios</h1>
        <p className="type-caption text-muted-foreground">
          Registra un plan de estudios asociado a una escuela profesional. Los
          cursos se agregan luego desde el CRUD de cursos.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos del plan</h2>
        </header>
        <div className="px-4 py-4">
          <NewPlanForm schools={schools} />
        </div>
      </section>
    </div>
  )
}
