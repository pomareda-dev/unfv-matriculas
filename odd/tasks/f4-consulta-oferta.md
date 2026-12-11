# F4 — Consulta de oferta (RF-05)

Fase 4 de `docs/planificacion/04-plan-implementacion.md`. Rama: `feat/f4-consulta-oferta`.
Sin migración nueva: las vacantes libres se computan desde `EnrollmentItem` vía
`Enrollment.status`; «su ciclo» del estudiante es el `AcademicTerm` (no hay campo en `Student`).

## Specs

- S1 (usuario, textual): "Implementa la fase 4 del plan
  @docs/planificacion/04-plan-implementacion.md en su propia rama con sus commits respectivos.
  Hazme todas las preguntas que necesites."
- S2 (plan, textual): "`/estudiante/oferta`: secciones por escuela y ciclo, con vacantes libres
  y horarios." / "Vista pública de oferta en `/`." / "**Entrega:** estudiante consulta cursos y
  horarios filtrado por su ciclo."
- S3 (decisiones del usuario, respondidas):
  - Vacante ocupada: toda matrícula no rechazada (PENDING_PAYMENT, IN_PAYMENT_VALIDATION,
    CONFIRMED) ocupa; solo REJECTED libera. Consistente con RN-06 de F5 (la pendiente de pago
    retiene la vacante).
  - `/estudiante/oferta`: por defecto su escuela (`Student.schoolId`) + ciclo activo, con
    selectores de escuela y ciclo para explorar.
  - Vista pública en `/`: se mantiene la landing (login/área) y debajo va la oferta del ciclo
    activo agrupada por escuela, con vacantes y horarios.
  - Ciclo por defecto: el OPEN más reciente; si hay varios o ninguno, selector de ciclo;
    mensaje claro si no hay oferta publicable.
- S4 (decisiones del agente, registradas para los workers):
  - «Ciclo» = `AcademicTerm` (mismo uso del plan en F2: "ciclos (fechas e importe)").
  - OPEN más reciente = mayor `enrollmentEnd`; desempate `enrollmentStart`, luego `code` desc.
  - Selectores de ciclo: términos con al menos una sección (cualquier status), orden desc.
  - Estudiante sin registro `Student` vinculado: cae al filtro "todas las escuelas" con aviso.
  - Lib nueva `app/lib/oferta.ts`: regla de ocupación + resolución de ciclo + consulta agrupada;
  reusa `summarizeSchedule` (section-format) y `formatTermDate`/`formatTermFee` (term-format).
  - Componente compartido `app/components/term-offer.tsx` (server) para `/estudiante/oferta` y `/`.
  - UI en español, tablas del estilo F2; ids BigInt cruzan como strings.

## Tasks

| ID | Spec | Ruta | Tarea | Commit |
| --- | --- | --- | --- | --- |
| T0 | S1 | inline | Rama + este documento + espejo Engram + `todo` | — |
| T1 | S3,S4 | inline | Lib `app/lib/oferta.ts` (ocupación, ciclo activo, consulta por escuela) + tests RED→GREEN | `79e4cef` |
| T2 | S1,S2,S3 | inline | `/estudiante/oferta` con selectores + link desde el dashboard estudiante | `738b0b0` |
| T3 | S2,S3 | inline | Vista pública de oferta en `/` (landing + ciclo activo agrupado) | `e28e5ec` |
| T4 | S1 | inline | README estado F4 + log de evidencias + commit de cierre | este commit |
| T5 | S1 | inline | Verificación: vitest suite, `tsc --noEmit`, `npm run build` | ver Log |

## Log

- L1 (usuario, textual): "Implementa la fase 4 del plan @docs/planificacion/04-plan-implementacion.md
  en su propia rama con sus commits respectivos. Hazme todas las preguntas que necesites."
- L2 (respuestas del usuario): regla de vacante ocupada = no rechazada; alcance por defecto
  escuela propia + ciclo activo con selectores; `/` = landing + oferta del ciclo activo;
  ciclo activo = OPEN más reciente con selector de respaldo.
- L3 (exploración): `Section.totalSlots` es capacidad pura (sin contador: hay que contar
  `EnrollmentItem` con `enrollment.status` en la regla de ocupación); `Student` no tiene ciclo
  (`schoolId` sí existe); `app/page.tsx` hoy es solo landing de login; helpers reusables:
  `summarizeSchedule` (`app/academico/secciones/section-format.ts:21`), `formatTermDate`,
  `formatTermFee` y `TERM_STATUS_LABELS` (`app/academico/ciclos/term-format.ts`); tests
  actuales = vitest unitario con `vi.mock('@/app/lib/db')` (patrón `session.test.ts`).
- L4 (evidencia T1, commit `79e4cef`): RED real ("Cannot find module '../oferta'")
  → GREEN 15/15 enfocados; suite completa 68/68. Corrección durante el ciclo: el
  fixture usaba un literal BigInt (`350n`) y el target de tsconfig es < ES2020;
  reemplazado por `BigInt(350)` (convención del repo), `tsc --noEmit` limpio.
- L5 (evidencia T2, commit `738b0b0`): smoke funcional contra la BD local con
  login real (`student01@demo`, vía cookie jar scratch de `@supabase/ssr`, nunca
  commiteado): la vista por defecto filtra a la escuela del estudiante (IS);
  `?escuela=todas` agrupa ambas escuelas; anónimo → 307 a `/login`. Regla de
  vacante ocupada probada en BD: se insertaron por SQL crudo (`prisma db execute`,
  columnas camelCase citadas) una matrícula CONFIRMED y una REJECTED sobre
  AD301-A → la página mostró «27 de 28» (la REJECTED no ocupa); limpieza
  verificada con SELECT count → 0 filas `F4-SMOKE-%`, AD301-A vuelve a 0 ocupadas.
- L6 (evidencia T3, commit `e28e5ec`): landing anónima y autenticada renderizan
  «Oferta académica del ciclo 2026-I» con horarios y vacantes; el hero de
  login/área quedó intacto (smoke con `student01@demo`).
- L7 (verificación T5): `npm test` 68/68 (15 nuevos de oferta), `tsc --noEmit`
  limpio, `npm run build` exit 0 con `/estudiante/oferta` y `/` dinámicas.
- L8 (límite de slice): F4 completa en 4 commits de trabajo (`79e4cef`,
  `738b0b0`, `e28e5ec`, docs) con ~776 líneas autoradas, arriba del slice ~400;
  registrado como límite de entrega, la forma de publicación (push/PR) queda como
  decisión del usuario.
