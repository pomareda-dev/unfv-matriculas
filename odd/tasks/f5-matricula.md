# F5 — Matrícula con validaciones (RF-06, RF-07)

Implementación de la Fase 5 del plan (`docs/planificacion/04-plan-implementacion.md`):
registro de matrícula en transacción única con las reglas RN-03..RN-08, matrícula
presencial por `REGISTRAR` y tests de integración sobre un Postgres real.

## Specs

1. S1 (usuario, verbatim): «Implementa la Fase 5 del plan @docs/planificacion/04-plan-implementacion.md en una nueva rama y con sus propios commits.»
2. S2 (usuario, verbatim): «Hazme todas las preguntas que necesites.»
3. S3 (plan F5, verbatim): «Selección de secciones + registro en transacción única: RN-03, RN-04, RN-05, RN-06 (`FOR UPDATE`), RN-07, RN-08.»
4. S4 (plan F5, verbatim): «Matrícula presencial por `REGISTRAR` (mismo flujo, otro actor).»
5. S5 (plan F5, verbatim): «Tests de integración de todas las RN.»
6. S6 (plan F5, verbatim): «**Entrega:** matrícula registra o rechaza con mensaje de regla incumplida.»
7. S7 (doc 02 §4, verbatim RN-03): «**RN-03 periodo:** `enrollment_start <= hoy <= enrollment_end` Y `term.status = OPEN`.»
8. S8 (doc 02 §4, verbatim RN-04): «student.status: ENABLED | DISABLED // RN-04» — el estudiante debe estar `ENABLED`.
9. S9 (doc 02 §4, verbatim RN-05): «para cada curso seleccionado, todos sus `course_prerequisite` deben existir en `enrollment_item` de matrículas `CONFIRMED` del mismo estudiante en ciclos anteriores. Si el curso no tiene prerrequisitos, pasa.»
10. S10 (doc 02 §4, verbatim RN-06): «la matrícula se registra en **una transacción** que por cada sección hace `SELECT ... FOR UPDATE` sobre la fila de sección y cuenta ítems de matrículas activas (`PENDING_PAYMENT`, `IN_PAYMENT_VALIDATION`, `CONFIRMED`) contra `total_slots`. Si no hay vacante → rollback y error. La vacante se **reserva** al registrar la matrícula y se libera solo si la matrícula pasa a `REJECTED`.»
11. S11 (doc 02 §4, verbatim RN-07): «dos `schedule_slot` se solapan si `weekday` coincide Y `start < otherEnd AND otherStart < end`. Se valida entre todas las secciones del carrito del estudiante (y contra nada más: el doc solo prohíbe cruces dentro de la propia matrícula).»
12. S12 (doc 02 §4, verbatim RN-08): «`enrollment.amount` copia `academic_term.enrollment_fee` al registrarse.»
13. S13 (doc 02 §4, verbatim unicidad): «un estudiante tiene **una matrícula por ciclo** (`unique(student_id, term_id)`) y no puede tomar dos secciones del mismo curso (`unique(enrollment_id, course_id)` vía lógica en `enrollment_item`, ya que el curso no es columna directa).»

## Tasks

| ID | Spec | Ruta | Tarea | Commit |
| --- | --- | --- | --- | --- |
| T1 | S7, S9, S11, S12 | `app/lib/matricula.ts` + unit tests | Lib de reglas puras: ventana de matrícula (RN-03), solapamiento de horarios (RN-07), prerrequisitos incumplidos (RN-05), copia de importe (RN-08), tipo de error con regla y mensaje en español | `8c84e2f` |
| T2 | S5 | `scripts/test-db.mjs`, `vitest.integration.config.mts`, `package.json`, `test/integration/helpers.ts` | Infra de integración: `TEST_DATABASE_URL` + `npm run test:integration` (crea DB dedicada, aplica migraciones, corre vitest) | `34d1393` |
| T3 | S3, S7–S13 | `app/lib/matricula-service.ts` (servicio) + `test/integration/matricula.test.ts` | Servicio `registerEnrollment` en transacción única con `FOR UPDATE`, todas las RN y casos de rechazo/éxito | `dea3eb4` + fix de tipos `4384221` |
| T4 | S5, S10 | `test/integration/matricula-concurrency.test.ts` | Test concurrente de RN-06: dos registros paralelos por la última vacante, exactamente uno gana | `d0fd96d` + fix post-verificación `c483788` |
| T5 | S3, S6 | `app/estudiante/oferta`, `app/estudiante/matricula`, `app/actions` | UI estudiante: checkboxes en oferta → resumen + confirmación en `/estudiante/matricula`; matrícula existente se muestra y bloquea | `e814194` |
| T6 | S4 | `app/registros/matricula`, `app/registros/page.tsx` | Matrícula presencial: `REGISTRAR` busca estudiante por código y ejecuta el mismo flujo de selección/confirmación | `ab55b97` |
| T7 | S6 | `README.md`, este doc | Docs y evidencia: estado F5 y `test:integration` en README; `.env.example` quedó fuera por bloqueo del host (ver L8); cierre del doc ODD | (este commit) |

