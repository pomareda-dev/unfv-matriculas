import 'server-only'

import { prisma } from '@/app/lib/db'

import type {
  CourseFormOptions,
  CourseSelectOption,
} from './course-form-types'

/**
 * Datos de opción serializables para el formulario de curso. Los ids BigInt se
 * convierten a números aquí porque nunca cruzan el límite servidor/cliente.
 * `excludeCourseId` saca el curso editado de sus propias opciones de prerrequisito.
 */
export async function loadCourseFormOptions(
  excludeCourseId: number | null,
): Promise<CourseFormOptions> {
  const [curricula, courses] = await Promise.all([
    prisma.curriculum.findMany({
      include: { school: true },
      orderBy: { name: 'asc' },
    }),
    prisma.course.findMany({
      where: excludeCourseId === null ? {} : { id: { not: BigInt(excludeCourseId) } },
      include: { curriculum: { include: { school: true } } },
      orderBy: [{ curriculumId: 'asc' }, { code: 'asc' }],
    }),
  ])

  const coursesByCurriculum = new Map<number, CourseSelectOption[]>()
  for (const course of courses) {
    const key = Number(course.curriculumId)
    const options = coursesByCurriculum.get(key)
    const option = {
      id: Number(course.id),
      label: `${course.code} — ${course.name}`,
    }
    if (options === undefined) {
      coursesByCurriculum.set(key, [option])
    } else {
      options.push(option)
    }
  }

  const plans = curricula.map((curriculum) => ({
    id: Number(curriculum.id),
    label: `${curriculum.code} — ${curriculum.name} (${curriculum.school.name})`,
  }))

  const courseGroups = curricula
    .map((curriculum) => ({
      curriculumLabel: `${curriculum.code} — ${curriculum.name} (${curriculum.school.name})`,
      options: coursesByCurriculum.get(Number(curriculum.id)) ?? [],
    }))
    .filter((group) => group.options.length > 0)

  return { plans, courseGroups }
}
