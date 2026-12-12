import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { NewFacultyForm } from './new-faculty-form'

export default async function NuevaFacultadPage() {
  await requireRole(UserRole.ACADEMIC)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/facultades"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a facultades
        </Link>
        <h1 className="type-display-3">Nueva facultad</h1>
        <p className="type-caption text-muted-foreground">
          Registra una facultad de la universidad. Las escuelas profesionales se
          crean luego desde la sección Escuelas.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos de la facultad</h2>
        </header>
        <div className="px-4 py-4">
          <NewFacultyForm />
        </div>
      </section>
    </div>
  )
}
