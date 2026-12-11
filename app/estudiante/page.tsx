import { UpcomingCard } from '@/app/components/area-shell'

export default function EstudiantePage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Inicio</h1>
      <UpcomingCard
        phase="En construcción — próximas fases"
        features={[
          'Consulta de oferta académica con horarios y vacantes (F4)',
          'Selección de secciones y matrícula con validaciones (F5)',
          'Código de pago y confirmación vía banco demo (F6)',
          'Estado de matrícula y ficha imprimible (F7)',
        ]}
      />
    </div>
  )
}
