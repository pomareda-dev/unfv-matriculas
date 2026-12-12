'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { UserRole } from '@/app/generated/prisma/enums'

import { prisma } from '@/app/lib/db'
import { requireRole } from '@/app/lib/require-role'
import { createSupabaseAdminClient } from '@/app/lib/supabase/admin'

const ROLE_VALUES = new Set<string>(Object.values(UserRole))

function parseRole(value: FormDataEntryValue | null): UserRole | null {
  if (typeof value !== 'string' || !ROLE_VALUES.has(value)) return null
  return value as UserRole
}

/** Las cuentas administrables guardan una longitud mínima de contraseña para la demo. */
const MIN_PASSWORD_LENGTH = 8

export type UserActionState = { error: string } | null

/**
 * Crea un usuario del sistema (RF-12): una cuenta de Supabase Auth más su
 * fila app_user con el rol asignado. Quien llama debe ser ADMIN.
 */
export async function createUser(
  _prevState: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  await requireRole(UserRole.ADMIN)

  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  const role = parseRole(formData.get('role'))

  if (email === '' || !email.includes('@')) {
    return { error: 'Ingresa un correo válido.' }
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.` }
  }
  if (role === null) {
    return { error: 'Elige un rol válido.' }
  }

  const existing = await prisma.appUser.findUnique({ where: { email } })
  if (existing !== null) {
    return { error: 'Ya existe un usuario con ese correo.' }
  }

  const supabase = createSupabaseAdminClient()
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  if (error !== null || data.user === null) {
    return { error: 'No se pudo crear la cuenta de autenticación. ¿Ya existe ese correo?' }
  }

  let appUserId: number
  try {
    const appUser = await prisma.appUser.create({
      data: { email, role, authUserId: data.user.id },
    })
    appUserId = Number(appUser.id)
  } catch {
    // Revierte la cuenta de auth: app_user es la fuente de verdad.
    await supabase.auth.admin.deleteUser(data.user.id)
    return { error: 'No se pudo registrar el usuario en el sistema.' }
  }

  revalidatePath('/admin/usuarios')
  redirect(`/admin/usuarios/${appUserId}`)
}

/**
 * Actualiza el rol y el estado activo de un usuario (RF-12). Un administrador
 * no puede editar su propia cuenta, así la demo no se queda sin acceso.
 */
export async function updateUser(
  _prevState: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  const session = await requireRole(UserRole.ADMIN)

  const id = Number(formData.get('id'))
  const role = parseRole(formData.get('role'))
  const active = formData.get('active') === 'true'

  if (!Number.isInteger(id) || id <= 0) {
    return { error: 'Usuario inválido.' }
  }
  if (role === null) {
    return { error: 'Elige un rol válido.' }
  }

  if (id === session.id) {
    return {
      error:
        'No puedes modificar tu propia cuenta (rol o estado) para evitar quedar fuera del sistema.',
    }
  }

  const existing = await prisma.appUser.findUnique({ where: { id: BigInt(id) } })
  if (existing === null) {
    return { error: 'El usuario no existe.' }
  }

  await prisma.appUser.update({
    where: { id: BigInt(id) },
    data: { role, active },
  })

  revalidatePath('/admin/usuarios')
  revalidatePath(`/admin/usuarios/${id}`)
  return null
}
