import { prisma } from '@/app/lib/db'

import type { SchoolOption } from './actions'

/**
 * Loads the school choices for the student forms (RN-02: a student always
 * belongs to a professional school). Ids are serialized as strings: BigInt
 * values cannot cross the server/client boundary.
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
