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
| T1 | S1, S5 | worker | CRUD facultades (`app/academico/facultades/`) | `404cf48` |
| T2 | S1, S5 | worker | CRUD escuelas (`app/academico/escuelas/`) | `3568e41` |
| T3 | S1, S5 | worker | CRUD planes (`app/academico/planes/`) | `12f8869` |
| T4 | S1, S5 | worker | CRUD cursos + prerrequisitos (`app/academico/cursos/`) | `79d464f` |
| T5 | S1, S5 | worker | CRUD ciclos (`app/academico/ciclos/`) | `f2d51ee` |
| T6 | S1, S5 | worker | CRUD secciones + horarios (`app/academico/secciones/`) | `dbcf002` |
| T7 | S3, S4 | worker | Semilla de oferta académica idempotente | `06ccd55` |
| T8 | S2 | inline | Dashboard `/academico`, suite completa, commits y cierre | `a2b1b8d` |

## Log

- L1 (2026-12-11, pedido original): "Implementa la Fase 2 de @docs/planificacion/04-plan-implementacion.md en una nueva rama y haz los commits. Hazme todas las preguntas que necesites."
- L2 (2026-12-11, decisiones del usuario): semilla completa (doc 02 §6) ya en F2; cierre con rama + commits, sin PR.
- L3 (2026-12-11, exploración): las 8 tablas de F2 existen en schema y migración init → sin migración nueva; patrón CRUD a replicar: `app/admin/usuarios/` (actions con `requireRole` re-guard, `useActionState`, `revalidatePath` + `redirect`, `dynamic = 'force-dynamic'`); tests actuales son unitarios puros (vitest, sin BD); `scripts/seed.mjs` solo crea los 5 usuarios → hay que extenderlo para la oferta; `.env` no es legible por política (verificación de conexión delegada a `prisma migrate status`, que OK: BD local 127.0.0.1:54322 al día).
- L4 (2026-12-11): rama `feat/f2-oferta-academica` creada desde `main` (árbol limpio).
- L5 (2026-12-11, T0): lib `app/lib/academico.ts` + 16 tests unitarios, test-first RED→GREEN; fix real durante GREEN: `new Date('2026-02-30T00:00:00Z')` desborda a marzo en vez de dar NaN → parseo estricto con round-trip de componentes. Suite completa 30/30. Commit `e438313`.
- L6 (2026-12-11, T1–T6): seis CRUD en paralelo por workers con superficies disjuntas, patrón F1 replicado (`requireRole(UserRole.ACADEMIC)` re-guard en cada action, `useActionState`, `force-dynamic`, BigInt como string en la frontera). Verificación del padre: lectura directa de cada `actions.ts` + `npm test` 30/30 + `npx tsc --noEmit` exit 0 en todo el proyecto. Commits `404cf48`, `3568e41`, `12f8869`, `79d464f`, `f2d51ee`, `dbcf002`.
- L7 (2026-12-11, fix del padre sobre T5): el patrón del importe aceptaba `"0"` aunque el mensaje promete "mayor que 0" (y RN-08 copia ese importe a cada matrícula); ahora `Number(fee) <= 0` rechaza en create y update. Incluido en `f2d51ee`.
- L8 (2026-12-11, T7): semilla verificada con dos corridas reales contra 127.0.0.1:54322 con conteos idénticos (3 facultades, 6 escuelas, 2 planes, 30 cursos, 23 prerrequisitos, 1 ciclo 2026-I OPEN S/ 350 con ventana CURRENT_DATE±, 20 secciones, 26 horarios) + invariantes read-only (sin prerrequisitos cruzados, sin solapamientos intra-sección, sin duplicados). Nota: en Prisma 7.10 `db execute` no acepta `--schema`; el comando real está en la cabecera del SQL. Commit `06ccd55`.
- L9 (2026-12-11, T8): dashboard `/academico` con accesos a los seis CRUD; compuertas de fase: `npm test` 30/30, `npx tsc --noEmit` exit 0, `npm run build` OK con todas las rutas nuevas como dinámicas. Commit `a2b1b8d`.
- L10 (límite de slice): 10 commits de unidad de trabajo sobre `feat/f2-oferta-academica` desde origin/main (~4.6k líneas autoradas, un commit por comportamiento CRUD + lib + seed + dashboard + docs). Forma de entrega elegida por el usuario (L2): rama + commits, sin PR.
- L11 (chequeo pendiente): el recorrido runtime por la UI (login como `academico@demo` y armar/ver la oferta en los 6 CRUD) no se ejecutó en esta sesión (sin tooling de navegador); la BD local ya tiene la oferta sembrada para hacerlo a mano.
