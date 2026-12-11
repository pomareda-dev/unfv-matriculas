import type { ReactNode } from 'react'

import { UserRole } from '@/app/generated/prisma/enums'

import { AreaShell } from '@/app/components/area-shell'
import { requireRole } from '@/app/lib/require-role'

export const dynamic = 'force-dynamic'

export default async function EstudianteLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(UserRole.STUDENT)
  return <AreaShell user={user} title="Área del Estudiante">{children}</AreaShell>
}