## Log

- L1 (usuario, verbatim): «Implementa la Fase 5 del plan @docs/planificacion/04-plan-implementacion.md en una nueva rama y con sus propios commits. Hazme todas las preguntas que necesites.»
- L2 (decisión humana): selección de secciones «Selección sin estado + confirmación» — checkboxes en `/estudiante/oferta` → `/estudiante/matricula` con resumen y confirmación; sin tabla de carrito.
- L3 (decisión humana): tests de integración «DB de test local (recomendado)» — `TEST_DATABASE_URL` + script `test:integration` sobre el Postgres local de Supabase, DB dedicada con migraciones aplicadas.
- L4 (decisión humana): re-matrícula «Bloquear y mostrar la existente» — si ya existe matrícula en el ciclo, se bloquea el registro y se muestra la matrícula existente; sin edición ni cancelación en F5.
- L5 (decisión técnica, proxy documentado doc 01 §5.5): «ciclos anteriores» de RN-05 se implementa como ciclos cuyo `enrollmentStart` es anterior al del ciclo que se matricula; `enrollment.code` se genera como `MAT-<term.code>-<studentCode>`.
- L6 (evidencia de verificación, rama `feat/f5-matricula`): `npm test` 94/94 unitarios; `npm run test:integration` 27/27 contra la base dedicada `unfv_matriculas_test` (migración init aplicada por `scripts/test-db.mjs`); `npx tsc --noEmit` limpio; `npm run build` OK con `/estudiante/matricula` y `/registros/matricula`; smoke de guardas sin sesión (307 → `/login`) y landing pública 200.
- L7 (verificación independiente, regla de Verification por ítem de riesgo alto 1): verificador externo auditó locks/orden, semántica de ocupación, raza del unique, atomicidad, RN-05/07/03/04 y calidad de los tests → PASS global. Su observación menor (mapeo de violaciones unique demasiado ancho) se corrigió: el chequeo de existencia pasó a correr después del lock y el backstop mapea por nombre solo los dos constraints de `enrollment` que expresan esa colisión (`c483788`).
- L8 (límite del entorno): `.env` y `.env.example` están bloqueados por la política de seguridad del host, así que `TEST_DATABASE_URL` no se agregó al env de ejemplo; se documentó en README (Scripts y Fase 5) con la derivación automática desde `DIRECT_DATABASE_URL`. Sin migración nueva en F5: los modelos existían desde F0.
- L9 (revisión nativa RDD): `assess` sobre el rango commiteado con escalada ítem 1 (riesgo alto) → `reviewDue` true; corrida ordinaria `review-42f4bce66f0de363` con lentes risk/resilience/readability/reliability → **approved**, recibo quemado (`gentle-ai.review-acknowledged/v1`, `5a55345`). Los hallazgos severos (R2-001, R3-PRESENCIAL-CYCLE, R3-SCHEDULE-CODE, R4-001) fueron refutados por el refuter del provider; quedan 8 hallazgos advisory no bloqueantes como trabajo posterior sugerido (no reabren la revisión). Entrega sujeta a política ordinaria de repositorio: push/PR son decisión del humano.
- L10 (pedido del usuario: fixes advisory): aplicados en `7dd82f2` y `4356387` sobre la misma rama. Corregidos: discriminación de misma sección por id (cerrura del bypass RN-07 con secciones homónimas), chequeo pre-lock de existencia, tope `MAX_SELECTION_SECTIONS = 12`, dedupe con Set, redirect presencial que conserva el ciclo, guard de base dedicada en `scripts/test-db.mjs`, línea muerta eliminada, y test nuevo de la raza disjunta del doble envío (el perdedor mapea a UNICIDAD vía backstop — R4-002 descartado empíricamente). No corregido R2-002: `course.code` es `@unique` en el schema, el caso es imposible. Evidencia: 95/95 unit, 29/29 integración, `tsc` limpio, `npm run build` OK.
- L11 (verificación y revisión del delta): verificador independiente sobre `7dd82f2`+`4356387` → PASS en los 7 puntos. `assess` del candidato extendido (escalada ítem 1) → `reviewDue` true; corrida `review-ce44a2b6dc30d883` (4 lentes + refuter) → **approved**, recibo quemado sobre `ac51267`. La ronda 2 dejó 6 advisories nuevos no bloqueantes como trabajo posterior (R2-001 query muerta especulativa, R2-002 mensaje RN-07 sin código de curso, R2-003 comentario RED vencido, R2-004 conteos vencidos en README, R3-003 banner `exito` spoofeable, R4-002 BigInt sin tope de rango); sus CRITICAL fueron refutados, incluido R3-002 que además quedó descartado empíricamente por el test de raza disjunta.
