# Sistema de Matrículas UNFV — Demo

Aplicación Next.js para gestionar la matrícula universitaria: oferta académica,
estudiantes, matrícula con reglas de negocio y pagos. Estado actual:
**F0 (base técnica), F1 (autenticación + usuarios por rol), F2 (oferta
académica, RF-04) y F3 (estudiantes, RF-02/03) completadas y mergeadas en
`main`**; **F4 (consulta de oferta, RF-05) completada en la rama
`feat/f4-consulta-oferta`**: `/estudiante/oferta` con filtro por escuela y
ciclo (vacantes libres y horarios) y vista pública de la oferta del ciclo
activo en `/`, con la regla de vacante ocupada (toda matrícula no rechazada
ocupa) testeada y verificada contra la BD local. El resto llega
en las fases F5–F8 del
[plan de implementación](docs/planificacion/04-plan-implementacion.md).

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

2. **Variables de entorno**: creá un archivo `.env` en la raíz con estos valores
   (defaults del stack local, sin secretos reales):

   ```bash
   DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:6543/postgres?pgbouncer=true&connection_limit=1"
   DIRECT_DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54322/postgres"
   NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321"
   NEXT_PUBLIC_SUPABASE_ANON_KEY="<anon key de `supabase status`>"
   SUPABASE_SERVICE_ROLE_KEY="<service_role key de `supabase status`>"
   ```

   `DATABASE_URL` es el pooler transaccional (runtime de la app);
   `DIRECT_DATABASE_URL` es la conexión directa (migraciones de Prisma). Las
   claves de Supabase se obtienen con `npx supabase status` una vez levantado
   el stack (paso 3); `SUPABASE_SERVICE_ROLE_KEY` solo la usa el seed.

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

**Verificación esperada (login real):** en `/login` entrá con cualquier usuario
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
| `npm test` | Suite de Vitest (una pasada) |
| `npm run test:watch` | Vitest en modo watch |
| `npm run db:seed` | Semilla idempotente: 5 usuarios demo + oferta `2026-I` |
| `npm run db:init` | Bootstrap local: `supabase start` + migraciones + semilla |
| `npm run db:migrate` | Aplica migraciones pendientes de Prisma (`migrate deploy`) |
| `npm run db:reset` | Reinicializa la base local: `supabase db reset` + migraciones + semilla |
| `npm run db:push:cloud` | Aplica las migraciones al proyecto cloud (ver abajo) |
| `npm run lint` | ESLint |
| `npx prisma studio` | Explorar la base desde la UI de Prisma |

### Base de datos en la nube

`npm run db:push:cloud` aplica las migraciones de Prisma al proyecto de
Supabase en la nube (no toca la base local). Requiere `CLOUD_DIRECT_DATABASE_URL`
en `.env`: Dashboard → Connect → Connection string, con la opción directa o
Session pooler (puerto 5432), no el transaction pooler (6543). La semilla no
va incluida: para sembrar la nube hay que apuntar las variables de Supabase
de `.env` al proyecto cloud y correr `npm run db:seed` conscientemente.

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

- **F5 — Matrícula con validaciones**: selección de secciones + registro en
  transacción única (RN-03..RN-08) y matrícula presencial por Registraduría.
- El roadmap completo con entregables por fase está en
  `docs/planificacion/04-plan-implementacion.md`.
