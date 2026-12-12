import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AcademicTermStatus, UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
import { Badge } from '@/components/ui/badge'

import {
  TERM_STATUS_LABELS,
  formatTermDate,
  formatTermFee,
  toDateInputValue,
  toFeeInputValue,
} from '../term-format'
import { DeleteTermForm } from './delete-term-form'
import { TermEditForm } from './term-edit-form'

export const dynamic = 'force-dynamic'

export default async function CicloDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(UserRole.ACADEMIC)

  const { id } = await params
  const termId = Number(id)
  if (!Number.isInteger(termId) || termId <= 0) notFound()

  const term = await prisma.academicTerm.findUnique({ where: { id: BigInt(termId) } })
  if (term === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/academico/ciclos"
          className="type-caption text-muted-foreground hover:text-foreground"
        >
          ← Volver a ciclos
        </Link>
        <h1 className="type-display-3">{term.code}</h1>
        <p className="type-caption text-muted-foreground">
          {TERM_STATUS_LABELS[term.status]} · matrícula del{' '}
          {formatTermDate(term.enrollmentStart)} al{' '}
          {formatTermDate(term.enrollmentEnd)} · importe{' '}
          {formatTermFee(term.enrollmentFee)}
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Datos del ciclo</h2>
        </header>
        <dl className="grid gap-x-6 gap-y-2 px-4 py-4 sm:grid-cols-2">
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Inicio de matrícula</dt>
            <dd className="text-muted-foreground">
              {formatTermDate(term.enrollmentStart)}
            </dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Fin de matrícula</dt>
            <dd className="text-muted-foreground">
              {formatTermDate(term.enrollmentEnd)}
            </dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">Importe</dt>
            <dd className="text-muted-foreground">
              {formatTermFee(term.enrollmentFee)}
            </dd>
          </div>
          <div className="flex flex-wrap items-center gap-x-2">
            <dt className="font-bold">Estado</dt>
            <dd>
              <Badge
                variant={
                  term.status === AcademicTermStatus.OPEN ? 'success' : 'secondary'
                }
              >
                {TERM_STATUS_LABELS[term.status]}
              </Badge>
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Editar ciclo</h2>
        </header>
        <div className="px-4 py-4">
          <TermEditForm
            id={termId}
            code={term.code}
            enrollmentStart={toDateInputValue(term.enrollmentStart)}
            enrollmentEnd={toDateInputValue(term.enrollmentEnd)}
            enrollmentFee={toFeeInputValue(term.enrollmentFee)}
            status={term.status}
          />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-muted px-4 py-3">
          <h2 className="type-label">Eliminar ciclo</h2>
        </header>
        <div className="px-4 py-4">
          <DeleteTermForm id={termId} />
        </div>
      </section>
    </div>
  )
}
