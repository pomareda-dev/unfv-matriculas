import { UpcomingCard } from '@/app/components/area-shell'

export default function RegistrosPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Registraduría</h1>
      <UpcomingCard
        phase="En construcción — próximas fases"
        features={[
          'Registro de estudiantes con escuela y plan (F3)',
          'Actualización y habilitación de estudiantes (F3)',
          'Matrícula presencial a nombre de un estudiante (F5)',
        ]}
      />
    </div>
  )
}
