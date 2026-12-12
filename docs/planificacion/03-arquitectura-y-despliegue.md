# 03 — Arquitectura y despliegue

## 1. Stack

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js 16 (App Router) — ya presente en el repo (`next 16.2.4`) |
| UI | React 19, TypeScript, Tailwind CSS 4 |
| Servidor | Route Handlers + Server Actions (Node runtime) |
| Datos | Prisma → Postgres de Supabase (pooler transaction mode) |
| Auth | Supabase Auth (email/contraseña) |
| Hosting | Vercel |

> ⚠️ Next 16 difiere de versiones anteriores: antes de escribir código hay que leer las guías
> en `node_modules/next/dist/docs/` (aviso del `AGENTS.md` del repo).

## 2. Autenticación y autorización

**Autenticación (quién eres):** Supabase Auth con email/contraseña. `@supabase/ssr` crea
el cliente de navegador/servidor y mantiene la sesión en cookies httpOnly. Un middleware
refresca la sesión en cada request.

**Autorización (qué puedes):** tabla `app_user` vincula `auth_user_id` (uuid de Supabase)
con el `role` del sistema. Patrón:

1. Middleware: si no hay sesión → redirige a `/login`; si la hay, refresca y pasa.
2. Layouts/pages de servidor: `getSessionUser()` lee la sesión, carga `app_user` y decide
   por rol (redirect o render). Cada área vive bajo su prefijo de ruta.
3. Server actions y route handlers: re-validan el rol **server-side** antes de tocar datos
   (nunca confiar solo en ocultar la UI).

**Bootstrap:** los usuarios de cada rol se crean por seed (incluye el primer ADMIN);
`ADMIN` gestiona el resto desde la UI (RF-12).

### Rutas propuestas

```text
/login                          público
/                               público: landing + oferta pública resumida (RF-05)
/banco-demo                     público: simulador de entidad bancaria (claro aviso SIMULACIÓN)
/estudiante                     STUDENT (dashboard: estado de matrícula RF-11)
/estudiante/oferta              consulta de cursos y horarios (RF-05)
/estudiante/matricula           selección de secciones + registro (RF-06/07)
/estudiante/pago                código de pago e instrucciones (RF-08)
/estudiante/ficha               ficha de matrícula imprimible (RF-11)
/registros                      REGISTRAR: estudiantes (RF-02/03) + matrícula presencial
/academico                      ACADEMIC: facultades, escuelas, planes, cursos, ciclos,
                                secciones, horarios, vacantes (RF-04)
/tesoreria                      TREASURY: supervisión de pagos y transacciones
/admin                          ADMIN: usuarios y roles (RF-12)
```

## 3. Flujo de matrícula y pago (banco demo)

Reproduce los 12 pasos del documento (§2.5):

1. Estudiante inicia sesión → `/estudiante/oferta` muestra secciones de su escuela y ciclo
   con vacantes y horarios (RF-05, RN-02).
2. Selecciona secciones → `/estudiante/matricula` valida server-side en una transacción:
   RN-03 (periodo), RN-04 (habilitado), RN-05 (prerrequisitos), RN-06 (vacantes con
   `FOR UPDATE`), RN-07 (cruces). Si todo pasa: matrícula `PENDING_PAYMENT` + vacantes
   reservadas + se crea `payment` `PENDING` con código de pago (RF-06/07/08, RN-01..08).
3. Estudiante entra a `/banco-demo`, ingresa su **código de pago**, "paga".
4. El banco demo llama `POST /api/webhook/banco` con payload `{paymentCode, reference,
   amount}` firmado con HMAC-SHA256 (`WEBHOOK_BANK_SECRET`, solo en servidor).
5. El webhook (route handler): verifica firma y monto (RN-09) → `payment.VALIDATED` +
   `enrollment.CONFIRMED` en la misma transacción (RN-10). Firma o monto inválidos →
   `payment.REJECTED` + `enrollment.REJECTED` (y libera vacantes).
   Pago aún no comunicado → la matrícula queda `IN_PAYMENT_VALIDATION`, como exige el doc.
6. Estudiante consulta `/estudiante` (RF-11) y, si está confirmada, imprime `/estudiante/ficha`.

## 4. Despliegue (Vercel + Supabase)

1. Crear proyecto en Supabase (región cercana, ej. `aws-sa-east-1` São Paulo) → conexión
   Postgres + Auth habilitados.
2. Ejecutar migraciones Prisma con la **direct connection** (no pooler) desde local/CI.
3. En Vercel, variables de entorno:

```text
DATABASE_URL=...pooler...transaction...   # runtime serverless (Prisma Accelerate no se usa)
DIRECT_DATABASE_URL=...direct...          # migraciones/seed desde local
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...             # solo server; nunca NEXT_PUBLIC
WEBHOOK_BANK_SECRET=...                    # HMAC del banco demo
```

4. Dominio por defecto de Vercel (HTTPS automático, RNF-01/RS-12).

### Consideraciones de seguridad (rigor proporcional a demo académica)

- Prisma se conecta con rol privilegiado y **no** usa RLS de Postgres: la autorización vive
  en la aplicación (server actions validan rol). Aceptable para demo; para uso real se
  recomendaría RLS o Prisma + Rol restringido. *Gap documentado, igual que el desvío 5 del doc 01.*
- Validación de entrada con zod en todos los handlers/actions.
- Rate-limit básico en `/api/webhook/banco` (identificador por IP) y en `/login`.
- `service_role` y `WEBHOOK_BANK_SECRET` nunca en código cliente.

## 5. Testing

- **Vitest** unitario para las reglas puras: solapamiento de horarios (RN-07), prerrequisitos
  (RN-05), periodo (RN-03).
- **Tests de integración** (DB de prueba con `prisma migrate reset`) para: registro de matrícula
  con vacante concurrente (RN-06), webhook válido/inválido (RN-09/10), transiciones de estado.
- Cada test cubre una RN del documento; la validación de matrícula se prueba también con
  casos límite (sin vacantes, con cruce, fuera de periodo, prerrequisito faltante).
