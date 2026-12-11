import { UpcomingCard } from '@/app/components/area-shell'

export default function TesoreriaPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Tesorería</h1>
      <UpcomingCard
        phase="En construcción — próximas fases"
        features={[
          'Listado y supervisión de pagos (F6)',
          'Acompañamiento del flujo banco demo → webhook → confirmación (F6)',
        ]}
      />
    </div>
  )
}
