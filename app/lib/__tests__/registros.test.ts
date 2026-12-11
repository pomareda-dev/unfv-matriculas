import { describe, expect, it } from 'vitest'

import { StudentStatus } from '@/app/generated/prisma/enums'

import {
  NAME_MAX_LENGTH,
  MIN_PASSWORD_LENGTH,
  STUDENT_CODE_MAX_LENGTH,
  STUDENT_CODE_MIN_LENGTH,
  normalizeEmail,
  parseSchoolId,
  parseStudentStatus,
  studentStatusLabel,
  validateEmail,
  validateFirstName,
  validateLastName,
  validatePassword,
  validateStudentCode,
} from '../registros'

describe('validateStudentCode', () => {
  it('accepts the documented example (20230045)', () => {
    expect(validateStudentCode('20230045')).toBeNull()
  })

  it('accepts the shortest and longest allowed codes', () => {
    expect(validateStudentCode('123456')).toBeNull()
    expect(validateStudentCode('123456789012')).toBeNull()
  })

  it('rejects an empty code', () => {
    expect(validateStudentCode('')).not.toBeNull()
  })

  it('rejects codes outside the 6–12 length window', () => {
    expect(STUDENT_CODE_MIN_LENGTH).toBe(6)
    expect(STUDENT_CODE_MAX_LENGTH).toBe(12)
    expect(validateStudentCode('12345')).not.toBeNull()
    expect(validateStudentCode('1234567890123')).not.toBeNull()
  })

  it('rejects non-digit characters', () => {
    expect(validateStudentCode('2023A045')).not.toBeNull()
    expect(validateStudentCode('2023 045')).not.toBeNull()
    expect(validateStudentCode('2023-045')).not.toBeNull()
  })

  it('returns a Spanish message', () => {
    expect(validateStudentCode('abc')).toContain('código')
  })
})

describe('validateFirstName / validateLastName', () => {
  it('accepts ordinary names', () => {
    expect(validateFirstName('María')).toBeNull()
    expect(validateLastName('Quispe Ramos')).toBeNull()
  })

  it('rejects empty or whitespace-only values', () => {
    expect(NAME_MAX_LENGTH).toBe(100)
    expect(validateFirstName('')).not.toBeNull()
    expect(validateFirstName('   ')).not.toBeNull()
    expect(validateLastName('')).not.toBeNull()
    expect(validateLastName('   ')).not.toBeNull()
  })

  it('rejects values longer than 100 characters', () => {
    expect(validateFirstName('a'.repeat(100))).toBeNull()
    expect(validateFirstName('a'.repeat(101))).not.toBeNull()
    expect(validateLastName('a'.repeat(101))).not.toBeNull()
  })

  it('returns distinct Spanish messages for first and last names', () => {
    expect(validateFirstName('')).toContain('nombres')
    expect(validateLastName('')).toContain('apellidos')
  })
})

describe('normalizeEmail / validateEmail', () => {
  it('normalizes by trimming and lowercasing', () => {
    expect(normalizeEmail('  Maria.Quispe@UNFV.edu.PE  ')).toBe('maria.quispe@unfv.edu.pe')
  })

  it('accepts a normalized email with a domain', () => {
    expect(validateEmail('maria.quispe@unfv.edu.pe')).toBeNull()
  })

  it('rejects an empty email', () => {
    expect(validateEmail('')).not.toBeNull()
  })

  it('rejects an email without @', () => {
    expect(validateEmail('maria.quispe')).not.toBeNull()
    expect(validateEmail('maria.quispe.unfv.edu.pe')).not.toBeNull()
  })

  it('rejects an email that is not lowercase', () => {
    expect(validateEmail('Maria@unfv.edu.pe')).not.toBeNull()
  })

  it('returns a Spanish message', () => {
    expect(validateEmail('')).toContain('correo')
  })
})

describe('validatePassword', () => {
  it('requires at least 8 characters', () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8)
    expect(validatePassword('1234567')).not.toBeNull()
    expect(validatePassword('12345678')).toBeNull()
  })

  it('returns a Spanish message', () => {
    expect(validatePassword('')).toContain('contraseña')
  })
})

describe('parseSchoolId', () => {
  it('parses a positive integer id', () => {
    expect(parseSchoolId('3')).toBe(3)
    expect(parseSchoolId(' 12 ')).toBe(12)
  })

  it('rejects empty, zero, negative, decimal or non-numeric values', () => {
    for (const raw of ['', '   ', '0', '-1', '1.5', 'abc']) {
      expect(parseSchoolId(raw)).toBeNull()
    }
  })
})

describe('studentStatusLabel', () => {
  it('maps ENABLED to Habilitado and DISABLED to Inhabilitado', () => {
    expect(studentStatusLabel(StudentStatus.ENABLED)).toBe('Habilitado')
    expect(studentStatusLabel(StudentStatus.DISABLED)).toBe('Inhabilitado')
  })
})

describe('parseStudentStatus', () => {
  it('accepts the two student statuses', () => {
    expect(parseStudentStatus('ENABLED')).toBe(StudentStatus.ENABLED)
    expect(parseStudentStatus('DISABLED')).toBe(StudentStatus.DISABLED)
  })

  it('rejects anything else', () => {
    for (const raw of ['', 'enabled', 'ACTIVE', 'DELETED']) {
      expect(parseStudentStatus(raw)).toBeNull()
    }
  })
})
