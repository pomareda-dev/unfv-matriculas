'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'

import { createsPrerequisiteCycle } from '@/app/lib/academico'
import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'

const COURSES_PATH = '/academico/cursos'

const MAX_CODE_LENGTH = 20
const MAX_NAME_LENGTH = 100
const MIN_CREDITS = 1
const MAX_CREDITS = 10
const MIN_CYCLE_LEVEL = 1
const MAX_CYCLE_LEVEL = 12

export type CourseActionState = { error: string } | null

type CourseInput = {
  curriculumId: number
  code: string
  name: string
  credits: number
  cycleLevel: number
  prerequisiteIds: number[]
}

function readText(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '').trim()
}

function readPositiveId(formData: FormData, key: string): number | null {
  const raw = readText(formData, key)
  if (!/^\d+$/.test(raw)) return null
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

function readInteger(formData: FormData, key: string): number | null {
  const raw = readText(formData, key)
  if (!/^-?\d+$/.test(raw)) return null
  const value = Number(raw)
  return Number.isSafeInteger(value) ? value : null
}

// Los prerrequisitos llegan como entradas repetidas del formulario; los
// duplicados se colapsan y cualquier entrada mal formada se rechaza en vez de
// ignorarse en silencio.
function readPrerequisiteIds(formData: FormData): number[] | null {
  const ids = new Set<number>()
  for (const entry of formData.getAll('prerequisiteIds')) {
    const raw = String(entry ?? '').trim()
    if (!/^\d+$/.test(raw)) return null
    const id = Number(raw)
    if (!Number.isSafeInteger(id) || id <= 0) return null
    ids.add(id)
  }
  return [...ids]
}

function parseCourseInput(formData: FormData): CourseInput | { error: string } {
  const curriculumId = readPositiveId(formData, 'curriculumId')
  if (curriculumId === null) {
    return { error: 'Selecciona un plan de estudios.' }
  }

  const code = readText(formData, 'code')
  if (code === '') {
    return { error: 'Ingresa el código del curso.' }
  }
  if (code.length > MAX_CODE_LENGTH) {
    return { error: `El código no puede tener más de ${MAX_CODE_LENGTH} caracteres.` }
  }

  const name = readText(formData, 'name')
  if (name === '') {
    return { error: 'Ingresa el nombre del curso.' }
  }
  if (name.length > MAX_NAME_LENGTH) {
    return { error: `El nombre no puede tener más de ${MAX_NAME_LENGTH} caracteres.` }
  }

  const credits = readInteger(formData, 'credits')
  if (credits === null || credits < MIN_CREDITS || credits > MAX_CREDITS) {
    return { error: 'Los créditos deben ser un número entero entre 1 y 10.' }
  }

  const cycleLevel = readInteger(formData, 'cycleLevel')
  if (cycleLevel === null || cycleLevel < MIN_CYCLE_LEVEL || cycleLevel > MAX_CYCLE_LEVEL) {
    return { error: 'El ciclo del plan debe ser un número entero entre 1 y 12.' }
  }

  const prerequisiteIds = readPrerequisiteIds(formData)
  if (prerequisiteIds === null) {
    return { error: 'Selecciona prerrequisitos válidos.' }
  }

  return { curriculumId, code, name, credits, cycleLevel, prerequisiteIds }
}

// Chequeos contra la base que necesitan el estado actual de la oferta: el plan
// existe, el código está libre, los prerrequisitos son del mismo plan y nunca
// cierran un ciclo.
async function validateCourseInput(
  input: CourseInput,
  editingCourseId: number | null,
): Promise<string | null> {
  const curriculum = await prisma.curriculum.findUnique({
    where: { id: BigInt(input.curriculumId) },
    select: { id: true },
  })
  if (curriculum === null) {
    return 'Selecciona un plan de estudios.'
  }

  const duplicated = await prisma.course.findUnique({
    where: { code: input.code },
    select: { id: true },
  })
  if (
    duplicated !== null &&
    (editingCourseId === null || Number(duplicated.id) !== editingCourseId)
  ) {
    return 'Ya existe un curso con ese código.'
  }

  if (input.prerequisiteIds.length === 0) return null

  const selected = await prisma.course.findMany({
    where: { id: { in: input.prerequisiteIds.map((id) => BigInt(id)) } },
    select: { id: true, curriculumId: true },
  })
  const samePlan =
    selected.length === input.prerequisiteIds.length &&
    selected.every((course) => Number(course.curriculumId) === input.curriculumId)
  if (!samePlan) {
    return 'Los prerrequisitos deben pertenecer al mismo plan de estudios.'
  }

  // Un curso recién creado no puede cerrar un ciclo: ningún otro curso depende de él aún.
  if (editingCourseId === null) return null

  // Adyacencia de las aristas «requiere» existentes en el plan, excluyendo las
  // aristas salientes del propio curso editado porque están por reemplazarse.
  const edges = await prisma.coursePrerequisite.findMany({
    where: {
      course: { curriculumId: BigInt(input.curriculumId) },
      courseId: { not: BigInt(editingCourseId) },
    },
    select: { courseId: true, prerequisiteCourseId: true },
  })

  const adjacency: Record<number, number[]> = {}
  for (const edge of edges) {
    const courseId = Number(edge.courseId)
    const prerequisiteCourseId = Number(edge.prerequisiteCourseId)
    const prerequisites = adjacency[courseId]
    if (prerequisites === undefined) {
      adjacency[courseId] = [prerequisiteCourseId]
    } else {
      prerequisites.push(prerequisiteCourseId)
    }
  }

  for (const prerequisiteId of input.prerequisiteIds) {
    if (createsPrerequisiteCycle(adjacency, editingCourseId, prerequisiteId)) {
      return 'Ese prerrequisito generaría un ciclo de prerrequisitos.'
    }
  }

  return null
}

// Una transacción por guardado: la fila del curso y su conjunto de
// prerrequisitos cambian juntos, así un fallo deja intacta la oferta previa.
async function persistCourse(
  input: CourseInput,
  editingCourseId: number | null,
): Promise<void> {
  const data = {
    curriculumId: BigInt(input.curriculumId),
    code: input.code,
    name: input.name,
    credits: input.credits,
    cycleLevel: input.cycleLevel,
  }
  const prerequisiteRows = (courseId: bigint) =>
    input.prerequisiteIds.map((prerequisiteId) => ({
      courseId,
      prerequisiteCourseId: BigInt(prerequisiteId),
    }))

  await prisma.$transaction(async (tx) => {
    let courseId: bigint
    if (editingCourseId === null) {
      const created = await tx.course.create({ data, select: { id: true } })
      courseId = created.id
    } else {
      const updated = await tx.course.update({
        where: { id: BigInt(editingCourseId) },
        data,
        select: { id: true },
      })
      courseId = updated.id
      await tx.coursePrerequisite.deleteMany({ where: { courseId } })
    }

    if (input.prerequisiteIds.length > 0) {
      await tx.coursePrerequisite.createMany({
        data: prerequisiteRows(courseId),
        skipDuplicates: true,
      })
    }
  })
}

/** Crea un curso de un plan de estudios con su conjunto de prerrequisitos (RF-04). */
export async function createCourse(
  _prevState: CourseActionState,
  formData: FormData,
): Promise<CourseActionState> {
  await requireRole(UserRole.ACADEMIC)

  const parsed = parseCourseInput(formData)
  if ('error' in parsed) return parsed

  const validationError = await validateCourseInput(parsed, null)
  if (validationError !== null) return { error: validationError }

  await persistCourse(parsed, null)

  revalidatePath(COURSES_PATH)
  redirect(COURSES_PATH)
}

/** Actualiza un curso y reemplaza su conjunto de prerrequisitos de forma atómica (RF-04). */
export async function updateCourse(
  _prevState: CourseActionState,
  formData: FormData,
): Promise<CourseActionState> {
  await requireRole(UserRole.ACADEMIC)

  const courseId = readPositiveId(formData, 'id')
  if (courseId === null) {
    return { error: 'Curso inválido.' }
  }

  const existing = await prisma.course.findUnique({
    where: { id: BigInt(courseId) },
    select: { id: true },
  })
  if (existing === null) {
    return { error: 'El curso no existe.' }
  }

  const parsed = parseCourseInput(formData)
  if ('error' in parsed) return parsed

  const validationError = await validateCourseInput(parsed, courseId)
  if (validationError !== null) return { error: validationError }

  await persistCourse(parsed, courseId)

  revalidatePath(COURSES_PATH)
  redirect(COURSES_PATH)
}

/**
 * Elimina un curso solo cuando nada depende de él (S5): sin secciones, sin
 * prerrequisitos propios y sin ningún curso que lo use como prerrequisito.
 */
export async function deleteCourse(
  _prevState: CourseActionState,
  formData: FormData,
): Promise<CourseActionState> {
  await requireRole(UserRole.ACADEMIC)

  const courseId = readPositiveId(formData, 'id')
  if (courseId === null) {
    return { error: 'Curso inválido.' }
  }

  const course = await prisma.course.findUnique({
    where: { id: BigInt(courseId) },
    select: {
      id: true,
      _count: { select: { sections: true, prerequisites: true, prerequisiteFor: true } },
    },
  })
  if (course === null) {
    return { error: 'El curso no existe.' }
  }

  const sections = course._count.sections
  const prerequisites = course._count.prerequisites
  const prerequisiteFor = course._count.prerequisiteFor
  if (sections > 0 || prerequisites > 0 || prerequisiteFor > 0) {
    return {
      error: `No se puede eliminar: el curso tiene ${sections} sección(es), ${prerequisites} prerrequisito(s) propio(s) y/o es prerrequisito de ${prerequisiteFor} curso(s).`,
    }
  }

  await prisma.course.delete({ where: { id: BigInt(courseId) } })

  revalidatePath(COURSES_PATH)
  redirect(COURSES_PATH)
}
