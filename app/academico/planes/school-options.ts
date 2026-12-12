import { prisma } from '@/app/lib/db'

import type { SchoolOption } from './actions'

/**
 * Carga las escuelas para el formulario de plan. Los ids se serializan como
 * texto: los valores BigInt no pueden cruzar el límite servidor/cliente.
 */
export async function loadSchoolOptions(): Promise<SchoolOption[]> {
  const schools = await prisma.professionalSchool.findMany({
    include: { faculty: true },
    orderBy: { name: 'asc' },
  })

  return schools.map((school) => ({
    id: school.id.toString(),
    name: school.name,
    facultyName: school.faculty.name,
  }))
}
