'use client'

import { useActionState } from 'react'

import { AcademicTermStatus } from '@/app/generated/prisma/enums'

import { updateTerm, type TermActionState } from '../actions'
import { TERM_STATUS_LABELS } from '../term-format'

const STATUS_OPTIONS = Object.values(AcademicTermStatus) as AcademicTermStatus[]

export function TermEditForm({
  id,
  code,
  enrollmentStart,
  enrollmentEnd,
  enrollmentFee,
  status,
}: {
  id: number
  code: string
  enrollmentStart: string
  enrollmentEnd: string
  enrollmentFee: string
  status: AcademicTermStatus
}) {
  const [state, formAction, pending] = useActionState<TermActionState, FormData>(
    updateTerm,
    null,
  )

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Código
        <input
          type="text"
          name="code"
          required
          maxLength={20}
          defaultValue={code}
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Inicio de matrícula
          <input
            type="date"
            name="enrollmentStart"
            required
            defaultValue={enrollmentStart}
            className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Fin de matrícula
          <input
            type="date"
            name="enrollmentEnd"
            required
            defaultValue={enrollmentEnd}
            className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Importe (S/)
        <input
          type="text"
          name="enrollmentFee"
          required
          inputMode="decimal"
          defaultValue={enrollmentFee}
          className="rounded-lg border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Estado
        <select
          name="status"
          defaultValue={status}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
        >
          {STATUS_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {TERM_STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </label>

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
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </form>
  )
}
