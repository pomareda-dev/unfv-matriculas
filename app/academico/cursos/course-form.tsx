'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'

import type { CourseActionState } from './actions'
import type { CourseSelectGroup, CourseSelectPlan } from './course-form-types'

export type CourseFormValues = {
  id: number
  curriculumId: number
  code: string
  name: string
  credits: number
  cycleLevel: number
  prerequisiteIds: number[]
}

/**
 * Formulario compartido de alta y edición: quien lo usa entrega la acción
 * de servidor y sus valores iniciales, así ambas vistas quedan iguales.
 */
export function CourseForm({
  action,
  plans,
  courseGroups,
  initial,
  submitLabel,
  pendingLabel,
}: {
  action: (prevState: CourseActionState, formData: FormData) => Promise<CourseActionState>
  plans: CourseSelectPlan[]
  courseGroups: CourseSelectGroup[]
  initial?: CourseFormValues
  submitLabel: string
  pendingLabel: string
}) {
  const [state, formAction, pending] = useActionState<CourseActionState, FormData>(
    action,
    null,
  )

  return (
    <form action={formAction}>
      {initial !== undefined && <input type="hidden" name="id" value={initial.id} />}

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="course-plan">Plan de estudios</FieldLabel>
          <NativeSelect
            id="course-plan"
            name="curriculumId"
            required
            defaultValue={initial?.curriculumId ?? ''}
            className="w-full"
          >
            <NativeSelectOption value="" disabled>
              Selecciona un plan de estudios
            </NativeSelectOption>
            {plans.map((plan) => (
              <NativeSelectOption key={plan.id} value={plan.id}>
                {plan.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>

        <Field>
          <FieldLabel htmlFor="course-code">Código</FieldLabel>
          <Input
            id="course-code"
            type="text"
            name="code"
            required
            maxLength={20}
            defaultValue={initial?.code}
            placeholder="IS-101"
          />
          <FieldDescription>Máximo 20 caracteres.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="course-name">Nombre</FieldLabel>
          <Input
            id="course-name"
            type="text"
            name="name"
            required
            maxLength={100}
            defaultValue={initial?.name}
            placeholder="Introducción a la programación"
          />
          <FieldDescription>Máximo 100 caracteres.</FieldDescription>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="course-credits">Créditos</FieldLabel>
            <Input
              id="course-credits"
              type="number"
              name="credits"
              required
              min={1}
              max={10}
              step={1}
              defaultValue={initial?.credits ?? 1}
            />
            <FieldDescription>Entre 1 y 10 créditos.</FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="course-cycle">Ciclo del plan</FieldLabel>
            <Input
              id="course-cycle"
              type="number"
              name="cycleLevel"
              required
              min={1}
              max={12}
              step={1}
              defaultValue={initial?.cycleLevel ?? 1}
            />
            <FieldDescription>Entre el ciclo 1 y el 12.</FieldDescription>
          </Field>
        </div>

        <FieldSet>
          <FieldLegend variant="label">Prerrequisitos</FieldLegend>
          <FieldDescription>
            Marca los cursos que deben aprobarse antes. Solo se aceptan cursos
            del mismo plan de estudios; la validación se hace al guardar.
          </FieldDescription>

          <div className="flex max-h-72 flex-col gap-4 overflow-y-auto rounded-sm border border-border p-3">
            {courseGroups.length === 0 ? (
              <p className="type-caption text-muted-foreground">
                Todavía no hay otros cursos registrados.
              </p>
            ) : (
              courseGroups.map((group) => (
                <fieldset key={group.curriculumLabel} className="flex flex-col gap-2">
                  <legend className="type-caption font-bold">
                    {group.curriculumLabel}
                  </legend>
                  {group.options.map((option) => (
                    <label key={option.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name="prerequisiteIds"
                        value={option.id}
                        defaultChecked={initial?.prerequisiteIds.includes(option.id) ?? false}
                        className="size-5 accent-primary-pressed"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </fieldset>
              ))
            )}
          </div>
        </FieldSet>

        {state?.error !== undefined && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" disabled={pending}>
          {pending ? pendingLabel : submitLabel}
        </Button>
      </FieldGroup>
    </form>
  )
}
