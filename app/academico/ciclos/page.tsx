import Link from 'next/link'

import { AcademicTermStatus, UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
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

import { TERM_STATUS_LABELS, formatTermDate, formatTermFee } from './term-format'

export const dynamic = 'force-dynamic'

/**
 * Estado del ciclo con superficies semánticas del design system: verde de
 * éxito para el ciclo abierto y superficie neutra para el resto. El color
 * nunca sustituye a la etiqueta textual del estado.
 */
const STATUS_PILLS: Record<AcademicTermStatus, string> = {
  [AcademicTermStatus.OPEN]: 'bg-success-surface text-success',
  [AcademicTermStatus.PLANNED]: 'bg-muted text-foreground',
  [AcademicTermStatus.CLOSED]: 'bg-muted text-foreground',
}

export default async function CiclosPage() {
  await requireRole(UserRole.ACADEMIC)

  const terms = await prisma.academicTerm.findMany({ orderBy: { code: 'asc' } })

  const openTerm = terms.find((term) => term.status === AcademicTermStatus.OPEN)
  const countLabel = `${terms.length} ${
    terms.length === 1 ? 'ciclo registrado' : 'ciclos registrados'
  }`

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="type-display-2">Ciclos académicos</h1>
          <p className="type-caption text-muted-foreground">
            {countLabel}
            {openTerm !== undefined
              ? ` · ciclo abierto: ${openTerm.code}, matrícula del ${formatTermDate(openTerm.enrollmentStart)} al ${formatTermDate(openTerm.enrollmentEnd)}`
              : ' · ningún ciclo abierto'}
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href="/academico/ciclos/nuevo" />}
        >
          Nuevo ciclo
        </Button>
      </header>

      {terms.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
          <p className="type-body text-muted-foreground">
            Todavía no hay ciclos académicos registrados.
          </p>
          <Button
            nativeButton={false}
            render={<Link href="/academico/ciclos/nuevo" />}
          >
            Nuevo ciclo
          </Button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
            <h2 className="type-label">Ciclos registrados</h2>
            <Badge variant="secondary" className="font-mono">
              {terms.length}
            </Badge>
          </header>
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Inicio matrícula</TableHead>
                <TableHead>Fin matrícula</TableHead>
                <TableHead>Importe</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {terms.map((term) => (
                <TableRow key={term.id.toString()}>
                  <TableCell className="font-medium">{term.code}</TableCell>
                  <TableCell>{formatTermDate(term.enrollmentStart)}</TableCell>
                  <TableCell>{formatTermDate(term.enrollmentEnd)}</TableCell>
                  <TableCell>{formatTermFee(term.enrollmentFee)}</TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={STATUS_PILLS[term.status]}
                    >
                      {TERM_STATUS_LABELS[term.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      aria-label={`Editar ciclo ${term.code}`}
                      render={
                        <Link href={`/academico/ciclos/${term.id.toString()}`} />
                      }
                    >
                      Editar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </div>
  )
}
