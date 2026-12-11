'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'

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
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />

      <FieldGroup>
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
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" disabled={pending} className="self-start">
          {pending ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </FieldGroup>
    </form>
  )
}
