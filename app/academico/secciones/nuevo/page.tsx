import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { loadSectionOptions } from '../section-options'
import { NewSectionForm } from './new-section-form'

export const dynamic = 'force-dynamic'

export default async function NuevaSeccionPage() {
  await requireRole(UserRole.ACADEMIC)

  const { courseOptions, termOptions } = await loadSectionOptions()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/secciones"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a secciones
        </Link>
        <h1 className="type-display-3">Nueva sección</h1>
        <p className="type-caption text-muted-foreground">
          Registra una sección de un curso en un ciclo, con su docente, vacantes
          y horarios.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos de la sección</h2>
        </header>
        <div className="px-4 py-4">
          <NewSectionForm
            courseOptions={courseOptions}
            termOptions={termOptions}
          />
        </div>
      </section>
    </div>
  )
}
