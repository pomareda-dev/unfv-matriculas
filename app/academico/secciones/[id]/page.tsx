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
    <div className="flex flex-col gap-4">
      <Link href="/academico/secciones" className="text-sm text-gray-500 hover:text-gray-700">
        ← Volver
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold text-gray-900">
          {section.course.code} — {section.course.name} (sección {section.code})
        </h1>
        <dl className="mt-4 flex flex-col gap-1 text-sm">
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Curso:</dt>
            <dd className="text-gray-900">
              {section.course.code} — {section.course.name}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Ciclo:</dt>
            <dd className="text-gray-900">{section.term.code}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Docente:</dt>
            <dd className="text-gray-900">{section.teacher}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Vacantes:</dt>
            <dd className="text-gray-900">{section.totalSlots}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-gray-700">Horarios:</dt>
            <dd className="text-gray-900">{summarizeSchedule(section.scheduleSlots)}</dd>
          </div>
        </dl>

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

      <div className="rounded-xl border border-red-200 bg-white p-6">
        <h2 className="text-base font-bold text-gray-900">Eliminar sección</h2>
        <DeleteSectionForm id={sectionId} />
      </div>
    </div>
  )
}
