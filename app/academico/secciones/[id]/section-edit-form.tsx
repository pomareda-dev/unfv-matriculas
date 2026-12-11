'use client'

import { useActionState } from 'react'

import { updateSection, type SectionActionState } from '../actions'
import type { SectionOption } from '../section-format'
import { SectionFields } from '../section-fields'
import type { ScheduleRow } from '../schedule-fields'

export function SectionEditForm({
  id,
  courseOptions,
  termOptions,
  courseId,
  termId,
  code,
  teacher,
  totalSlots,
  initialRows,
}: {
  id: number
  courseOptions: SectionOption[]
  termOptions: SectionOption[]
  courseId: string
  termId: string
  code: string
  teacher: string
  totalSlots: number
  initialRows: ScheduleRow[]
}) {
  const [state, formAction, pending] = useActionState<SectionActionState, FormData>(
    updateSection,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />

      <SectionFields
        courseOptions={courseOptions}
        termOptions={termOptions}
        defaultCourseId={courseId}
        defaultTermId={termId}
        defaultCode={code}
        defaultTeacher={teacher}
        defaultTotalSlots={totalSlots}
        initialRows={initialRows}
      />

      {state?.error !== undefined && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state === null && pending && (
        <p className="text-sm text-gray-500">Guardando…</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </form>
  )
}
