import Link from 'next/link'

export default function AdminPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Administración</h1>
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <p className="text-sm text-gray-500">Gestión de usuarios y roles (RF-12)</p>
        <Link
          href="/admin/usuarios"
          className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Gestionar usuarios
        </Link>
      </div>
    </div>
  )
}
