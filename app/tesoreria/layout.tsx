import type { ReactNode } from 'react'

import { UserRole } from '@/app/generated/prisma/enums'

import { AreaShell } from '@/app/components/area-shell'
import { requireRole } from '@/app/lib/require-role'

export const dynamic = 'force-dynamic'

export default async function TesoreriaLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(UserRole.TREASURY)
  return <AreaShell user={user} title="Tesorería">{children}</AreaShell>
}
