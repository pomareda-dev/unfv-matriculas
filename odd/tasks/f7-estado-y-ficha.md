# F7 — Estado y ficha (RF-11)

Fase 7 del plan (`docs/planificacion/04-plan-implementacion.md`): dashboard del estudiante con
estado y timeline, y `/estudiante/ficha` (ficha imprimible de matrícula confirmada, generada al
vuelo — decisión 4 del doc 01). Rama: `feat/f7-estado-ficha`. El usuario revisa antes de push/PR.

## Specs

- S1: "Dashboard del estudiante con estado y timeline."
- S2: "`/estudiante/ficha`: ficha imprimible de matrícula confirmada."
- S3: "**Entrega:** recorrido completo del §2.5 del documento funciona en producción." (en F7 se verifica por capa localmente; el smoke E2E en producción corresponde a F8).
- S4 (decisión del usuario): el timeline muestra estados de matrícula + intentos de pago, reconstruido desde datos existentes, sin migraciones nuevas.
- S5 (decisión del usuario): ficha visible solo para el estudiante dueño, y solo con matrícula `CONFIRMED`.
- S6 (decisión del usuario): ficha completa — datos del estudiante, escuela, ciclo, secciones con horarios y docentes, importe del ciclo y pago confirmado (código, referencia bancaria). Nota: `Student` no tiene campo plan en el schema (solo `schoolId`); no se muestra plan.
- S7 (decisión del usuario): verificación por capa en F7 (tests unit + integration de dashboard y ficha); el recorrido E2E §2.5 completo se deja para F8.
- S8 (gap documentado): `Enrollment`/`Payment` no tienen timestamps; el timeline se muestra sin fechas, en orden lógico (registro → intentos de pago por `id` → estado actual).
- S9: impresión vía bloque `@media print` en `globals.css` + variantes `print:` de Tailwind; botón "Imprimir ficha" (`window.print()`).

## Diseño

- **Dashboard** (`app/estudiante/page.tsx`, hoy estático): pasa a server component dinámico
  (`force-dynamic` ya está en el layout). `getSessionUser` → `getStudentForUser` (patrón de
  `oferta/page.tsx`). Nueva query `app/lib/estado-queries.ts`:
  `getStudentEnrollmentsWithPayments(studentId)` — matrículas del estudiante (todas, con
  `term`, `items`, `payments`), ciclo por defecto resuelto con `resolveDefaultTerm`.
  Muestra: matrícula del ciclo activo con estado (pill con `ENROLLMENT_STATUS_LABELS/STYLES`
  existentes) + timeline; matrículas de otros ciclos como lista compacta; empty state en
  español con links a `/estudiante/oferta` y `/estudiante/matricula` (mantiene las cards
  actuales). Si `CONFIRMED` → link a `/estudiante/ficha?matricula=<code>`. Quitar el
  `UpcomingCard` pendiente de F7.
- **Timeline** (`app/lib/estado.ts`, función pura): `buildEnrollmentTimeline(enrollment)` →
  eventos: (1) "Matrícula registrada" (siempre); (2) un evento por intento de pago (código,
  estado `PENDING|VALIDATED|REJECTED`, referencia bancaria si existe, nota de reintento);
  (3) cierre según estado actual (`CONFIRMED` → confirmada; `PENDING_PAYMENT` → pendiente de
  pago con link a `/banco-demo?codigo=…`; `IN_PAYMENT_VALIDATION`/`REJECTED` → mensaje).
  Unit-test de la función pura en `app/lib/__tests__/estado.test.ts` (patrón de
  `app/lib/__tests__/*.test.ts`, server-only stubbeado).
