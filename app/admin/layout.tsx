import type { ReactNode } from 'react'

import { UserRole } from '@/app/generated/prisma/enums'

import { AreaShell } from '@/app/components/area-shell'
import { requireRole } from '@/app/lib/require-role'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(UserRole.ADMIN)
  return <AreaShell user={user} title="Administración">{children}</AreaShell>
}
