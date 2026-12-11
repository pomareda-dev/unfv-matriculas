# F2 — Oferta académica (RF-04)

Fase 2 de `docs/planificacion/04-plan-implementacion.md`: CRUDs completos del rol ACADEMIC
bajo `/academico`, más la semilla de oferta académica. Rama: `feat/f2-oferta-academica`.
Las 8 tablas ya existen en la migración init (`prisma/migrations/20261211001801_init`), así
que F2 no requiere migración nueva; solo código, seed y tests.

## Specs

- S1: "CRUDs de `ACADEMIC`: facultades, escuelas, planes, cursos (+ prerrequisitos), ciclos (fechas e importe), secciones (docente, vacantes) y horarios."
- S2: "**Entrega:** se puede armer toda la oferta de un ciclo desde la UI."
- S3: "Datos ficticios inspirados en la UNFV: ~3 facultades, ~6 escuelas, 2 planes de ejemplo (Ing. de Sistemas, Administración), ~30 cursos con prerrequisitos reales entre ellos, 1 ciclo `2026-I` abierto (fechas vigentes, importe S/ 350), ~20 secciones con horarios sin cruces internos" (doc 02 §6; los estudiantes de prueba y usuarios por rol de esa semilla pertenecen a F1/F3 y quedan fuera de F2).
- S4 (decisión del usuario): semilla completa de oferta académica incluida ya en F2; entrega como rama + commits, sin PR.
- S5 (decisiones del agente, registradas para los workers): prerrequisitos editables como selección múltiple dentro del form de curso; borrado bloqueado con error amigable en español cuando hay dependencias (FK); `schedule_slot.weekday` mapea 1=Lunes … 7=Domingo; unicidad de `section.code` por (curso, ciclo) validada en la acción (la BD no la exige); mensajes de UI y errores en español, identificadores y comentarios en inglés, replicando el patrón CRUD de `app/admin/usuarios/`.

## Tasks

| ID | Spec | Ruta | Tarea | Commit |
| --- | --- | --- | --- | --- |
| T0 | S1, S5 | inline | Lib de validación compartida (weekday/slots/solapamientos/ciclo de prerrequisitos) + tests | `e438313` |
| T1 | S1, S5 | worker | CRUD facultades (`app/academico/facultades/`) | |
| T2 | S1, S5 | worker | CRUD escuelas (`app/academico/escuelas/`) | |
| T3 | S1, S5 | worker | CRUD planes (`app/academico/planes/`) | |
| T4 | S1, S5 | worker | CRUD cursos + prerrequisitos (`app/academico/cursos/`) | |
| T5 | S1, S5 | worker | CRUD ciclos (`app/academico/ciclos/`) | |
| T6 | S1, S5 | worker | CRUD secciones + horarios (`app/academico/secciones/`) | |
| T7 | S3, S4 | worker | Semilla de oferta académica idempotente | |
| T8 | S2 | inline | Dashboard `/academico`, suite completa, commits y cierre | |

## Log

- L1 (2026-12-11, pedido original): "Implementa la Fase 2 de @docs/planificacion/04-plan-implementacion.md en una nueva rama y haz los commits. Hazme todas las preguntas que necesites."
- L2 (2026-12-11, decisiones del usuario): semilla completa (doc 02 §6) ya en F2; cierre con rama + commits, sin PR.
- L3 (2026-12-11, exploración): las 8 tablas de F2 existen en schema y migración init → sin migración nueva; patrón CRUD a replicar: `app/admin/usuarios/` (actions con `requireRole` re-guard, `useActionState`, `revalidatePath` + `redirect`, `dynamic = 'force-dynamic'`); tests actuales son unitarios puros (vitest, sin BD); `scripts/seed.mjs` solo crea los 5 usuarios → hay que extenderlo para la oferta; `.env` no es legible por política (verificación de conexión delegada a `prisma migrate status`, que OK: BD local 127.0.0.1:54322 al día).
- L4 (2026-12-11): rama `feat/f2-oferta-academica` creada desde `main` (árbol limpio).
- L5 (2026-12-11, T0): lib `app/lib/academico.ts` + 16 tests unitarios, test-first RED→GREEN; fix real durante GREEN: `new Date('2026-02-30T00:00:00Z')` desborda a marzo en vez de dar NaN → parseo estricto con round-trip de componentes. Suite completa 30/30. Commit `e438313`.
