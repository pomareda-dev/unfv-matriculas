'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'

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
    <form action={formAction}>
      <FieldGroup>
        <SectionFields
          courseOptions={courseOptions}
          termOptions={termOptions}
          initialRows={[]}
        />

        {state?.error !== undefined && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" disabled={pending} className="self-start">
          {pending ? 'Creando…' : 'Crear sección'}
        </Button>
      </FieldGroup>
    </form>
  )
}
