import Link from 'next/link'

import { UpcomingCard } from '@/app/components/area-shell'

export default function EstudiantePage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Inicio</h1>
      <Link
        href="/estudiante/oferta"
        className="rounded-xl border border-gray-200 bg-white p-6 transition hover:border-blue-300 hover:bg-blue-50"
      >
        <p className="text-sm font-semibold text-blue-600">F4 · Oferta académica</p>
        <p className="mt-1 text-lg font-bold text-gray-900">
          Consultar cursos, horarios y vacantes
        </p>
        <p className="mt-1 text-sm text-gray-500">
          Secciones de tu escuela y ciclo con vacantes libres, listo para la
          matrícula (F5).
        </p>
      </Link>
      <UpcomingCard
        phase="En construcción — próximas fases"
        features={[
          'Selección de secciones y matrícula con validaciones (F5)',
          'Código de pago y confirmación vía banco demo (F6)',
          'Estado de matrícula y ficha imprimible (F7)',
        ]}
      />
    </div>
  )
}
