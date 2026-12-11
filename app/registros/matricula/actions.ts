'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { getStudentByCode } from '@/app/lib/matricula-queries'
import { readSelectedSectionIds } from '@/app/lib/matricula'
import { registerEnrollment } from '@/app/lib/matricula-service'
import { validateStudentCode } from '@/app/lib/registros'
import { requireRole } from '@/app/lib/require-role'

export type PresencialActionState = { error: string } | null

/**
 * Matrícula presencial (RF-07): REGISTRAR registra a nombre de un
 * estudiante buscado por código. Mismo flujo que el estudiante (mismo
 * registerEnrollment con todas sus reglas), otro actor.
 */
export async function registerEnrollmentPresencial(
  _prevState: PresencialActionState,
  formData: FormData,
): Promise<PresencialActionState> {
  await requireRole(UserRole.REGISTRAR)

  const studentCode = String(formData.get('codigo') ?? '').trim()
  const codeError = validateStudentCode(studentCode)
  if (codeError !== null) {
    return { error: codeError }
  }

  const student = await getStudentByCode(studentCode)
  if (student === null) {
    return { error: `No hay ningún estudiante con el código ${studentCode}.` }
  }

  const termIdRaw = String(formData.get('ciclo') ?? '').trim()
  if (!/^\d+$/.test(termIdRaw)) {
    return { error: 'El ciclo de la selección no es válido. Vuelve a armar la matrícula desde la oferta.' }
  }
  const termId = BigInt(termIdRaw)

  const sectionIds = readSelectedSectionIds(
    formData.getAll('secciones').map(String),
  ).map((id) => BigInt(id))

  const result = await registerEnrollment({ studentId: student.id, termId, sectionIds })
  if (!result.ok) {
    return { error: result.message }
  }

  // La ocupación de vacantes cambió: la oferta del estudiante también.
  // El ciclo elegido viaja en el redirect (hallazgo R3-PRESENCIAL-CYCLE):
  // matricular en un ciclo no activo debe mostrar lo recién registrado.
  revalidatePath('/registros/matricula')
  revalidatePath('/estudiante/oferta')
  redirect(
    `/registros/matricula?codigo=${encodeURIComponent(studentCode)}&ciclo=${termId.toString()}&exito=1`,
  )
}
