import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { NewTermForm } from './new-term-form'

export default async function NuevoCicloPage() {
  await requireRole(UserRole.ACADEMIC)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/ciclos"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a ciclos
        </Link>
        <h1 className="type-display-3">Nuevo ciclo</h1>
        <p className="type-caption text-muted-foreground">
          Registra un ciclo académico con su ventana de matrícula, importe y
          estado.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos del ciclo</h2>
        </header>
        <div className="px-4 py-4">
          <NewTermForm />
        </div>
      </section>
    </div>
  )
}
