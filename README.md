# Sistema de Matrículas UNFV — Demo

Aplicación Next.js para gestionar la matrícula universitaria: oferta académica,
estudiantes, matrícula con reglas de negocio y pagos. Estado actual:
**Fase 0 completada** — base técnica lista (base de datos local + login demo);
las funcionalidades de negocio llegan en las fases F1–F8 del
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
   ```

   `DATABASE_URL` es el pooler transaccional (runtime de la app);
   `DIRECT_DATABASE_URL` es la conexión directa (migraciones de Prisma).

3. **Base de datos local** (la primera corrida descarga imágenes de Docker):

   ```bash
   npx supabase start
   ```

   Deja la base en `:54322` y el [Studio](http://127.0.0.1:54323) para
   explorar las tablas desde el navegador.

4. **Migraciones**: verificar estado y aplicar si hace falta:

   ```bash
   npx prisma migrate status   # debe decir "Database schema is up to date!"
   npx prisma migrate dev      # solo si hay migraciones pendientes
   ```

5. **App**:

   ```bash
   npm run dev
   ```

   Abrir [http://localhost:3000](http://localhost:3000).

**Verificación esperada (login demo):** `/login` lista los 5 roles del sistema
(Estudiante, Registraduría, Académico, Tesorería, Administrador). Al elegir uno,
la página principal muestra la sesión activa con su rol; cualquier ruta no
pública sin sesión redirige a `/login`. El botón "Cerrar sesión" vuelve al
estado inicial. La autenticación real (Supabase Auth) llega en F1.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (Turbopack) |
| `npm run build` | Build de producción |
| `npm run start` | Servidor de producción |
| `npm test` | Suite de Vitest (una pasada) |
| `npm run test:watch` | Vitest en modo watch |
| `npm run lint` | ESLint |
| `npx prisma studio` | Explorar la base desde la UI de Prisma |

## Cómo revisar la Fase 0

Rama: `feat/f0-preparacion`. Orden sugerido, de mayor a menor riesgo:

1. **Modelo de datos** — comparar `prisma/schema.prisma` contra el diseño en
   `docs/planificacion/02-modelo-datos.md`: 13 tablas, 5 enums, unicidades
   (`student_id + term_id`, `payment_code`, `auth_user_id`).
2. **Guard de sesión** — `proxy.ts` (en Next 16 el middleware se llama *proxy*):
   rutas no públicas sin cookie `demo_role` → redirección a `/login`.
3. **Stub de sesión** — `app/lib/session.ts` (`getSessionUser()`, DAL con
   `'server-only'`) y las actions en `app/actions/session.ts`.
4. **Login demo** — `app/login/page.tsx` (selector de roles).
5. **Tests y checks** — `npm test`, `npm run lint`, `npx tsc --noEmit`.

Fuera de alcance en F0 (llegan en F1+): autenticación real, UI de oferta
académica, matrícula, pagos y webhook.

Hallazgos ya conocidos y aceptados para esta fase (se corrigen en F1 al
reemplazar el stub por auth real): validar el rol con `Object.hasOwn` en
`app/lib/session.ts` y validar el *valor* de la cookie en `proxy.ts`, no solo
su presencia.

## Estructura del repo

| Ruta | Contenido |
| --- | --- |
| `app/` | App Router (páginas, actions, librería de sesión, tests) |
| `prisma/` | Schema, migraciones y config (`prisma7.config.ts`) |
| `supabase/` | Config del stack local de Supabase |
| `docs/planificacion/` | Análisis, modelo de datos, arquitectura y fases |
| `odd/tasks/` | Documento de tracking de la fase en curso |
| `proxy.ts` | Guard de rutas (proxy de Next 16) |

## Próximos pasos

- **F1 — Autenticación y usuarios**: Supabase Auth real, `@supabase/ssr`,
  guardas por rol y seed de usuarios demo.
- El roadmap completo con entregables por fase está en
  `docs/planificacion/04-plan-implementacion.md`.