- **Ficha** (`app/estudiante/ficha/page.tsx`): guard por layout (`requireRole(STUDENT)`) +
  check a nivel página: `getSessionUser` → `getStudentForUser` → nueva query
  `app/lib/ficha.ts` (`getConfirmedEnrollmentForStudent(studentId, code?)`): busca por
  `?matricula=<code>` o la última `CONFIRMED` si no viene param; retorna null si el código
  no existe, no es del estudiante, o no está `CONFIRMED` → `notFound()`. Incluye `student`,
  `school`, `term`, `items` (section → course, teacher, scheduleSlots), `amount` y pago
  `VALIDATED` (código + referencia). Copy en español; formato de fechas/importe con los
  helpers existentes (`term-format.ts`).
- **Impresión**: bloque `@media print` nuevo en `app/globals.css` (hoy no existe ninguno) +
  `print:hidden` en el header de `AreaShell` (`app/components/area-shell.tsx`, código
  compartido — cambio solo visible al imprimir) y botón cliente
  `app/estudiante/ficha/print-button.tsx`.
- **Tests de integración** (patrón `test/integration/pagos.test.ts`): `estado.test.ts`
  (query devuelve matrículas con pagos ordenados por `id`) y `ficha.test.ts` (ficha para
  dueño con matrícula confirmada; null para no-dueño; null si no está confirmada).

## Tasks

| ID | Spec | Ruta | Tarea | Commit |
| --- | --- | --- | --- | --- |
| T1 | S1, S4, S8 | worker | `app/lib/estado.ts` (timeline puro) + `app/lib/estado-queries.ts` + dashboard dinámico `app/estudiante/page.tsx` + tests unit/integration | 37b55c1 (doc de feature: bc28391) |
| T2 | S2, S5, S6, S9 | worker | `/estudiante/ficha` + `app/lib/ficha.ts` + print CSS (`globals.css`, `area-shell.tsx`) + tests integration | 8736787 |
| T3 | S2, S6 | inline | Docs: README (secciones ficha/dashboard), nota del gap (sin plan en Student, timeline sin timestamps) | 4c03415 |
| T4 | S3, S7 | inline | Verificación final: `npm test`, `npm run test:integration`, `npx tsc --noEmit`, `npm run build`; assess + revisión nativa | review-0344b95353e0c885 → approved |
| T5 | S4, S6 | inline | Fixes de advisories R3-001/R3-002 (copy condicional sin pago activo + orderBy/assert de horarios) | c9843ea |

## Log

