import 'server-only'

import { prisma } from '@/app/lib/db'

import type {
  CourseFormOptions,
  CourseSelectOption,
} from './course-form-types'

/**
 * Serializable option data for the course form. BigInt ids are converted to
 * numbers here because they never cross the server/client boundary.
 * `excludeCourseId` drops the edited course from its own prerequisite options.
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
