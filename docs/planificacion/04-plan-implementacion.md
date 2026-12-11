# 04 — Plan de implementación

Sistema completo (6 módulos / 12 RF) dividido en fases entregables. Cada fase cierra con
migraciones + código + tests + commit. El orden prioriza la base de datos y auth (todo
lo demás depende de ellas) y deja el pago al final (es el flujo más acoplado a estados).

## Fases

### F0 — Preparación
- Leer guías de Next 16 en `node_modules/next/dist/docs/` (el repo avisa: difiere de lo conocido).
- Proyecto Supabase + `DATABASE_URL`/`DIRECT_DATABASE_URL` locales.
- Prisma init + schema completo (doc 02) + primera migración.
- Vitest configurado; middleware de auth y `getSessionUser()`.
- **Entrega:** repo conectado a Supabase local/dev; app corre con login stub.

### F1 — Autenticación y usuarios (RF-01, RF-12)
- Supabase Auth (email/contraseña) + `@supabase/ssr`; middleware de sesión.
- `app_user` + roles; `/login`; seed de 5 usuarios demo (uno por rol).
- Guardas de rol por ruta (layout server-side).
- **Entrega:** cada rol entra y cae en su área; roles incorrectos redirigen.

### F2 — Oferta académica (RF-04)
- CRUDs de `ACADEMIC`: facultades, escuelas, planes, cursos (+ prerrequisitos),
  ciclos (fechas e importe), secciones (docente, vacantes) y horarios.
- **Entrega:** se puede armar toda la oferta de un ciclo desde la UI.

### F3 — Estudiantes (RF-02, RF-03)
- CRUD de `REGISTRAR`: datos personales, escuela, plan, estado (RN-01/02/04),
  vínculo con usuario de auth.
- **Entrega:** alta/baja/modificación de estudiantes de prueba.

### F4 — Consulta de oferta (RF-05)
- `/estudiante/oferta`: secciones por escuela y ciclo, con vacantes libres y horarios.
- Vista pública de oferta en `/`.
- **Entrega:** estudiante consulta cursos y horarios filtrado por su ciclo.

### F5 — Matrícula con validaciones (RF-06, RF-07)
- Selección de secciones + registro en transacción única:
  RN-03, RN-04, RN-05, RN-06 (`FOR UPDATE`), RN-07, RN-08.
- Matrícula presencial por `REGISTRAR` (mismo flujo, otro actor).
- Tests de integración de todas las RN.
- **Entrega:** matrícula registra o rechaza con mensaje de regla incumplida.

### F6 — Pagos y banco demo (RF-08, RF-09, RF-10)
- `payment` + código de pago generado (RN-08).
- `/banco-demo` + `POST /api/webhook/banco` con HMAC (RN-09).
- Transiciones: `PENDING_PAYMENT → IN_PAYMENT_VALIDATION → CONFIRMED | REJECTED` (RN-10).
- `/tesoreria`: listado y supervisión de pagos.
- Tests de webhook (firma válida/inválida, monto incorrecto).
- **Entrega:** pago simulado confirma la matrícula de punta a punta.

### F7 — Estado y ficha (RF-11)
- Dashboard del estudiante con estado y timeline.
- `/estudiante/ficha`: ficha imprimible de matrícula confirmada.
- **Entrega:** recorrido completo del §2.5 del documento funciona en producción.

### F8 — Despliegue y pulido
- Migraciones + seed en Supabase prod; env vars en Vercel; deploy.
- Landing pública, mensajes de error en español, chequeo responsive.
- Recorrido de humo (smoke test) del flujo completo en la URL de Vercel.
- **Entrega:** demo pública con datos ficticios.

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Sobreventa de vacantes por concurrencia | Alta (integridad RN-06) | Transacción + `SELECT FOR UPDATE` + test concurrente |
| Webhook sin verificar firma | Alta (bypass de RN-09) | HMAC obligatorio + test firma inválida |
| Prisma + pooler de Supabase en serverless | Media (errores de conexión) | URL transaction-pooler + `DIRECT_DATABASE_URL` para migraciones |
| Next 16 con breaking changes | Media | Leer `node_modules/next/dist/docs/` en F0 antes de codificar |
| Estados de matrícula inconsistentes | Media | Transiciones solo en transacciones; enums SQL |
| Prerrequisitos sin historia académica | Baja (gap del análisis original) | Proxy documentado (doc 01 §5.5); revisar con el docente si se exige más rigor |
| Límites del free tier (Supabase/Vercel) | Baja | Demo con datos pequeños; monitorear uso |

## Criterios de aceptación global

1. Los 12 RF del documento funcionan en la demo desplegada.
2. Cada RN-01..10 tiene test que la cubre.
3. Los 4 estados de matrícula del §2.4.4 son alcanzables y observables en la UI.
4. Cada rol (5) solo ve y ejecuta lo que le corresponde.
5. El flujo de 12 pasos del §2.5 se completa de punta a punta:
   login → oferta → selección → validación → matrícula pendiente → código de pago →
   banco demo → webhook → confirmación → ficha imprimible.
