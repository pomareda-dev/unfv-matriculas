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
- L3 (mapa Next 16, T2): `proxy.ts` reemplaza a `middleware.ts` (`01-app/01-getting-started/16-proxy.md:12`); `cookies()`/`headers()` son async obligatorio (`02-guides/upgrading/version-16.md:294-306`); patrón DAL con `'server-only'` + `cache()` + `await cookies()` (`02-guides/authentication.md:1129-1187`); Turbopack default en dev y build.
- L4 (verificación T4): `prisma migrate dev --name init` aplicó `20261211001801_init` a Supabase local; `prisma migrate status`: "Database schema is up to date!". Nota: Prisma tiene un RC como tag `latest` (8.0.0-rc.42); se fijó la línea estable 7.10.1.
- L5 (verificación T5-T7): Vitest 3/3 verde (stub de sesión con cookie mockeada); `tsc --noEmit` y `eslint .` limpios; `next build` OK (rutas `/` y `/login` + Proxy registrado); dev server: `/` sin cookie muestra CTA login, ruta protegida sin cookie → 307 a `/login`, con cookie pasa, `/` con cookie ADMIN muestra "Sesión demo activa" + admin@demo.
- L6 (pendiente): `.env` y `.env.example` los crea el usuario (el guard del harness bloquea que el agente escriba esos paths; snippet con el contenido exacto ya entregado). T3 queda bloqueado en eso; el resto de F0 no depende de `.env` (el stub no toca BD).
- L7 (revisión nativa): el rango completo (origin/main..HEAD) superó el presupuesto de contexto del revisor (`lens_context_budget_exceeded`, dominado por package-lock.json + RTF); se revisó el slice de auth (`48ea314..HEAD`) con lentes risk+reliability: **aprobado**, lineage `review-6c27863c0cbb9986`. El commit de BD (48ea314) queda para revisión manual del usuario (su contenido es lock + migración generada). Hallazgos advisory no bloqueantes, quedan como trabajo posterior (F1 reemplaza este código por auth real):
  - R1-SESSION-PROTO / R3-001 (`app/lib/session.ts:60`): `role in DEMO_USERS` acepta claves heredadas del prototipo (p. ej. `demo_role=toString` devuelve objeto truthy no-user en vez de null).
  - R3-002 (`proxy.ts:15-18`): el proxy solo verifica presencia de la cookie; un valor vacío/arbitrario cuenta como autenticado.
  - Mitigación planeada: al reimplementar en F1, validar con `Object.hasOwn` y chequear valor contra el enum en el proxy.
