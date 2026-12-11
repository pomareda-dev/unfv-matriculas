# F0 — Preparación (Sistema de matrículas UNFV)

Fase 0 del plan de implementación (`docs/planificacion/04-plan-implementacion.md`): base técnica antes de auth y features. Rama: `feat/f0-preparacion`. El usuario revisa antes de push/PR.

## Specs

- S1: "Leer guías de Next 16 en `node_modules/next/dist/docs/` (el repo avisa: difiere de lo conocido)."
- S2: "Proyecto Supabase + `DATABASE_URL`/`DIRECT_DATABASE_URL` locales."
- S3: "Prisma init + schema completo (doc 02) + primera migración."
- S4: "Vitest configurado; middleware de auth y `getSessionUser()`."
- S5: "Entrega: repo conectado a Supabase local/dev; app corre con login stub."
- S6 (decisión del usuario): login stub = /login permite elegir un rol demo (cookie de desarrollo); `getSessionUser()` devuelve un usuario fake por rol. Auth real llega en F1.
- S7 (decisión del usuario): los cambios sin commitear de main (`.gitignore` modificado, `docs/uml-sistema-matriculas-unfv.rtf`, `skills-lock.json`) van en el primer commit de esta rama.
- S8 (decisión del usuario): entorno Supabase local (CLI + Docker).

## Tasks

| ID | Spec | Ruta | Tarea | Commit |
| --- | --- | --- | --- | --- |
| T1 | S7 | inline | Rama + commit de housekeeping (archivos llevados de main) | a5cc6a9 |
| T2 | S1 | explorer | Mapa de guías Next 16 con evidencia path:line | a5cc6a9 (evidencia en Log) |
| T3 | S8 | inline | Supabase CLI + `supabase init`/`start` + `.env` con `DATABASE_URL`/`DIRECT_DATABASE_URL` | 48ea314 (`.env`/`.env.example` pendientes: el guard del harness bloquea escribirlos; snippet entregado al usuario) |
| T4 | S2, S3 | inline | Prisma init + schema completo según doc 02 + primera migración aplicada | 48ea314 |
| T5 | S4 | inline | Vitest configurado + tests del stub de sesión | commit B (ver Log) |
| T6 | S4, S6 | inline | Middleware de auth + `getSessionUser()` + `/login` stub con selector de rol | commit B (ver Log) |
| T7 | S5 | inline | Verificación punta a punta: app corre con login stub, migración aplicada, tests verdes; cierre de commits | commit B (ver Log) |

## Log

- L1: "Empieza con la implementación de la Fase 0 del plan @docs/planificacion/04-plan-implementacion.md en una nueva rama y haz los commits correspondientes, yo lo voy a revisar primero antes de hacer el push y PR. Hazme todas las preguntas necesarias."
- L2 (decisiones del usuario): Supabase local (CLI + Docker); archivos sin commitear de main van en el primer commit de la rama; login stub con selector de rol en dev.
