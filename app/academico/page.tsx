import Link from 'next/link'

// F2 dashboard: entry points to the ACADEMIC offer CRUDs (RF-04).
const OFFER_SECTIONS: { href: string; title: string; description: string }[] = [
  {
    href: '/academico/facultades',
    title: 'Facultades',
    description: 'Facultades de la universidad y sus escuelas.',
  },
  {
    href: '/academico/escuelas',
    title: 'Escuelas profesionales',
    description: 'Escuelas por facultad, base de planes y estudiantes.',
  },
  {
    href: '/academico/planes',
    title: 'Planes de estudios',
    description: 'Planes por escuela que agrupan los cursos.',
  },
  {
    href: '/academico/cursos',
    title: 'Cursos',
    description: 'Cursos por plan, con créditos, ciclo y prerrequisitos.',
  },
  {
    href: '/academico/ciclos',
    title: 'Ciclos académicos',
    description: 'Fechas de matrícula, importe y estado de cada ciclo.',
  },
  {
    href: '/academico/secciones',
    title: 'Secciones',
    description: 'Secciones por curso y ciclo, con docente, vacantes y horarios.',
  },
]

export default function AcademicoPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Oferta académica</h1>
      <p className="text-sm text-gray-600">
        Armá toda la oferta de un ciclo: facultades, escuelas, planes, cursos con
        prerrequisitos, ciclos con fechas e importe, y secciones con horarios.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {OFFER_SECTIONS.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="group flex flex-col gap-1 rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-blue-500"
          >
            <span className="font-semibold text-gray-900 group-hover:text-blue-600">
              {section.title}
            </span>
            <span className="text-sm text-gray-600">{section.description}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
