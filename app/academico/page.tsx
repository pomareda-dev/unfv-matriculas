import Link from 'next/link'

import { prisma } from '@/app/lib/db'
import { Badge } from '@/components/ui/badge'

/** «1 facultad» / «4 facultades»: evita el plural fijo en los subtítulos. */
function plural(total: number, singular: string, pluralForm: string): string {
  return `${total} ${total === 1 ? singular : pluralForm}`
}

/**
 * Dashboard del área académica (F2): puntos de entrada a los CRUD de la
 * oferta (RF-04). Cada tarjeta muestra el total real del catálogo.
 */
export default async function AcademicoPage() {
  const [faculties, schools, curricula, courses, terms, sections] =
    await Promise.all([
      prisma.faculty.count(),
      prisma.professionalSchool.count(),
      prisma.curriculum.count(),
      prisma.course.count(),
      prisma.academicTerm.count(),
      prisma.section.count(),
    ])

  const OFFER_SECTIONS = [
    {
      href: '/academico/facultades',
      title: 'Facultades',
      description: 'Facultades de la universidad y sus escuelas.',
      total: plural(faculties, 'facultad', 'facultades'),
    },
    {
      href: '/academico/escuelas',
      title: 'Escuelas profesionales',
      description: 'Escuelas por facultad, base de planes y estudiantes.',
      total: plural(schools, 'escuela', 'escuelas'),
    },
    {
      href: '/academico/planes',
      title: 'Planes de estudios',
      description: 'Planes por escuela que agrupan los cursos.',
      total: plural(curricula, 'plan', 'planes'),
    },
    {
      href: '/academico/cursos',
      title: 'Cursos',
      description: 'Cursos por plan, con créditos, ciclo y prerrequisitos.',
      total: plural(courses, 'curso', 'cursos'),
    },
    {
      href: '/academico/ciclos',
      title: 'Ciclos académicos',
      description: 'Fechas de matrícula, importe y estado de cada ciclo.',
      total: plural(terms, 'ciclo', 'ciclos'),
    },
    {
      href: '/academico/secciones',
      title: 'Secciones',
      description:
        'Secciones por curso y ciclo, con docente, vacantes y horarios.',
      total: plural(sections, 'sección', 'secciones'),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="type-display-3">Oferta académica</h1>
        <p className="type-caption text-muted-foreground">
          {plural(faculties, 'facultad', 'facultades')} ·{' '}
          {plural(schools, 'escuela', 'escuelas')} ·{' '}
          {plural(curricula, 'plan', 'planes')} ·{' '}
          {plural(courses, 'curso', 'cursos')} ·{' '}
          {plural(terms, 'ciclo', 'ciclos')} ·{' '}
          {plural(sections, 'sección', 'secciones')}
        </p>
      </header>

      <p className="type-body">
        Arma toda la oferta de un ciclo: facultades, escuelas, planes, cursos
        con prerrequisitos, ciclos con fechas e importe, y secciones con
        horarios.
      </p>

      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {OFFER_SECTIONS.map((section) => (
          <li key={section.href}>
            <Link
              href={section.href}
              className="flex h-full flex-col gap-2 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
            >
              <span className="type-label">{section.title}</span>
              <span className="type-caption text-muted-foreground">
                {section.description}
              </span>
              <Badge variant="secondary" className="mt-auto self-start">
                {section.total}
              </Badge>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
