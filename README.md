# Sistema de Matrículas UNFV — Demo

Aplicación Next.js para gestionar la matrícula universitaria: oferta académica,
estudiantes, matrícula con reglas de negocio y pagos. Estado actual:
**F0 (base técnica), F1 (autenticación + usuarios por rol), F2 (oferta
académica, RF-04), F3 (estudiantes, RF-02/03) y F4 (consulta de oferta,
RF-05) completadas y mergeadas en `main`**; **F5 (matrícula con
validaciones, RF-06/07) completada en la rama `feat/f5-matricula`**:
selección de secciones con registro en una sola transacción (`FOR UPDATE`
por sección, RN-03..RN-08) desde la cuenta del estudiante y en la matrícula
presencial de Registros, con tests de integración contra una base
dedicada (incluido el test concurrente de la última vacante). **F6 (pagos
y banco demo, RF-08/09/10) completada en la rama `feat/f6-pagos`**:
código de pago con reintentos, webhook del banco demo firmado con HMAC y
`/tesoreria` para supervisar los pagos. **F7 (estado y ficha, RF-11)
completada en la rama `feat/f7-estado-ficha`**: dashboard del estudiante
con timeline y ficha de matrícula imprimible. **F8 (despliegue y pulido)
completada en la rama `feat/f8-despliegue-pulido`**: rediseño completo de
la UI con shadcn/ui y el [design system de
Sainsbury's](docs/DESIGN.md), textos en español neutro, chequeo responsive
por rol (`scripts/check-responsive.mjs`) y demo desplegada en
<https://unfv-matriculas.vercel.app> (Supabase prod + Vercel, smoke test
del flujo completo en `scripts/smoke-test.mjs`), según el [plan de
implementación](docs/planificacion/04-plan-implementacion.md).

## Requisitos

| Herramienta | Versión | Uso |
| --- | --- | --- |
| Node.js | 22+ | Runtime y desarrollo |
| Docker | daemon activo | Stack de Supabase local |
| npm | incluido con Node | Dependencias y scripts |

## Puesta en marcha

1. **Dependencias** (el `postinstall` genera el client de Prisma):

   ```bash
   npm install
   ```

2. **Variables de entorno**: crea un archivo `.env` en la raíz con estos valores
   (defaults del stack local, sin secretos reales):

   ```bash
   DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:6543/postgres?pgbouncer=true&connection_limit=1"
   DIRECT_DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54322/postgres"
   NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321"
   NEXT_PUBLIC_SUPABASE_ANON_KEY="<anon key de `supabase status`>"
   SUPABASE_SERVICE_ROLE_KEY="<service_role key de `supabase status`>"
   BANCO_WEBHOOK_SECRET="<secreto HMAC del webhook del banco demo>"
   ```

   `DATABASE_URL` es el pooler transaccional (runtime de la app);
   `DIRECT_DATABASE_URL` es la conexión directa (migraciones de Prisma). Las
   claves de Supabase se obtienen con `npx supabase status` una vez levantado
   el stack (paso 3); `SUPABASE_SERVICE_ROLE_KEY` solo la usa el seed.
   `BANCO_WEBHOOK_SECRET` (F6) firma las notificaciones del banco demo: la
   misma cadena debe usar el servidor que corre la app (sin ella el webhook
   rechaza todo con 500, fail-closed); para desarrollo local cualquier
   cadena sirve, p. ej. `dev-banco-secret`.

