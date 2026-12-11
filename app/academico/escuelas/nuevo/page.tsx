import Link from 'next/link'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

import { NewSchoolForm } from './new-school-form'

export const dynamic = 'force-dynamic'

export default async function NuevaEscuelaPage() {
  await requireRole(UserRole.ACADEMIC)

  const faculties = await prisma.faculty.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  })
  // Los ids BigInt se quedan en el servidor: el formulario recibe strings.
  const facultyOptions = faculties.map((faculty) => ({
    id: faculty.id.toString(),
    name: faculty.name,
  }))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/escuelas"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a escuelas
        </Link>
        <h1 className="type-display-3">Nueva escuela</h1>
        <p className="type-caption text-muted-foreground">
          Registra una escuela profesional dentro de una facultad existente.
        </p>
      </div>

      {facultyOptions.length === 0 && (
        <Alert>
          <AlertTitle>Primero crea una facultad</AlertTitle>
          <AlertDescription>
            No hay facultades registradas: crea primero una facultad para poder
            asociar la escuela.
          </AlertDescription>
        </Alert>
      )}

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos de la escuela</h2>
        </header>
        <div className="px-4 py-4">
          <NewSchoolForm faculties={facultyOptions} />
        </div>
      </section>
    </div>
  )
}
