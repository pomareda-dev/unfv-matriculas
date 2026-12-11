// Shared validation helpers for the REGISTRAR student CRUD (F3, RF-02/RF-03).
// Pure functions only: no database access, fully unit-testable.
// Error strings are user-facing, so they are in Spanish by convention.

import { StudentStatus } from '@/app/generated/prisma/enums'

// student_code is a document example value (doc 02 §6: 20230045).
export const STUDENT_CODE_MIN_LENGTH = 6
export const STUDENT_CODE_MAX_LENGTH = 12
export const NAME_MAX_LENGTH = 100
export const MIN_PASSWORD_LENGTH = 8

const DIGITS_ONLY = /^\d+$/

// Validates the student's institutional code: digits only, 6–12 characters.
// Returns a Spanish error message, or null when the code is valid.
export function validateStudentCode(value: string): string | null {
  const code = value.trim()
  if (code === '') {
    return 'Ingresá el código del estudiante.'
  }
  if (!DIGITS_ONLY.test(code)) {
    return 'El código del estudiante solo puede tener dígitos.'
  }
  if (code.length < STUDENT_CODE_MIN_LENGTH || code.length > STUDENT_CODE_MAX_LENGTH) {
    return `El código del estudiante debe tener entre ${STUDENT_CODE_MIN_LENGTH} y ${STUDENT_CODE_MAX_LENGTH} dígitos.`
  }
  return null
}

// Shared person-name rule: required after trimming, at most 100 characters.
function validatePersonName(value: string, label: string): string | null {
  if (value.trim() === '') {
    return `Ingresá los ${label} del estudiante.`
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
 * Emails are stored lowercase: the Supabase Auth account and the app_user row
 * must match byte for byte, so the form value is normalized before validating.
 */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase()
}

// Validates an already normalized email (S5: required, lowercase, has '@').
export function validateEmail(value: string): string | null {
  if (value === '') {
    return 'Ingresá el correo del estudiante.'
  }
  if (value !== value.toLowerCase()) {
    return 'El correo debe estar en minúsculas.'
  }
  if (!value.includes('@')) {
    return 'Ingresá un correo válido.'
  }
  return null
}

// Creation only: the auth account password never reaches the database.
export function validatePassword(value: string): string | null {
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`
  }
  return null
}

// RN-02: a student always belongs to a professional school. Returns the id or
// null, so the action can answer with a Spanish message.
export function parseSchoolId(value: string): number | null {
  const raw = value.trim()
  const id = Number(raw)
  if (raw === '' || !Number.isInteger(id) || id <= 0) return null
  return id
}

// Only the two soft-status values exist (RN-04: baja = DISABLED, no delete).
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
