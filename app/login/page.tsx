import { selectDemoRole } from '@/app/actions/session'
import { UserRole } from '@/app/generated/prisma/enums'
import { ROLE_LABELS } from '@/app/lib/role-labels'

const ROLE_HINTS: Record<UserRole, string> = {
  [UserRole.STUDENT]: 'Consulta oferta y se matricula',
  [UserRole.REGISTRAR]: 'Gestiona estudiantes y matrículas presenciales',
  [UserRole.ACADEMIC]: 'Administra la oferta académica',
  [UserRole.TREASURY]: 'Supervisa pagos',
  [UserRole.ADMIN]: 'Acceso total',
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-gray-50 p-8">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <p className="text-sm font-medium text-blue-600">UNFV · Matrículas</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">
          Iniciar sesión (demo)
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Elegí un rol para entrar al sistema. La autenticación real con
          Supabase Auth llega en la Fase 1.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          {(Object.values(UserRole) as UserRole[]).map((role) => (
            <form key={role} action={selectDemoRole}>
              <input type="hidden" name="role" value={role} />
              <button
                type="submit"
                className="flex w-full items-center justify-between rounded-lg border border-gray-200 px-4 py-3 text-left transition hover:border-blue-400 hover:bg-blue-50"
              >
                <span>
                  <span className="block font-medium text-gray-900">
                    {ROLE_LABELS[role]}
                  </span>
                  <span className="block text-xs text-gray-500">
                    {ROLE_HINTS[role]}
                  </span>
                </span>
                <span className="text-gray-300">→</span>
              </button>
            </form>
          ))}
        </div>
      </div>
    </main>
  )
}
