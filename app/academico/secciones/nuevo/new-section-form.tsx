'use client'

import { useActionState } from 'react'

import { createSection, type SectionActionState } from '../actions'
import type { SectionOption } from '../section-format'
import { SectionFields } from '../section-fields'

export function NewSectionForm({
  courseOptions,
  termOptions,
}: {
  courseOptions: SectionOption[]
  termOptions: SectionOption[]
}) {
  const [state, formAction, pending] = useActionState<SectionActionState, FormData>(
    createSection,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <SectionFields
        courseOptions={courseOptions}
        termOptions={termOptions}
        initialRows={[]}
      />

      {state?.error !== undefined && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? 'Creando…' : 'Crear sección'}
      </button>
    </form>
  )
}
