# F1 — Autenticación y usuarios (RF-01, RF-12)

Fase 1 del plan (`docs/planificacion/04-plan-implementacion.md`): Supabase Auth real,
`app_user` + roles, `/login` con email/contraseña, seed de 5 usuarios demo y guardas de
rol por ruta. Rama: `feat/f1-autenticacion-usuarios`. El usuario revisa antes de push/PR.

## Specs

- S1: "Supabase Auth (email/contraseña) + `@supabase/ssr`; middleware de sesión."
- S2: "`app_user` + roles; `/login`; seed de 5 usuarios demo (uno por rol)."
- S3: "Guardas de rol por ruta (layout server-side)."
- S4: "Entrega: cada rol entra y cae en su área; roles incorrectos redirigen."
- S5 (decisión del usuario): RF-12 en F1 = CRUD completo de usuarios en `/admin`:
  listar, alta con contraseña, detalle, cambiar rol y activar/desactivar.
- S6 (decisión del usuario): seed vía `npm run db:seed` (script Node con Admin API
  service-role), idempotente y re-ejecutable.
- S7 (decisión del usuario): confirmación de email desactivada para la demo
  (ya es `enable_confirmations: false` en `supabase/config.jsonc`; sin cambio de config).
- S8 (decisión del usuario): contraseña `Demo1234!` para los 5 usuarios demo
  (admin@demo, academico@demo, registros@demo, tesoreria@demo, estudiante@demo).
- S9: mitigar hallazgos advisory de la revisión nativa de F0 (R3-001, R3-002) al
  reemplazar el stub: sin `in` para validar membresía de enum; el proxy valida sesión
  real, no mera presencia de cookie.
- S10: `.env` lo edita el usuario (guard del harness bloquea writes del agente):
  necesita `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`.

## Tasks

| ID | Spec | Ruta | Tarea | Commit |
| --- | --- | --- | --- | --- |
| T1 | S1 | inline | Deps `@supabase/ssr` + `@supabase/supabase-js`; clientes Supabase (server/proxy) | 2ecca83 |
| T2 | S1, S9 | inline | Sesión real: `getSessionUser()` (Supabase + join `app_user`) + access map + proxy real; eliminar stub cookie | c51cf1e |
| T3 | S2 | inline | `/login` real (server action `signInWithPassword` + chequeo `app_user`) + logout + errores en español | c51cf1e |
| T4 | S6, S7, S8 | inline | `npm run db:seed`: 5 usuarios auth + filas `app_user` enlazadas, idempotente | 7a6da88 |
| T5 | S3, S4 | inline | Áreas por rol con guard server-side en layout: `/estudiante`, `/registros`, `/academico`, `/tesoreria`, `/admin` | e850a59 |
| T6 | S5 | inline | CRUD usuarios en `/admin` (RF-12): lista, alta, detalle, rol, activar/desactivar | ca78daf |
| T7 | S1-S4 | inline | Tests + verificación e2e local (login por rol, redirect de rol incorrecto) + cierre | e850a59/ca78daf + Log L5-L7 |

## Log

- L1: "Implementa la Fase 1 de @docs/planificacion/04-plan-implementacion.md en una nueva rama y haz los commits, lo voy a revisar antes del push y PR. Hazme todas las preguntas necesarias."
- L2 (decisiones del usuario): RF-12 con CRUD completo en F1; seed por script npm con Admin API; confirmación de email desactivada (ya estaba en config local); `Demo1234!` para los 5 demo. `.env` queda a cargo del usuario (S10).
- L3 (verificación T4): seed ejecutado 2× contra el stack local (creación + re-ejecución idempotente); login por password verificado contra GoTrue (`estudiante@demo`/`Demo1234!` → access_token); 5 filas `app_user` enlazadas por `authUserId`. Nota: las columnas Prisma quedaron camelCase (solo las tablas tienen `@@map`); el upsert PostgREST usa `authUserId`.
- L4 (riesgo para fase posterior, no F1): las tablas creadas por Prisma no tienen RLS y el schema `public` queda expuesto por PostgREST; la app no usa PostgREST (Prisma directo), pero antes del deploy público (F8) conviene evaluar RLS o desexponer el schema.
- L5 (hallazgo de entorno, acción requerida del usuario): el `DATABASE_URL` del `.env` apunta a `127.0.0.1:6543`, que no es el Postgres local (puerto real 54322; el pooler local está deshabilitado en `supabase/config.jsonc`). Con ese valor el runtime da `DatabaseNotReachable`. Hay que corregirlo en `.env`:
  `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres`.
