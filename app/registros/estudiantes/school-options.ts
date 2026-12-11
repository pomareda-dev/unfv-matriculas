import { prisma } from '@/app/lib/db'

import type { SchoolOption } from './actions'

/**
 * Carga las escuelas para los formularios de estudiante (RN-02: un estudiante
 * siempre pertenece a una escuela profesional). Los ids se serializan como
 * texto porque los BigInt no cruzan el límite servidor/cliente.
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
