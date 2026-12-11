'use client'

import { useActionState } from 'react'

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
 * Shared create/edit form. The caller supplies the server action and its
 * `initial` values, so create and edit stay visually identical.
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
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      {initial !== undefined && <input type="hidden" name="id" value={initial.id} />}

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Plan de estudios
        <select
          name="curriculumId"
          required
          defaultValue={initial?.curriculumId ?? ''}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        >
          <option value="" disabled>
            Selecciona un plan de estudios
          </option>
          {plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Código
        <input
          type="text"
          name="code"
          required
          maxLength={20}
          defaultValue={initial?.code}
          placeholder="IS-101"
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Nombre
        <input
          type="text"
          name="name"
          required
          maxLength={100}
          defaultValue={initial?.name}
          placeholder="Introducción a la programación"
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <div className="flex flex-col gap-4 sm:flex-row">
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-gray-700">
          Créditos
          <input
            type="number"
            name="credits"
            required
            min={1}
            max={10}
            step={1}
            defaultValue={initial?.credits ?? 1}
            className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
          />
        </label>

        <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-gray-700">
          Ciclo del plan
          <input
            type="number"
            name="cycleLevel"
            required
            min={1}
            max={12}
            step={1}
            defaultValue={initial?.cycleLevel ?? 1}
            className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
          />
        </label>
      </div>

      <fieldset className="flex flex-col gap-2 text-sm font-medium text-gray-700">
        <legend>Prerrequisitos</legend>
        <p className="text-sm font-normal text-gray-500">
          Marca los cursos que deben aprobarse antes. Solo se aceptan cursos del
          mismo plan de estudios; la validación se hace al guardar.
        </p>
        <div className="flex max-h-72 flex-col gap-3 overflow-y-auto rounded-lg border border-gray-200 p-3">
          {courseGroups.length === 0 ? (
            <p className="text-sm font-normal text-gray-500">
              Todavía no hay otros cursos registrados.
            </p>
          ) : (
            courseGroups.map((group) => (
              <fieldset key={group.curriculumLabel} className="flex flex-col gap-1">
                <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {group.curriculumLabel}
                </legend>
                {group.options.map((option) => (
                  <label key={option.id} className="flex items-center gap-2 font-normal">
                    <input
                      type="checkbox"
                      name="prerequisiteIds"
                      value={option.id}
                      defaultChecked={initial?.prerequisiteIds.includes(option.id) ?? false}
                      className="accent-blue-600"
                    />
                    {option.label}
                  </label>
                ))}
              </fieldset>
            ))
          )}
        </div>
      </fieldset>

      {state?.error !== undefined && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  )
}
