import Link from 'next/link'

import { clearDemoRole } from '@/app/actions/session'
import { ROLE_LABELS } from '@/app/lib/role-labels'
import { getSessionUser } from '@/app/lib/session'

export default async function Home() {
  const user = await getSessionUser()

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-gray-50 p-8">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <p className="text-sm font-medium text-blue-600">UNFV · Matrículas</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">
          Sistema de Matrículas
        </h1>

        {user ? (
          <div className="mt-6">
            <p className="text-sm text-gray-500">Sesión demo activa</p>
            <dl className="mt-3 flex flex-col gap-1 text-sm">
              <div className="flex gap-2">
                <dt className="font-medium text-gray-700">Usuario:</dt>
                <dd className="text-gray-900">{user.name}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium text-gray-700">Correo:</dt>
                <dd className="text-gray-900">{user.email}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium text-gray-700">Rol:</dt>
                <dd className="text-gray-900">{ROLE_LABELS[user.role]}</dd>
              </div>
            </dl>
            <form action={clearDemoRole} className="mt-6">
              <button
                type="submit"
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
              >
                Cerrar sesión
              </button>
            </form>
          </div>
        ) : (
          <div className="mt-6">
            <p className="text-sm text-gray-500">
              Demo en construcción (Fase 0). Sin sesión activa.
            </p>
            <Link
              href="/login"
              className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Entrar (demo)
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}
