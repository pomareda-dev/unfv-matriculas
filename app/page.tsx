import Link from 'next/link'

import { signOut } from '@/app/actions/auth'
import { ROLE_HOME } from '@/app/lib/access'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import { getSessionUser } from '@/app/lib/session'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const user = await getSessionUser()

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-gray-50 p-8">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <p className="text-sm font-medium text-blue-600">UNFV · Matrículas</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">
          Sistema de Matrículas
        </h1>

        {user !== null ? (
          <div className="mt-6">
            <dl className="flex flex-col gap-1 text-sm">
              <div className="flex gap-2">
                <dt className="font-medium text-gray-700">Correo:</dt>
                <dd className="text-gray-900">{user.email}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium text-gray-700">Rol:</dt>
                <dd className="text-gray-900">{ROLE_LABELS[user.role]}</dd>
              </div>
            </dl>
            <div className="mt-6 flex items-center gap-3">
              <Link
                href={ROLE_HOME[user.role]}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                Ir a mi área
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                >
                  Cerrar sesión
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <p className="text-sm text-gray-500">
              Demo académica del curso Análisis y Diseño de Sistemas OO.
            </p>
            <Link
              href="/login"
              className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Entrar
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}
