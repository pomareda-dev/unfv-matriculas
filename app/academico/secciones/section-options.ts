import 'server-only'

import { prisma } from '@/app/lib/db'

import { TERM_STATUS_LABELS } from '../ciclos/term-format'
import type { SectionOption } from './section-format'

/**
 * Opciones de selector para los formularios de sección. Los ids quedan como
 * texto para que los BigInt nunca crucen el límite servidor/cliente.
 */
export async function loadSectionOptions(): Promise<{
  courseOptions: SectionOption[]
  termOptions: SectionOption[]
}> {
  const [courses, terms] = await Promise.all([
    prisma.course.findMany({
      include: { curriculum: true },
      orderBy: { code: 'asc' },
    }),
    prisma.academicTerm.findMany({ orderBy: { code: 'asc' } }),
  ])

  return {
    courseOptions: courses.map((course) => ({
      id: course.id.toString(),
      label: `${course.code} — ${course.name} (${course.curriculum.code})`,
    })),
    termOptions: terms.map((term) => ({
      id: term.id.toString(),
      label: `${term.code} — ${TERM_STATUS_LABELS[term.status]}`,
    })),
  }
}