- L1: "Implementa la Fase 7 del plan @docs/planificacion/04-plan-implementacion.md en una nueva rama con sus propios commits. Hazme todas las preguntas necesarias."
- L2: Decisiones del usuario (Q&A): timeline = estados + intentos de pago (sin migraciones); ficha solo para el estudiante dueño con matrícula CONFIRMED; ficha completa (con nota: Student no tiene campo plan); verificación por capa, E2E completo en F8. Rama: `feat/f7-estado-ficha` desde `main`.
- L3: Mapa del explorer (gentle-ai-explore): dashboard actual estático en `app/estudiante/page.tsx:1-44` (cards + UpcomingCard pendiente F7); guard de rol en layout (`requireRole(UserRole.STUDENT)`); sin timestamps en `Enrollment`/`Payment`; sin query de matrículas por estudiante (solo `getEnrollmentForStudentTerm` por ciclo); helpers de labels/estilos en `app/lib/matricula-queries.ts:14-26`; factories en `test/integration/helpers.ts` (`createEnrollmentRecord`, `createConfirmedEnrollment`); convención UI: Tailwind v4, `AreaShell`, pills, empty states con `rounded-xl border border-dashed`; no existe `@media print` en el repo.
- L4: T1 completado (worker, RED→GREEN observado). Evidencia: unit 19/19 nuevos, suite completa 125/125, integración 9/9 (scoped), `tsc --noEmit` limpio. Desviación menor aceptada: la página es read-only y no llama `ensureActivePayment`; sin fila de pago muestra link de fallback a `/estudiante/matricula`. `PAYMENT_STATUS_LABELS` duplicado en `estado.ts` porque `pagos-queries.ts` es `server-only` y el builder debe quedar puro. **Límite de slice registrado**: el commit T1 (37b55c1) lleva 1083 líneas (486 de comportamiento + 597 de tests + doc); los tests de la regla viajan con el comportamiento en la misma unidad de trabajo — se decide la forma de entrega (squash o slice propio) al publicar.
- L5: T2 completado (worker, RED→GREEN observado). Evidencia: integración 10/10 (RED: `Cannot find package '@/app/lib/ficha'`), suite unit sin regresiones (125/125), `tsc --noEmit` limpio. Verificación parental del diff: `area-shell.tsx` solo variantes `print:` (cero cambio en pantalla), guardas de `ficha.ts` dueño+CONFIRMED sin filtración. **Límite de slice registrado**: T2 (8736787) ~370 líneas de comportamiento + tests. Riesgo declarado: item 2 (guarda de autorización nueva en la ficha) + item 3 (chrome compartido `area-shell.tsx`, cambio print-only) → verificación independiente + revisión nativa en T4.
- L6: T3 completado inline (4c03415): README con sección "Cómo revisar la Fase 7", roadmap actualizado (resta F8) y gaps documentados. Acumulado de rama: 1785 líneas en 4 commits (incluye doc de feature y README); forma de entrega se decide al publicar.
- L7: T4 completado. Verificación parental: `npm test` 125/125, `npm run test:integration` 73/73, `tsc` limpio, `npm run build` OK. El verificador independiente no fue admitido por el formato de la línea de riesgo (requiere literal `Risk: item N (...)` en el lanzamiento); las suites las corrió el parent inline. **Revisión nativa APPROVED** (`review-0344b95353e0c885`, recibo quemado, authority burned): assess con escalate item 2 (guarda de autorización nueva) e item 3 implícito (chrome compartido); 2 runs de reviewer (risk + reliability); consent resuelto por el host. **Advisories informativos no bloqueantes**: R3-001 (WARNING, reliability, `app/lib/estado.ts:35`): el evento de cierre `PENDING_PAYMENT` decía siempre "presentá el código en el banco demo", contradictorio con el fallback del dashboard cuando no hay pago activo. R3-002 (SUGGESTION, reliability, `test/integration/ficha.test.ts:153`): el test solo contaba slots, no probaba el string de horarios que renderiza la ficha; la query cargaba `scheduleSlots` sin `orderBy`.
- L8: T5 completado inline (c9843ea): R3-001 fixed con copy condicional según exista intento `PENDING` (RED observado con stash contra el código pre-fix: 1 fallo exacto; GREEN 127/127); R3-002 fixed con `SCHEDULE_SLOT_ORDER` tipado Prisma (`satisfies`), assert del string formateado `'Lun 08:00–10:00 · Mié 08:00–10:00'`. Incidente intermedio resuelto: TDZ por orden de declaración y array readonly por `as const` (2 intentos fallidos de compilación antes del patrón `satisfies` + tipo explícito). Cierre: unit 127/127, integración completa 73/73, `tsc`, `build` OK. **Rama completa**: 6 commits, 1835 líneas. Risk: item 2 (guarda dueño+CONFIRMED en `/estudiante/ficha`) + item 3 (chrome compartido `area-shell.tsx`, print-only) — cubiertos por revisión nativa aprobada y suites verdes. Pendiente del usuario: push/PR.
- L9: Los commits post-aprobación (c9843ea + 809d492) generaron un target nuevo (`641a3d2c…`); RDD exigió revisión del rango completo actual. **Segunda revisión nativa APPROVED** (`review-579c2f4e3a503521`, target `sha256:641a3d2cb97846e0c76d8562f00b2550faa9fc4edddc93e5dd0e59bcb5505daa`, recibo quemado, authority burned, consent resuelto por el host): assess con escalate item 2, 2 runs (review-risk ~98s, review-reliability ~296s, deepseek-v4.1-flash vía pi_host_relay). Sin findings ni advisories. El delivery queda en política ordinaria de repo: push/PR siguen siendo decisión del usuario.
