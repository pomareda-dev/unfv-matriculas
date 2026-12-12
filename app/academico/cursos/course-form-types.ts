// Formas de opción serializables compartidas por el cargador de datos del
// servidor y el formulario de cliente. Sin imports de server-only para que el
// bundle de cliente nunca arrastre la capa de base de datos.

export type CourseSelectPlan = { id: number; label: string }

export type CourseSelectOption = { id: number; label: string }

// Un grupo por plan de estudios: el formulario de alta tiene que funcionar antes
// de elegir un plan, así que se ofrecen todos los cursos y la regla de mismo
// plan se aplica al enviar.
export type CourseSelectGroup = { curriculumLabel: string; options: CourseSelectOption[] }

export type CourseFormOptions = {
  plans: CourseSelectPlan[]
  courseGroups: CourseSelectGroup[]
}
