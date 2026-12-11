import { summarizeSchedule } from '@/app/academico/secciones/section-format'
import {
  groupOfferBySchool,
  type OfferSectionView,
} from '@/app/lib/oferta'

/**
 * Shared offer rendering (RF-05): sections grouped by school with
 * schedules and free slots. Used by /estudiante/oferta and the public
 * landing `/`, so both views show the exact same catalog.
 *
 * `selectable` (F5): renders one checkbox per section (name="secciones")
 * for the enrollment flow; the public landing omits it.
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
      <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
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
          className="overflow-hidden rounded-xl border border-gray-200 bg-white"
        >
          <header className="border-b border-gray-200 bg-gray-50 px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-900">
              {group.schoolName}
              <span className="ml-2 text-xs font-normal text-gray-400">
                ({group.schoolCode})
              </span>
            </h3>
          </header>
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                {selectable && <th className="px-4 py-2 font-semibold">Elegir</th>}
                <th className="px-4 py-2 font-semibold">Curso</th>
                <th className="px-4 py-2 font-semibold">Sección</th>
                <th className="px-4 py-2 font-semibold">Docente</th>
                <th className="px-4 py-2 font-semibold">Créditos</th>
                <th className="px-4 py-2 font-semibold">Horarios</th>
                <th className="px-4 py-2 font-semibold">Vacantes libres</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {group.sections.map((section) => (
                <tr key={section.id} className="hover:bg-gray-50">
                  {selectable && (
                    <td className="px-4 py-3">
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
                        className="size-4 accent-blue-600"
                      />
                    </td>
                  )}
                  <td className="px-4 py-3 text-gray-700">
                    <span className="font-medium text-gray-900">
                      {section.courseCode}
                    </span>{' '}
                    — {section.courseName}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {section.sectionCode}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{section.teacher}</td>
                  <td className="px-4 py-3 text-gray-700">{section.credits}</td>
                  <td className="px-4 py-3 text-gray-700">
                    {summarizeSchedule(section.scheduleSlots)}
                  </td>
                  <td className="px-4 py-3">
                    {section.freeSlots === 0 ? (
                      <span className="font-medium text-red-600">Sin vacantes</span>
                    ) : (
                      <span className="font-medium text-gray-900">
                        {section.freeSlots}
                        <span className="font-normal text-gray-400">
                          {' '}
                          de {section.totalSlots}
                        </span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  )
}
