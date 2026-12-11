import { UserRole } from '@/app/generated/prisma/enums'

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.STUDENT]: 'Estudiante',
  [UserRole.REGISTRAR]: 'Registraduría',
  [UserRole.ACADEMIC]: 'Académico',
  [UserRole.TREASURY]: 'Tesorería',
  [UserRole.ADMIN]: 'Administrador',
}
