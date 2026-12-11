import Link from 'next/link'
import { notFound } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

import { summarizeSchedule, toTimeInputValue } from '../section-format'
import { loadSectionOptions } from '../section-options'
import { DeleteSectionForm } from './delete-section-form'
import { SectionEditForm } from './section-edit-form'

export const dynamic = 'force-dynamic'

export default async function SeccionDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ACADEMIC)

  const { id } = await params
  const sectionId = Number(id)
  if (!Number.isInteger(sectionId) || sectionId <= 0) notFound()

  const section = await prisma.section.findUnique({
    where: { id: BigInt(sectionId) },
    include: { course: true, term: true, scheduleSlots: true },
  })
  if (section === null) notFound()

  const { courseOptions, termOptions } = await loadSectionOptions()

  const initialRows = section.scheduleSlots.map((slot) => ({
    weekday: slot.weekday.toString(),
    start: toTimeInputValue(slot.startTime),
    end: toTimeInputValue(slot.endTime),
  }))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/secciones"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a secciones
        </Link>
        <h1 className="type-display-3">Sección {section.code}</h1>
        <p className="type-caption text-muted-foreground">
          {section.course.code} — {section.course.name} · ciclo{' '}
          {section.term.code} · {section.totalSlots}{' '}
          {section.totalSlots === 1 ? 'vacante' : 'vacantes'}
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos de la sección</h2>
        </header>
        <dl className="grid gap-x-6 gap-y-2 px-4 py-4 sm:grid-cols-2">
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Curso</dt>
            <dd className="text-muted-foreground">
              {section.course.code} — {section.course.name}
            </dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Ciclo</dt>
            <dd className="text-muted-foreground">{section.term.code}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Docente</dt>
            <dd className="text-muted-foreground">{section.teacher}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Vacantes</dt>
            <dd className="text-muted-foreground">{section.totalSlots}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2 sm:col-span-2">
            <dt className="font-bold">Horarios</dt>
            <dd className="text-muted-foreground">
              {summarizeSchedule(section.scheduleSlots)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Editar sección</h2>
        </header>
        <div className="px-4 py-4">
          <SectionEditForm
            id={sectionId}
            courseOptions={courseOptions}
            termOptions={termOptions}
            courseId={section.courseId.toString()}
            termId={section.termId.toString()}
            code={section.code}
            teacher={section.teacher}
            totalSlots={section.totalSlots}
            initialRows={initialRows}
          />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Eliminar sección</h2>
        </header>
        <div className="px-4 py-4">
          <DeleteSectionForm id={sectionId} />
        </div>
      </section>
    </div>
  )
}
