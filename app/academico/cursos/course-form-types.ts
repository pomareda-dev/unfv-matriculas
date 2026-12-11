// Serializable option shapes shared by the server data loader and the client
// form. Kept free of server-only imports so the client bundle never pulls in
// the database layer.

export type CourseSelectPlan = { id: number; label: string }

export type CourseSelectOption = { id: number; label: string }

// One group per study plan: the create form must work before a plan is picked,
// so every course is offered and the same-plan rule is enforced on submit.
export type CourseSelectGroup = { curriculumLabel: string; options: CourseSelectOption[] }

export type CourseFormOptions = {
  plans: CourseSelectPlan[]
  courseGroups: CourseSelectGroup[]
}