- L6 (verificación T7, e2e contra dev server con cookies reales de @supabase/ssr): 10/10 OK —
  (1) `/` sin sesión → 200 + CTA «Entrar»;
  (2) `/estudiante` sin sesión → 307 a `/login`;
  (3) STUDENT en `/estudiante` → 200 con «Área del Estudiante»;
  (4) STUDENT en `/tesoreria` → 307 a `/estudiante` (rol incorrecto redirige a su área);
  (5) ADMIN en `/admin/usuarios` → 200 con la tabla de usuarios;
  (6) ADMIN en `/login` → 307 a `/admin`;
  (7) STUDENT en `/admin/usuarios` → 307 a `/estudiante`;
  (8) los 5 roles caen en su área con 200 y título correcto;
  (9) auth user SIN fila `app_user` → tratado como anónimo (sin «Ir a mi área»), y
  (10) ese usuario en ruta protegida → 307 a `/login`. Usuario descartable eliminado de auth tras la prueba.
- L7 (verificación estática final): `vitest` 14/14 (access map + sesión mockeada), `tsc --noEmit` limpio, `eslint .` limpio, `next build` OK con todas las rutas de sesión dinámicas (ƒ) y proxy registrado. Las cookies de e2e se fabricaron con un helper efímero (no commiteado) sobre `signInWithPassword` real.
- L8 (linderos de slice): la rama acumula commits de fase (~1650 líneas authored, lock excluido); para el PR conviene decidir si se abre como un solo PR de fase o encadenado por slices (auth+seed / guards / admin). Queda en manos del usuario antes del push.
- L9 (revisión nativa, lineage `review-b09af7d4817ad2ff`, rango fdab799..79be2c6): tier alto, 4 lentes (risk/resilience/readability/reliability) + refuter. Resultado: 3 hallazgos CRÍTICOS causados por el candidato → corrección acotada de 24/24 diff lines en `79be2c6`:
  - R1-001: páginas de datos de `/admin/usuarios` sin guard propio (layout no re-renderiza en navegación client-side) → `requireRole(ADMIN)` en las 3 páginas.
  - R3-001: `db:seed` no cargaba `.env` → `import 'dotenv/config'` en `scripts/seed.mjs`.
  - R4-001: el proxy devolvía el response pre-refresh → `getResponse()` leído tras `getUser()` (cookies rotadas llegan al navegador).
  Validador dirigido: **aprobado**; acknowledgement quemado (`gentle-ai.review-acknowledged/v1`). Corrección verificada: vitest 14/14, tsc/eslint limpios.
- L10 (hallazgos advisory no bloqueantes — trabajo posterior, no reabren la revisión): R1-002 (login muestra las cuentas demo y la contraseña compartida en público; vale solo para demo local), R2-001 (`resolveAccess` con rol no tiene caller productivo; política puede divergir de `requireRole`), R2-002 (credenciales demo duplicadas entre login y seed), R2-003 (comentario del seed documenta `.env` — ya corregido por R3-001), R2-004 (minLength de password hardcodeado en el form vs constante del server), R3-002 (`signOut` ignora el resultado del signOut de Supabase; logout puede fallar silenciosamente), R3-003 (rollback de `createUser` no inspecciona el `deleteUser`), R3-004 (actions de auth/admin sin tests automatizados), R4-002 (provisioning admin no idempotente ante fallo parcial Supabase↔app_user; posible huérfana). Candidatos a F2+/pulo final según corresponda.
- L11 (entrega): push a origin y PR #3 (https://github.com/pomareda-dev/unfv-matriculas/pull/3) autorizados por el usuario. El check de Vercel falló en el primer deploy: el build colecta datos de página sin env vars y `app/lib/db.ts` creaba Prisma (y validaba `DATABASE_URL`) en el import del módulo. Fix en `da348b7`: cliente lazy por proxy (se crea en la primera consulta real); verificado con build SIN `DATABASE_URL` (condición Vercel) + vitest 14/14 + tsc/eslint limpios. Nota: los previews de Vercel compilarán verde pero su runtime no llega a ninguna BD hasta F8 (Supabase cloud + env vars).
- L12 (segunda revisión nativa, delta post-PR, lineage `review-b6bd2cb79fa78760`, rango 79be2c6..32eaab7): tier medio, lente única reliability sobre `app/lib/db.ts` + docs. Resultado: **aprobado** sin corrección; acknowledgement quemado. Advisories no bloqueantes: R3-001 (el proxy de `db.ts` no tiene trap `set` y el `get` nunca consulta el target: un getter de PrismaClient que inicialice propiedades propias sobre `this` escribiría en el target vacío y devolvería undefined — latente, Prisma no lo hace hoy), R3-002 (sin test automatizado del límite lazy-init: importar sin DATABASE_URL y assert de no-construcción hasta el primer acceso).
