import Link from 'next/link'

import { StudentStatus, UserRole } from '@/app/generated/prisma/enums'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

// F3/F5 — panel del área: accesos al CRUD de estudiantes (RF-02/RF-03),
// a la matrícula presencial (RF-07) y al banco demo que simula la
// confirmación del pago (F6, RN-09/RN-10).
const REGISTRY_SECTIONS: { href: string; title: string; description: string }[] = [
  {
    href: '/registros/estudiantes',
    title: 'Estudiantes',
    description:
      'Alta, modificación y baja lógica de estudiantes con su escuela y su usuario de acceso.',
  },
  {
    href: '/registros/matricula',
    title: 'Matrícula presencial',
    description:
      'Matricula a nombre de un estudiante buscado por código, con las mismas validaciones del flujo del estudiante.',
  },
  {
    href: '/banco-demo',
    title: 'Banco demo',
    description:
      'Ventanilla simulada para pagar el código de pago de una matrícula y ver cómo responde el webhook de la universidad.',
  },
]

export default async function RegistrosPage() {
  await requireRole(UserRole.REGISTRAR)

  const [totalStudents, enabledStudents] = await Promise.all([
    prisma.student.count(),
    prisma.student.count({ where: { status: StudentStatus.ENABLED } }),
  ])

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="type-display-3">Registros</h1>
        <p className="type-caption text-muted-foreground">
          {totalStudents} estudiantes registrados · {enabledStudents}{' '}
          habilitados. Da de alta a los estudiantes con su escuela profesional
          y administra su habilitación: la matrícula se arma a partir de ellos.
        </p>
      </header>

      <section aria-labelledby="tareas-registros" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="tareas-registros" className="type-display-1">
            Tareas del área
          </h2>
          <Badge variant="secondary">{REGISTRY_SECTIONS.length} accesos</Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {REGISTRY_SECTIONS.map((section) => (
            <Card key={section.href} className="flex flex-col">
              <CardHeader>
                <CardTitle className="type-label">{section.title}</CardTitle>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
              <CardFooter className="mt-auto">
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  render={<Link href={section.href} />}
                >
                  Abrir
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
