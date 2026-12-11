import Link from 'next/link'

import { ArrowLeft } from '@phosphor-icons/react/dist/ssr'

import { UserRole } from '@/app/generated/prisma/enums'
import { requireRole } from '@/app/lib/require-role'

import { NewUserForm } from './new-user-form'

export const dynamic = 'force-dynamic'

export default async function NuevoUsuarioPage() {
  await requireRole(UserRole.ADMIN)

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/usuarios"
        className="inline-flex w-fit items-center gap-2 type-caption text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Volver a usuarios
      </Link>

      <div className="flex flex-col gap-2">
        <h1 className="type-display-2">Nuevo usuario</h1>
        <p className="type-caption text-muted-foreground">
          Crea la cuenta de autenticación (Supabase Auth) y su rol en el
          sistema. El usuario ingresa luego desde el inicio de sesión.
        </p>
      </div>

      <section
        aria-labelledby="formulario-usuario"
        className="max-w-2xl rounded-xl border border-border bg-card p-6"
      >
        <h2 id="formulario-usuario" className="sr-only">
          Datos del usuario
        </h2>
        <NewUserForm />
      </section>
    </div>
  )
}
