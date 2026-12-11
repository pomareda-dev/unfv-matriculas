import Link from 'next/link'

import { UpcomingCard } from '@/app/components/area-shell'

// F3/F5 dashboard: entry points for the REGISTRAR student CRUD
// (RF-02/RF-03) and the presencial enrollment (RF-07).
const REGISTRY_SECTIONS: { href: string; title: string; description: string }[] = [
  {
    href: '/registros/estudiantes',
    title: 'Estudiantes',
    description:
      'Alta, modificación y baja lógica de estudiantes con su escuela y usuario de acceso.',
  },
  {
    href: '/registros/matricula',
    title: 'Matrícula presencial',
    description:
      'Matriculá a nombre de un estudiante buscado por código, con las mismas validaciones del flujo del estudiante.',
  },
]

export default function RegistrosPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Registraduría</h1>
      <p className="text-sm text-gray-600">
        Registrá a los estudiantes con su escuela profesional y administrá su
        habilitación. La matrícula se arma a partir de ellos.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {REGISTRY_SECTIONS.map((section) => (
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

      <UpcomingCard
        phase="En construcción — próximas fases"
        features={['Confirmación de pagos y banco demo (F6)']}
      />
    </div>
  )
}
