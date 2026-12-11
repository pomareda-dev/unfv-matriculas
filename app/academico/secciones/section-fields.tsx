'use client'

import type { SectionOption } from './section-format'
import { type ScheduleRow, ScheduleFields } from './schedule-fields'

const FIELD_CLASS =
  'rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500'

/**
 * Shared section fields for the create and edit forms: course, term, code,
 * teacher, vacancies and the dynamic schedule rows.
 */
export function SectionFields({
  courseOptions,
  termOptions,
  defaultCourseId,
  defaultTermId,
  defaultCode,
  defaultTeacher,
  defaultTotalSlots,
  initialRows,
}: {
  courseOptions: SectionOption[]
  termOptions: SectionOption[]
  defaultCourseId?: string
  defaultTermId?: string
  defaultCode?: string
  defaultTeacher?: string
  defaultTotalSlots?: number
  initialRows: ScheduleRow[]
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Curso
          <select
            name="courseId"
            required
            defaultValue={defaultCourseId ?? ''}
            className={`${FIELD_CLASS} bg-white`}
          >
            <option value="" disabled>
              Selecciona un curso
            </option>
            {courseOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Ciclo
          <select
            name="termId"
            required
            defaultValue={defaultTermId ?? ''}
            className={`${FIELD_CLASS} bg-white`}
          >
            <option value="" disabled>
              Selecciona un ciclo
            </option>
            {termOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Código de sección
          <input
            type="text"
            name="code"
            required
            maxLength={20}
            defaultValue={defaultCode}
            placeholder="A"
            className={FIELD_CLASS}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Docente
          <input
            type="text"
            name="teacher"
            required
            maxLength={100}
            defaultValue={defaultTeacher}
            placeholder="Apellidos, Nombres"
            className={FIELD_CLASS}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Vacantes
          <input
            type="number"
            name="totalSlots"
            required
            min={1}
            max={500}
            step={1}
            defaultValue={defaultTotalSlots}
            placeholder="30"
            className={FIELD_CLASS}
          />
        </label>
      </div>

      <ScheduleFields initialRows={initialRows} />
    </>
  )
}
