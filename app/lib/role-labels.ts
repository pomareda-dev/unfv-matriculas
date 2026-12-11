import { UserRole } from '@/app/generated/prisma/enums'

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.STUDENT]: 'Estudiante',
  [UserRole.REGISTRAR]: 'Registros',
  [UserRole.ACADEMIC]: 'Académico',
  [UserRole.TREASURY]: 'Tesorería',
  [UserRole.ADMIN]: 'Administrador',
}