3. **Base de datos local**: `npm run db:init` levanta el stack de Supabase
   (`supabase start`; la primera corrida descarga imágenes de Docker), aplica
   las migraciones de Prisma y corre la semilla, todo de una vez:

   ```bash
   npm run db:init
   ```

   Deja la base en `:54322` y el [Studio](http://127.0.0.1:54323) para
   explorar las tablas desde el navegador.

4. **Migraciones**: verificar estado y aplicar si hace falta:

   ```bash
   npx prisma migrate status   # debe decir "Database schema is up to date!"
   npm run db:migrate          # aplica migraciones pendientes (deploy)
   ```

5. **Semilla** (idempotente; se puede re-ejecutar): crea los 5 usuarios demo
   de Supabase Auth + `app_user` (uno por rol, contraseña `Demo1234!`) y la
   oferta académica `2026-I` (3 facultades, 6 escuelas, 2 planes, 30 cursos
   con prerrequisitos, ciclo abierto con importe S/ 350, 20 secciones con
   horarios):

   ```bash
   npm run db:seed
   ```

6. **App**:

   ```bash
   npm run dev
   ```

   Abrir [http://localhost:3000](http://localhost:3000).

**Verificación esperada (login real):** en `/login` entra con cualquier usuario
demo (`admin@demo`, `academico@demo`, `registros@demo`, `tesoreria@demo`,
`estudiante@demo`; contraseña `Demo1234!`). Cada rol cae en su área
(`/admin`, `/academico`, `/registros`, `/tesoreria`, `/estudiante`) y un rol
incorrecto es redirigido a la suya; sin sesión, toda ruta no pública manda a
`/login`. Con `academico@demo` se puede recorrer la oferta `2026-I` sembrada:
facultades, escuelas, planes, cursos con prerrequisitos, ciclos y secciones
con horarios.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (Turbopack) |
| `npm run build` | Build de producción |
| `npm run start` | Servidor de producción |
| `npm test` | Suite de Vitest (una pasada, sin BD) |
| `npm run test:watch` | Vitest en modo watch |
| `npm run test:integration` | Tests de integración: prepara la base dedicada `unfv_matriculas_test` (derivada de `DIRECT_DATABASE_URL` o de `TEST_DATABASE_URL` explícita), aplica migraciones y corre Vitest contra Postgres real |
| `npm run db:seed` | Semilla idempotente: 5 usuarios demo + oferta `2026-I` |
| `npm run db:init` | Bootstrap local: `supabase start` + migraciones + semilla |
| `npm run db:migrate` | Aplica migraciones pendientes de Prisma (`migrate deploy`) |
| `npm run db:reset` | Reinicializa la base local: `supabase db reset` + migraciones + semilla |
| `npm run db:push:cloud` | Sincroniza el proyecto cloud con la base local: migraciones + datos (ver abajo) |
| `npm run db:seed:cloud` | Siembra el Auth del cloud (usuarios demo) y relinkea `app_user` (ver abajo) |
| `npm run lint` | ESLint |
| `npx prisma studio` | Explorar la base desde la UI de Prisma |

### Base de datos en la nube

`npm run db:push:cloud` deja el proyecto de Supabase en la nube como copia
de la base local: aplica las migraciones de Prisma al cloud y después vuelca
los datos del esquema `public` local (pg_dump desde el contenedor
`supabase_db_*`) y los restaura en el cloud. ⚠ Requiere el stack local
corriendo (Docker) y **borra todas las filas de `public` en el cloud**
antes de restaurar; no toca `auth`/`storage` del cloud ni escribe en la base
local. Requiere `CLOUD_DIRECT_DATABASE_URL` en `.env`: Dashboard → Connect →
Connection string, con la opción directa o Session pooler (puerto 5432), no
el transaction pooler (6543).

**El login no se arregla con eso solo**: Supabase Auth (usuarios y
contraseñas) vive en el esquema `auth` de cada proyecto, que la copia no
toca, y `app_user.authUserId` queda apuntando a UUIDs locales. Después de
cada `db:push:cloud` corre `npm run db:seed:cloud`, que crea/restaura los
usuarios demo en el Auth del cloud vía Admin API (idempotente) y relinkea
`app_user` por email. Requiere `CLOUD_SUPABASE_URL` y
`CLOUD_SERVICE_ROLE_KEY` en `.env` (Dashboard → Project Settings → API).

## Cómo revisar la Fase 2

Rama: `feat/f2-oferta-academica`. Orden sugerido, de mayor a menor riesgo:

1. **Lib de validación** — `app/lib/academico.ts` +
   `app/lib/__tests__/academico.test.ts` (16 casos): solapamientos de horario
   (misma aritmética que RN-07), fechas estrictas (rechaza `2026-02-30`) y
   detección de ciclos de prerrequisitos.
2. **Server actions por CRUD** — cada action re-guarda con
   `requireRole(UserRole.ACADEMIC)`; unicidad de códigos con autoexclusión en
   update; borrados bloqueados con conteo de dependencias (mensaje en
   español); ids BigInt solo cruzan la frontera server/client como string.
3. **Transacciones** — cursos (curso + set de prerrequisitos) y secciones
   (sección + horarios) persisten en un solo `prisma.$transaction`.
4. **Semilla** — `scripts/seed-academic.sql` (upserts por código; secciones del
   ciclo sembrado recreadas con DELETE scopeado, FK RESTRICT protege matrículas
   futuras) invocada desde `scripts/seed.mjs`; verificada con dos corridas y
   conteos idénticos.
5. **Checks** — `npm test` (30/30), `npx tsc --noEmit`, `npm run build`.

Las guías de revisión de F0 y F1 quedaron en sus PRs mergeados (#2 y #3) y en
`odd/tasks/`. Fuera de alcance en F2 (llegan en F4+): consulta pública de la
oferta, matrícula con reglas de negocio y pagos.

## Cómo revisar la Fase 3

Rama: `feat/f3-estudiantes`. Orden sugerido, de mayor a menor riesgo:

1. **Alta de estudiante** — `app/registros/estudiantes/actions.ts`
   `createStudent`: re-guarda `requireRole(UserRole.REGISTRAR)`, valida con la
   lib pura, pre-chequea código y correo duplicados, y crea en cascada el
   usuario Supabase Auth (admin, `email_confirm`), la fila `app_user` (rol
   STUDENT) y la fila `student`; si una capa falla, revierte las anteriores
   (borra la cuenta auth y el `app_user` parcial).
2. **Reglas del registro** — `app/lib/registros.ts` +
   `app/lib/__tests__/registros.test.ts` (23 casos): código de 6–12 dígitos,
   nombres, correo, contraseña mínima de 8 y escuela obligatoria (RN-02). El
   plan no es campo del estudiante: se elige al matricular (F5), por decisión
   del usuario.
3. **Baja y estado (RN-04)** — `setStudentStatus` solo acepta
   `ENABLED | DISABLED` (baja soft, sin borrado físico); `updateStudent` nunca
   lee código ni correo del formulario (inmutables tras el alta).
4. **UI** — `app/registros/estudiantes/`: listado, nuevo y detalle; ids BigInt
   cruzan la frontera server/client como string; el dashboard `/registros`
   enlaza el CRUD y deja solo la matrícula presencial como próxima (F5).
5. **Semilla** — `scripts/seed.mjs`: 10 estudiantes demo
   (`20230001`–`20230010`, `student01..student10@demo`), escuelas resueltas
   por código en runtime; verificada con dos corridas idempotentes.
6. **Checks** — `npm test` (53/53), `npx tsc --noEmit`, `npm run build`.

Fuera de alcance en F3 (llegan en F4+): consulta de oferta, matrícula con
validaciones y pagos. Fuera de alcance por decisión: borrado físico de
estudiantes (la baja es soft) y edición del correo/código tras el alta.

## Cómo revisar la Fase 4

Rama: `feat/f4-consulta-oferta`. Orden sugerido, de mayor a menor riesgo:

1. **Regla de vacante ocupada** — `app/lib/oferta.ts` +
   `app/lib/__tests__/oferta.test.ts` (15 casos): `OCCUPYING_STATUSES`
   define que toda matrícula no rechazada (`PENDING_PAYMENT`,
   `IN_PAYMENT_VALIDATION`, `CONFIRMED`) ocupa vacante y solo `REJECTED`
   libera (decisión del usuario, consistente con RN-06 en F5);
   `computeFreeSlots` nunca renderiza negativos.
2. **Ciclo activo** — `pickActiveTerm`/`resolveDefaultTerm`: el término `OPEN`
   más reciente (mayor `enrollmentEnd`, desempate `enrollmentStart` y
   `code`); si ninguno está abierto, el más reciente con secciones para que
   el selector nunca caiga en vacío.
3. **Consulta** — `getTermOffer`: secciones del ciclo con curso→plan→escuela,
   horarios y `_count` de `enrollment_item` filtrado por la regla de
   ocupación; filtro opcional por escuela. `getStudentForUser` resuelve la
   escuela por defecto del estudiante desde `Student.schoolId`.
4. **UI** — `/estudiante/oferta` (server component): selectores GET de
   escuela y ciclo, aviso si la cuenta no tiene registro de estudiante;
   `app/components/term-offer.tsx` es el render compartido con la vista
   pública de `/` (hero de login + oferta del ciclo activo agrupada por
   escuela).
5. **Smoke funcional** — login demo (`student01@demo`): la vista por defecto
   filtra a la escuela del estudiante; `?escuela=todas` agrupa las escuelas;
   una matrícula `CONFIRMED` baja AD301-A a «27 de 28» y una `REJECTED` no
   ocupa (filas de prueba insertadas por SQL y limpiadas, 0 remanentes).
6. **Checks** — `npm test` (68/68), `npx tsc --noEmit`, `npm run build`.

Fuera de alcance en F4 (llegan en F5+): selección de secciones y matrícula
con validaciones, pagos y ficha. Sin migración nueva: las vacantes se
computan, no se almacenan.

## Cómo revisar la Fase 5

Rama: `feat/f5-matricula`. Orden sugerido, de mayor a menor riesgo:

1. **Servicio transaccional** — `app/lib/matricula-service.ts`:
   `registerEnrollment` valida RN-03 (periodo `OPEN` y fechas), RN-04
   (estudiante habilitado), unicidad (una matrícula por ciclo, un curso una
   sección), RN-07 (cruces dentro de la selección), RN-05 (prerrequisitos en
   matrículas `CONFIRMED` de ciclos anteriores, proxy documentado) y RN-06
   (recuento de ocupación bajo `SELECT ... FOR UPDATE` por sección, en
   orden ascendente de id) antes de insertar la matrícula `PENDING_PAYMENT`
   con importe copiado del ciclo (RN-08). El chequeo de existencia corre
   DESPUÉS del lock: en la carrera del doble envío, el perdedor ve la
   matrícula del ganador y rechaza con el mensaje correcto; el constraint
   unique(student_id, term_id) queda de backstop mapeado por nombre.
2. **Reglas puras** — `app/lib/matricula.ts` +
   `app/lib/__tests__/matricula.test.ts` (26 casos unitarios, sin BD).
3. **Tests de integración** — `npm run test:integration`
   (`test/integration/`): base dedicada `unfv_matriculas_test` sobre el
   Postgres local; cada RN-03..RN-08 con su caso de rechazo y su aceptación,
   y `matricula-concurrency.test.ts` con la carrera real por la última
   vacante (10 paralelos por 3 vacantes: exactamente 3 ganan) y el doble
   envío del mismo estudiante (queda una matrícula). Sin `TEST_DATABASE_URL`
   en `.env` se deriva de `DIRECT_DATABASE_URL`; nunca toca la base de
   desarrollo.
4. **Flujo del estudiante (RF-06)** — `/estudiante/oferta` marca secciones
   (checkboxes solo para estudiantes; la vista pública no cambia) →
   `/estudiante/matricula` resumen + confirmación vía server action; la
   matrícula existente del ciclo bloquea una nueva y muestra su detalle
   (decisión del usuario). Cada rechazo muestra el mensaje de la regla
   incumplida en el formulario.
5. **Matrícula presencial (RF-07)** — `/registros/matricula`: búsqueda por
   código, oferta de la escuela del estudiante (mismo `TermOffer`
   seleccionable) y confirmación que llama al MISMO `registerEnrollment`
   (mismo flujo, otro actor).
6. **Verificación independiente** — el verificador externo auditó locks,
   semántica de ocupación, razas y serialización (veredicto PASS); su única
   observación (mapeo de violaciones unique demasiado ancho) se corrigió
   en `fix(matricula)` (commit `c483788`).
7. **Checks** — `npm test` (94/94), `npm run test:integration` (27/27),
   `npx tsc --noEmit`, `npm run build`.

Fuera de alcance en F5 (llegan en F6+): código de pago, webhook del banco
demo y transiciones a `CONFIRMED`. Sin migración nueva: los modelos de
matrícula ya existían desde F0.

## Cómo revisar la Fase 6

Rama: `feat/f6-pagos`. Orden sugerido, de mayor a menor riesgo:

1. **Webhook del banco** — `app/api/webhook/banco/route.ts` +
   `app/lib/pagos.ts`: orden de guardas (secreto ausente → 500 fail-closed;
   firma HMAC inválida → 401 sin efectos), comparación timing-safe sobre el
   body crudo, y las transiciones `PENDING_PAYMENT → IN_PAYMENT_VALIDATION
   → CONFIRMED` en una sola transacción (RN-10). El monto incorrecto marca
   el intento `REJECTED`, devuelve la matrícula a `PENDING_PAYMENT` y genera
   el código siguiente en la misma transacción (reintento, ver desvío 6 del
   doc 01).
2. **Acceso del webhook** — `app/lib/access.ts`: `PUBLIC_API_PREFIXES`
   deja `/api/webhook/*` sin sesión (el banco no la tiene); su única
   autenticación es la firma HMAC. Tests en
   `app/lib/__tests__/access.test.ts`.
3. **Lib de pagos** — `app/lib/pagos.ts`: `buildPaymentCode`
   (`UNFV-20261-20230001`, sufijos `-2`/`-3` por reintento) y
   `ensureActivePayment` (bloqueo `FOR UPDATE` de la matrícula, importe
   copiado de `enrollment.amount`, RN-08). Tests unitarios (9) y de
   integración (7).
4. **Tests de integración del webhook** —
   `test/integration/webhook.test.ts` (14 casos): firma válida/inválida,
   monto incorrecto con reintento que confirma, idempotencia, 404/409/400.
5. **UI** — `/banco-demo` (server action que firma con el secreto y POSTea
   por HTTP real al webhook), `/tesoreria` (listado read-only con filtros),
   y el código de pago visible en la ficha de matrícula del estudiante y de
   Registros.
6. **Migración** — `prisma/migrations/20261211183908_payment_retry_1n`:
   `payment.enrollmentId` pierde el unique (1:N por reintento) y gana índice
   común; `paymentCode` sigue único.
7. **Checks** — `npm test` (106/106), `npm run test:integration` (50/50),
   `npx tsc --noEmit`, `npm run build`, e2e contra el server de producción
   (11/11: guardas, firma, confirmación, reintento, idempotencia).

Fuera de alcance en F6 (llegan en F7+): dashboard del estudiante con
estado y timeline, ficha imprimible, despliegue.

## Cómo revisar la Fase 7

Rama: `feat/f7-estado-ficha`. Orden sugerido, de mayor a menor riesgo:

1. **Guardas de la ficha** — `app/lib/ficha.ts`:
   `getConfirmedEnrollmentForStudent` exige dueño + `CONFIRMED`; una
   matrícula ajena o no confirmada devuelve null (indistinguible de una
   inexistente, sin filtración entre estudiantes) y la página responde
   404 vía `notFound()`. Sin `?matricula=`, sirve la última `CONFIRMED`.
   De los pagos solo se muestra el `VALIDATED` (los rechazados son
   histórico). Tests: `test/integration/ficha.test.ts` (10 casos:
   dueño/no-dueño, tres estados no confirmados, código inexistente,
   default última confirmada).
2. **Dashboard del estudiante** — `app/estudiante/page.tsx` +
   `app/lib/estado.ts` / `app/lib/estado-queries.ts`: timeline
   reconstruido sin timestamps (orden lógico: registro → intentos de pago
   por `id` con nota de reintento → cierre según estado actual). La página
   es read-only: no genera códigos de pago (eso lo hace
   `/estudiante/matricula`); sin fila de pago muestra el link de fallback.
   Link a `/estudiante/ficha?matricula=<code>` solo con `CONFIRMED`.
3. **Chrome compartido** — `app/components/area-shell.tsx` +
   `app/globals.css`: solo variantes `print:` y un bloque `@media print`
   nuevo; cero cambio visual en pantalla para cualquier área.
4. **Gaps documentados** (`odd/tasks/f7-estado-y-ficha.md`):
   `Student` no tiene campo plan (la ficha muestra escuela);
   `Enrollment`/`Payment` sin timestamps (timeline sin fechas); el
   recorrido E2E §2.5 completo se verifica en F8 con el despliegue.
5. **Checks** — `npm test` (125/125), `npm run test:integration`
   (19 casos nuevos F7), `npx tsc --noEmit`, `npm run build`.

## Estructura del repo

| Ruta | Contenido |
| --- | --- |
| `app/` | App Router (páginas, actions, librería de sesión, tests) |
| `prisma/` | Schema, migraciones y config (`prisma7.config.ts`) |
| `supabase/` | Config del stack local de Supabase |
| `scripts/` | Semillas (`seed.mjs`, `seed-academic.sql`) y migraciones cloud (`db-push-cloud.mjs`) |
| `docs/planificacion/` | Análisis, modelo de datos, arquitectura y fases |
| `odd/tasks/` | Documento de tracking de la fase en curso |
| `proxy.ts` | Guard de rutas (proxy de Next 16) |

## Próximos pasos

- **F8 — Despliegue y pulido**: migraciones + seed en Supabase prod, env
  vars en Vercel, deploy, landing pública y smoke test del recorrido
  §2.5 completo (login → oferta → selección → validación → código de pago
  → banco demo → webhook → confirmación → ficha imprimible).
- El roadmap completo con entregables por fase está en
  `docs/planificacion/04-plan-implementacion.md`.
