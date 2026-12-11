import { summarizeSchedule } from '@/app/academico/secciones/section-format'
import {
  groupOfferBySchool,
  type OfferSectionView,
} from '@/app/lib/oferta'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

/**
 * Render compartido de la oferta (RF-05): secciones agrupadas por escuela
 * con horarios y vacantes libres. Lo usan /estudiante/oferta y la landing
 * pública `/`, así ambas vistas muestran el mismo catálogo.
 *
 * `selectable` (F5): un checkbox nativo por sección (name="secciones")
 * para el flujo de matrícula; la landing pública lo omite. Las secciones
 * sin vacantes siguen visibles pero deshabilitadas (docs/DESIGN.md:
 * «las opciones no disponibles siguen visibles, pero no se pueden
 * seleccionar», con etiqueta textual además del color).
 */
export function TermOffer({
  sections,
  selectable = false,
}: {
  sections: OfferSectionView[]
  selectable?: boolean
}) {
  if (sections.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center type-body text-muted-foreground">
        Este ciclo todavía no tiene secciones publicadas para esta consulta.
      </p>
    )
  }

  const groups = groupOfferBySchool(sections)

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section
          key={group.schoolId}
          className="overflow-hidden rounded-xl border border-border bg-card"
        >
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
            <h3 className="type-label">{group.schoolName}</h3>
            <Badge variant="secondary" className="font-mono">
              {group.schoolCode}
            </Badge>
          </header>
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                {selectable && <TableHead>Elegir</TableHead>}
                <TableHead>Curso</TableHead>
                <TableHead>Sección</TableHead>
                <TableHead>Docente</TableHead>
                <TableHead>Créditos</TableHead>
                <TableHead>Horarios</TableHead>
                <TableHead>Vacantes libres</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {group.sections.map((section) => (
                <TableRow key={section.id}>
                  {selectable && (
                    <TableCell>
                      <input
                        type="checkbox"
                        name="secciones"
                        value={section.id}
                        disabled={section.freeSlots === 0}
                        title={
                          section.freeSlots === 0
                            ? 'Sin vacantes libres'
                            : undefined
                        }
                        className="size-5 accent-primary-pressed"
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <span className="font-medium">{section.courseCode}</span>{' '}
                    — {section.courseName}
                  </TableCell>
                  <TableCell className="font-medium">
                    {section.sectionCode}
                  </TableCell>
                  <TableCell>{section.teacher}</TableCell>
                  <TableCell>{section.credits}</TableCell>
                  <TableCell>{summarizeSchedule(section.scheduleSlots)}</TableCell>
                  <TableCell>
                    {section.freeSlots === 0 ? (
                      <Badge variant="secondary">Sin vacantes</Badge>
                    ) : (
                      <span className="font-medium">
                        {section.freeSlots}
                        <span className="font-normal text-muted-foreground">
                          {' '}
                          de {section.totalSlots}
                        </span>
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ))}
    </div>
  )
}
