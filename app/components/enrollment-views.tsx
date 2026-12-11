import { formatTermFee } from '@/app/academico/ciclos/term-format'
import { summarizeSchedule } from '@/app/academico/secciones/section-format'
import { EnrollmentStatus } from '@/app/generated/prisma/enums'
import {
  ENROLLMENT_STATUS_LABELS,
  ENROLLMENT_STATUS_STYLES,
} from '@/app/lib/matricula-queries'

/**
 * Vistas compartidas de la matrícula (F5): las usa el estudiante
 * (/estudiante/matricula) y REGISTRAR en la matrícula presencial
 * (/registros/matricula). Server components; tipos estructurales para no
 * acoplar los rows de Prisma.
 */

export type SlotView = { weekday: number; startTime: Date; endTime: Date }

export type EnrollmentItemView = {
  id: bigint
  section: {
    code: string
    teacher: string
    course: { code: string; name: string }
    scheduleSlots: SlotView[]
  }
}

export type EnrollmentView = {
  code: string
  status: EnrollmentStatus
  amount: { toString(): string }
  term: { code: string }
  items: EnrollmentItemView[]
}

/** Estado + código + importe de la matrícula e ítems con horarios. */
export function EnrollmentDetail({ enrollment }: { enrollment: EnrollmentView }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
            ENROLLMENT_STATUS_STYLES[enrollment.status]
          }`}
        >
          {ENROLLMENT_STATUS_LABELS[enrollment.status]}
        </span>
        <p className="text-sm text-gray-700">
          Matrícula <span className="font-semibold text-gray-900">{enrollment.code}</span> del
          ciclo <span className="font-semibold text-gray-900">{enrollment.term.code}</span> ·
          importe{' '}
          <span className="font-semibold text-gray-900">
            {formatTermFee(enrollment.amount)}
          </span>
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-2 font-semibold">Curso</th>
              <th className="px-4 py-2 font-semibold">Sección</th>
              <th className="px-4 py-2 font-semibold">Docente</th>
              <th className="px-4 py-2 font-semibold">Horarios</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {enrollment.items.map((item) => (
              <tr key={item.id.toString()}>
                <td className="px-4 py-3 text-gray-700">
                  <span className="font-medium text-gray-900">
                    {item.section.course.code}
                  </span>{' '}
                  — {item.section.course.name}
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">
                  {item.section.code}
                </td>
                <td className="px-4 py-3 text-gray-700">{item.section.teacher}</td>
                <td className="px-4 py-3 text-gray-700">
                  {summarizeSchedule(item.section.scheduleSlots)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {enrollment.status === EnrollmentStatus.PENDING_PAYMENT && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          La matrícula está pendiente de pago: la vacante de cada sección queda
          reservada a nombre del estudiante. El código de pago y la
          confirmación vía banco demo llegan con la fase de pagos.
        </p>
      )}
    </div>
  )
}

export type SelectedSectionView = {
  id: bigint
  code: string
  teacher: string
  course: {
    code: string
    name: string
    credits: number
    curriculum: { school: { name: string } }
  }
  scheduleSlots: SlotView[]
}

/** Resumen de la selección previo a confirmar (RF-06/RF-07). */
export function SelectedSectionsSummary({ sections }: { sections: SelectedSectionView[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <table className="w-full text-sm">
        <thead className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
          <tr>
            <th className="px-4 py-2 font-semibold">Curso</th>
            <th className="px-4 py-2 font-semibold">Sección</th>
            <th className="px-4 py-2 font-semibold">Docente</th>
            <th className="px-4 py-2 font-semibold">Créditos</th>
            <th className="px-4 py-2 font-semibold">Horarios</th>
            <th className="px-4 py-2 font-semibold">Escuela</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {sections.map((section) => (
            <tr key={section.id.toString()}>
              <td className="px-4 py-3 text-gray-700">
                <span className="font-medium text-gray-900">{section.course.code}</span>{' '}
                — {section.course.name}
              </td>
              <td className="px-4 py-3 font-medium text-gray-900">{section.code}</td>
              <td className="px-4 py-3 text-gray-700">{section.teacher}</td>
              <td className="px-4 py-3 text-gray-700">{section.course.credits}</td>
              <td className="px-4 py-3 text-gray-700">
                {summarizeSchedule(section.scheduleSlots)}
              </td>
              <td className="px-4 py-3 text-gray-700">
                {section.course.curriculum.school.name}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
