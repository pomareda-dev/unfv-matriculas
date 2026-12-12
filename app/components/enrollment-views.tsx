import { formatTermFee } from '@/app/academico/ciclos/term-format'
import { summarizeSchedule } from '@/app/academico/secciones/section-format'
import Link from 'next/link'

import { EnrollmentStatus } from '@/app/generated/prisma/enums'
import {
  ENROLLMENT_STATUS_LABELS,
  ENROLLMENT_STATUS_STYLES,
} from '@/app/lib/matricula-queries'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

/**
 * Vistas compartidas de la matrícula (F5): las usa el estudiante
 * (/estudiante/matricula) y REGISTRAR en la matrícula presencial
 * (/registros/matricula). Server components; tipos estructurales para no
 * acoplar los rows de Prisma.
 *
 * Presentación: design system de Sainsbury (docs/DESIGN.md) — estado como
 * `Badge` con superficie semántica y etiqueta textual, tabla shadcn y el
 * panel de pago pendiente sobre la superficie de acento.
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

/** Código e importe del pago activo de una matrícula pendiente (F6). */
export type ActivePaymentView = {
  code: string
  amount: { toString(): string }
}

/** Estado + código + importe de la matrícula e ítems con horarios. */
export function EnrollmentDetail({
  enrollment,
  payment,
}: {
  enrollment: EnrollmentView
  payment?: ActivePaymentView
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <Badge
          variant="outline"
          className={ENROLLMENT_STATUS_STYLES[enrollment.status]}
        >
          {ENROLLMENT_STATUS_LABELS[enrollment.status]}
        </Badge>
        <p className="type-caption text-foreground">
          Matrícula{' '}
          <span className="font-semibold">{enrollment.code}</span> del ciclo{' '}
          <span className="font-semibold">{enrollment.term.code}</span> ·
          importe{' '}
          <span className="font-semibold">{formatTermFee(enrollment.amount)}</span>
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table className="text-sm">
          <TableHeader>
            <TableRow>
              <TableHead>Curso</TableHead>
              <TableHead>Sección</TableHead>
              <TableHead>Docente</TableHead>
              <TableHead>Horarios</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {enrollment.items.map((item) => (
              <TableRow key={item.id.toString()}>
                <TableCell>
                  <span className="font-medium">
                    {item.section.course.code}
                  </span>{' '}
                  — {item.section.course.name}
                </TableCell>
                <TableCell className="font-medium">{item.section.code}</TableCell>
                <TableCell>{item.section.teacher}</TableCell>
                <TableCell>
                  {summarizeSchedule(item.section.scheduleSlots)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {enrollment.status === EnrollmentStatus.PENDING_PAYMENT && payment !== undefined && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-accent px-4 py-3 type-caption text-foreground">
          <p>
            La matrícula está pendiente de pago: la vacante de cada sección queda
            reservada a nombre del estudiante.
          </p>
          <p>
            Código de pago{' '}
            <span className="font-mono font-semibold">{payment.code}</span> ·
            importe a pagar{' '}
            <span className="font-semibold">{formatTermFee(payment.amount)}</span>
          </p>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            className="self-start"
            render={
              <Link
                href={`/banco-demo?codigo=${encodeURIComponent(payment.code)}`}
              />
            }
          >
            Pagar en el banco demo →
          </Button>
        </div>
      )}

      {enrollment.status === EnrollmentStatus.PENDING_PAYMENT && payment === undefined && (
        <p className="rounded-xl border border-border bg-accent px-4 py-3 type-caption text-foreground">
          La matrícula está pendiente de pago: la vacante de cada sección queda
          reservada a nombre del estudiante.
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
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table className="text-sm">
        <TableHeader>
          <TableRow>
            <TableHead>Curso</TableHead>
            <TableHead>Sección</TableHead>
            <TableHead>Docente</TableHead>
            <TableHead>Créditos</TableHead>
            <TableHead>Horarios</TableHead>
            <TableHead>Escuela</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sections.map((section) => (
            <TableRow key={section.id.toString()}>
              <TableCell>
                <span className="font-medium">{section.course.code}</span> —{' '}
                {section.course.name}
              </TableCell>
              <TableCell className="font-medium">{section.code}</TableCell>
              <TableCell>{section.teacher}</TableCell>
              <TableCell>{section.course.credits}</TableCell>
              <TableCell>{summarizeSchedule(section.scheduleSlots)}</TableCell>
              <TableCell>{section.course.curriculum.school.name}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
