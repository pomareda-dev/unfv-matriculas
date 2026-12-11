import { UpcomingCard } from '@/app/components/area-shell'

export default function AcademicoPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gray-900">Oferta académica</h1>
      <UpcomingCard
        phase="En construcción — próximas fases"
        features={[
          'CRUDs de facultades, escuelas, planes y cursos con prerrequisitos (F2)',
          'Ciclos académicos con fechas de matrícula e importe (F2)',
          'Secciones con docente, vacantes y horarios (F2)',
        ]}
      />
    </div>
  )
}
