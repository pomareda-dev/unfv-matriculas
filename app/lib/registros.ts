// Helpers de validación compartidos por el CRUD de estudiantes de REGISTRAR (F3, RF-02/RF-03).
// Solo funciones puras: sin acceso a base de datos, totalmente testeables por unidad.
// Los mensajes de error los ve el usuario, así que van en español por convención.

import { StudentStatus } from '@/app/generated/prisma/enums'

// student_code es un valor de ejemplo del documento (doc 02 §6: 20230045).
export const STUDENT_CODE_MIN_LENGTH = 6
export const STUDENT_CODE_MAX_LENGTH = 12
export const NAME_MAX_LENGTH = 100
export const MIN_PASSWORD_LENGTH = 8

const DIGITS_ONLY = /^\d+$/

// Valida el código institucional del estudiante: solo dígitos, 6–12 caracteres.
// Devuelve un mensaje de error en español, o null cuando el código es válido.
export function validateStudentCode(value: string): string | null {
  const code = value.trim()
  if (code === '') {
    return 'Ingresa el código del estudiante.'
  }
  if (!DIGITS_ONLY.test(code)) {
    return 'El código del estudiante solo puede tener dígitos.'
  }
  if (code.length < STUDENT_CODE_MIN_LENGTH || code.length > STUDENT_CODE_MAX_LENGTH) {
    return `El código del estudiante debe tener entre ${STUDENT_CODE_MIN_LENGTH} y ${STUDENT_CODE_MAX_LENGTH} dígitos.`
  }
  return null
}

// Regla compartida de nombres de persona: obligatorio tras recortar, máximo 100 caracteres.
function validatePersonName(value: string, label: string): string | null {
  if (value.trim() === '') {
    return `Ingresa los ${label} del estudiante.`
  }
  if (value.trim().length > NAME_MAX_LENGTH) {
    return `Los ${label} no pueden superar los ${NAME_MAX_LENGTH} caracteres.`
  }
  return null
}

export function validateFirstName(value: string): string | null {
  return validatePersonName(value, 'nombres')
}

export function validateLastName(value: string): string | null {
  return validatePersonName(value, 'apellidos')
}

/**
 * Los correos se guardan en minúsculas: la cuenta de Supabase Auth y la fila
 * de app_user deben coincidir byte a byte, así que el valor del formulario se
 * normaliza antes de validarlo.
 */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase()
}

// Valida un correo ya normalizado (S5: obligatorio, en minúsculas, con '@').
export function validateEmail(value: string): string | null {
  if (value === '') {
    return 'Ingresa el correo del estudiante.'
  }
  if (value !== value.toLowerCase()) {
    return 'El correo debe estar en minúsculas.'
  }
  if (!value.includes('@')) {
    return 'Ingresa un correo válido.'
  }
  return null
}

// Solo para creación: la contraseña de la cuenta auth nunca llega a la base de datos.
export function validatePassword(value: string): string | null {
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`
  }
  return null
}

// RN-02: un estudiante siempre pertenece a una escuela profesional. Devuelve el
// id o null, para que la acción pueda responder con un mensaje en español.
export function parseSchoolId(value: string): number | null {
  const raw = value.trim()
  const id = Number(raw)
  if (raw === '' || !Number.isInteger(id) || id <= 0) return null
  return id
}

// Solo existen los dos valores de estado lógico (RN-04: baja = DISABLED, sin borrado).
export const STUDENT_STATUS_LABELS: Record<StudentStatus, string> = {
  [StudentStatus.ENABLED]: 'Habilitado',
  [StudentStatus.DISABLED]: 'Inhabilitado',
}

export function studentStatusLabel(status: StudentStatus): string {
  return STUDENT_STATUS_LABELS[status]
}

export function parseStudentStatus(value: string): StudentStatus | null {
  const match = Object.values(StudentStatus).find((status) => status === value)
  return match ?? null
}
