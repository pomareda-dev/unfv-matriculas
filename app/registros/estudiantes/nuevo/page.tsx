import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr'

import { loadSchoolOptions } from '../school-options'
import { NewStudentForm } from './new-student-form'

export const dynamic = 'force-dynamic'

export default async function NuevoEstudiantePage() {
  await requireRole(UserRole.REGISTRAR)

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

      <div className="flex flex-col gap-2">
        <h1 className="type-display-2">Nuevo estudiante</h1>
        <p className="type-caption text-muted-foreground">
          Registra al estudiante con su escuela profesional y crea su usuario de
          acceso (Supabase Auth). El plan de estudios se elige al matricularlo.
        </p>
      </div>

      <section
        aria-labelledby="formulario-estudiante"
        className="max-w-2xl rounded-xl border border-border bg-card p-6"
      >
        <h2 id="formulario-estudiante" className="sr-only">
          Datos del estudiante
        </h2>
        <NewStudentForm schools={schools} />
      </section>
    </div>
  )
}
