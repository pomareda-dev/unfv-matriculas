import { redirect } from 'next/navigation'

import { LoginForm } from '@/app/login/login-form'
import { ROLE_HOME } from '@/app/lib/access'
import { getSessionUser } from '@/app/lib/session'

export const dynamic = 'force-dynamic'

/** Demo credentials seeded by `npm run db:seed` (password: Demo1234!). */
const DEMO_ACCOUNTS = [
  { email: 'admin@demo', area: 'Administración' },
  { email: 'academico@demo', area: 'Oferta académica' },
  { email: 'registros@demo', area: 'Registraduría' },
  { email: 'tesoreria@demo', area: 'Tesorería' },
  { email: 'estudiante@demo', area: 'Estudiante' },
]

export default async function LoginPage() {
  // Signed-in users have no business on /login: send them to their area.
  const user = await getSessionUser()
  if (user !== null) {
    redirect(ROLE_HOME[user.role])
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-gray-50 p-8">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <p className="text-sm font-medium text-blue-600">UNFV · Matrículas</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">Iniciar sesión</h1>
        <p className="mt-2 text-sm text-gray-500">
          Accedé con tu correo y contraseña institucional.
        </p>

        <LoginForm />

        <section className="mt-6 rounded-lg border border-dashed border-gray-200 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Cuentas demo
          </h2>
          <ul className="mt-2 flex flex-col gap-1 text-xs text-gray-600">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.email} className="flex justify-between gap-2">
                <span className="font-mono">{account.email}</span>
                <span className="text-gray-400">{account.area}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-gray-500">
            Contraseña: <span className="font-mono">Demo1234!</span> (seed con{' '}
            <span className="font-mono">npm run db:seed</span>)
          </p>
        </section>
      </div>
    </main>
  )
}
