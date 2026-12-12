import Link from 'next/link'
import { notFound } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { FacultyDeleteForm } from './faculty-delete-form'
import { FacultyEditForm } from './faculty-edit-form'

export const dynamic = 'force-dynamic'

export default async function FacultadDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ACADEMIC)

  const { id } = await params
  const facultyId = Number(id)
  if (!Number.isInteger(facultyId) || facultyId <= 0) notFound()

  const faculty = await prisma.faculty.findUnique({
    where: { id: BigInt(facultyId) },
    include: { _count: { select: { schools: true } } },
  })
  if (faculty === null) notFound()

  const schoolCount = faculty._count.schools

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/facultades"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a facultades
        </Link>
        <h1 className="type-display-3">{faculty.name}</h1>
        <p className="type-caption text-muted-foreground">
          Código {faculty.code} · {schoolCount}{' '}
          {schoolCount === 1 ? 'escuela asociada' : 'escuelas asociadas'}
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos de la facultad</h2>
        </header>
        <dl className="grid gap-x-6 gap-y-2 px-4 py-4 sm:grid-cols-2">
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Código</dt>
            <dd className="text-muted-foreground">{faculty.code}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Escuelas asociadas</dt>
            <dd className="text-muted-foreground">{schoolCount}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Editar facultad</h2>
        </header>
        <div className="px-4 py-4">
          <FacultyEditForm
            id={facultyId}
            code={faculty.code}
            name={faculty.name}
          />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Eliminar facultad</h2>
        </header>
        <div className="px-4 py-4">
          <FacultyDeleteForm id={facultyId} />
        </div>
      </section>
    </div>
  )
}
