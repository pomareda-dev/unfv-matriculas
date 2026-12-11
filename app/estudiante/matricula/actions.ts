'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'
import { getStudentForUser } from '@/app/lib/oferta'
import { requireRole } from '@/app/lib/require-role'
import { readSelectedSectionIds } from '@/app/lib/matricula'
import { registerEnrollment } from '@/app/lib/matricula-service'

export type EnrollmentActionState = { error: string } | null

/**
 * Matrícula del propio estudiante (RF-06): valida y registra la selección
 * en una sola transacción (RN-03..08 en matricula-service). Rechazos →
 * mensaje de la regla incumplida; éxito → redirect a la vista de la
 * matrícula registrada.
 */
export async function registerMyEnrollment(
  _prevState: EnrollmentActionState,
  formData: FormData,
): Promise<EnrollmentActionState> {
  const user = await requireRole(UserRole.STUDENT)
  const student = await getStudentForUser(BigInt(user.id))
  if (student === null) {
    return {
      error:
        'No encontramos tu registro de estudiante vinculado a esta cuenta. Escribí a Registraduría para regularizar tu registro.',
    }
  }

  const termIdRaw = String(formData.get('ciclo') ?? '').trim()
  if (!/^\d+$/.test(termIdRaw)) {
    return { error: 'El ciclo de la selección no es válido. Volvé a armar la matrícula desde la oferta.' }
  }
  const termId = BigInt(termIdRaw)

  const sectionIds = readSelectedSectionIds(
    formData.getAll('secciones').map(String),
  ).map((id) => BigInt(id))

  const result = await registerEnrollment({ studentId: student.id, termId, sectionIds })
  if (!result.ok) {
    return { error: result.message }
  }

  // La ocupación de vacantes cambió: la oferta debe reflejarla.
  revalidatePath('/estudiante/oferta')
  revalidatePath('/estudiante/matricula')
  redirect(`/estudiante/matricula?ciclo=${termId.toString()}&exito=1`)
}
