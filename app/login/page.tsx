import { redirect } from 'next/navigation'

import { LoginForm } from '@/app/login/login-form'
import { ROLE_HOME } from '@/app/lib/access'
import { getSessionUser } from '@/app/lib/session'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card'

export const dynamic = 'force-dynamic'

/** Cuentas demo del seed (`npm run db:seed`, contraseña: Demo1234!). */
const DEMO_ACCOUNTS = [
  { email: 'admin@demo', area: 'Administración' },
  { email: 'academico@demo', area: 'Oferta académica' },
  { email: 'registros@demo', area: 'Registros' },
  { email: 'tesoreria@demo', area: 'Tesorería' },
  { email: 'estudiante@demo', area: 'Estudiante' },
]

export default async function LoginPage() {
  // Quien ya tiene sesión no tiene nada que hacer en /login: va a su área.
  const user = await getSessionUser()
  if (user !== null) {
    redirect(ROLE_HOME[user.role])
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background p-8">
      <Card className="w-full max-w-md border-t-8 border-t-primary">
        <CardHeader>
          <h1
            data-slot="card-title"
            className="type-display-2 font-medium"
          >
            Iniciar sesión
          </h1>
          <CardDescription>
            Accede con tu correo y contraseña institucional.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />

          <section className="mt-6 rounded-xl border border-dashed border-border p-4">
            <h2 className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
              Cuentas demo
            </h2>
            <ul className="mt-2 flex flex-col gap-1 type-caption text-foreground">
              {DEMO_ACCOUNTS.map((account) => (
                <li key={account.email} className="flex justify-between gap-2">
                  <span className="font-mono">{account.email}</span>
                  <span className="text-muted-foreground">{account.area}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 type-caption text-muted-foreground">
              Contraseña:{' '}
              <span className="font-mono text-foreground">Demo1234!</span> (seed
              con <span className="font-mono">npm run db:seed</span>)
            </p>
          </section>
        </CardContent>
      </Card>
    </main>
  )
}
