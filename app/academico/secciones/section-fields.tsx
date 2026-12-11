'use client'

import {
  Field,
  FieldDescription,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'

import type { SectionOption } from './section-format'
import { type ScheduleRow, ScheduleFields } from './schedule-fields'

/**
 * Campos compartidos por los formularios de alta y edición de sección:
 * curso, ciclo, código, docente, vacantes y las filas de horario.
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
        <Field>
          <FieldLabel htmlFor="section-course">Curso</FieldLabel>
          <NativeSelect
            id="section-course"
            name="courseId"
            required
            defaultValue={defaultCourseId ?? ''}
            className="w-full"
          >
            <NativeSelectOption value="" disabled>
              Selecciona un curso
            </NativeSelectOption>
            {courseOptions.map((option) => (
              <NativeSelectOption key={option.id} value={option.id}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>

        <Field>
          <FieldLabel htmlFor="section-term">Ciclo</FieldLabel>
          <NativeSelect
            id="section-term"
            name="termId"
            required
            defaultValue={defaultTermId ?? ''}
            className="w-full"
          >
            <NativeSelectOption value="" disabled>
              Selecciona un ciclo
            </NativeSelectOption>
            {termOptions.map((option) => (
              <NativeSelectOption key={option.id} value={option.id}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="section-code">Código de sección</FieldLabel>
          <Input
            id="section-code"
            type="text"
            name="code"
            required
            maxLength={20}
            defaultValue={defaultCode}
            placeholder="A"
          />
          <FieldDescription>Máximo 20 caracteres.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="section-teacher">Docente</FieldLabel>
          <Input
            id="section-teacher"
            type="text"
            name="teacher"
            required
            maxLength={100}
            defaultValue={defaultTeacher}
            placeholder="Apellidos, Nombres"
          />
          <FieldDescription>Máximo 100 caracteres.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="section-slots">Vacantes</FieldLabel>
          <Input
            id="section-slots"
            type="number"
            name="totalSlots"
            required
            min={1}
            max={500}
            step={1}
            defaultValue={defaultTotalSlots}
            placeholder="30"
          />
          <FieldDescription>Entre 1 y 500 vacantes.</FieldDescription>
        </Field>
      </div>

      <ScheduleFields initialRows={initialRows} />
    </>
  )
}
