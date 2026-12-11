import Link from 'next/link'

import type { ReactNode } from 'react'

import { signOut } from '@/app/actions/auth'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import type { SessionUser } from '@/app/lib/session'

/**
 * Shared server-side chrome for the role areas: header with the signed-in
 * identity and logout. Each area layout guards access with requireRole()
 * before rendering this shell (S3: guards live in server layouts).
 */
export function AreaShell({
  user,
  title,
  children,
}: {
  user: SessionUser
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 print:min-h-0 print:bg-white">
      <header className="border-b border-gray-200 bg-white print:hidden">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-baseline gap-3">
            <Link href="/" className="text-sm font-medium text-blue-600">
              UNFV · Matrículas
            </Link>
            <span className="text-sm font-semibold text-gray-900">{title}</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-gray-500 sm:inline">
              {user.email} · {ROLE_LABELS[user.role]}
            </span>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
              >
                Salir
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8 print:max-w-none print:px-0 print:py-0">{children}</main>
    </div>
  )
}

/** Placeholder card shown until the area's phase lands (F2..F7). */
export function UpcomingCard({ phase, features }: { phase: string; features: string[] }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {phase}
      </p>
      <ul className="mt-3 flex flex-col gap-2 text-sm text-gray-700">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2">
            <span className="text-gray-300">○</span>
            {feature}
          </li>
        ))}
      </ul>
    </div>
  )
}
