# F6 — Pagos y banco demo (RF-08, RF-09, RF-10)

Fase 6 del plan (`docs/planificacion/04-plan-implementacion.md`): `payment` con código de
pago, banco demo con webhook HMAC, transiciones de matrícula y `/tesoreria`. Rama:
`feat/f6-pagos`. El usuario revisa antes de push/PR.

## Specs

- S1: "`payment` + código de pago generado (RN-08)."
- S2: "`/banco-demo` + `POST /api/webhook/banco` con HMAC (RN-09)."
- S3: "Transiciones: `PENDING_PAYMENT → IN_PAYMENT_VALIDATION → CONFIRMED | REJECTED` (RN-10)."
- S4: "`/tesoreria`: listado y supervisión de pagos."
- S5: "Tests de webhook (firma válida/inválida, monto incorrecto)."
- S6: "**Entrega:** pago simulado confirma la matrícula de punta a punta."
- S7 (doc 02 §4): "Código de pago (RF-08): `payment.payment_code` derivado de `student_code + term.code` (ej. `UNFV-20261-20230045`), único por matrícula y ciclo."
- S8 (doc 02 §4): "RN-09/10 confirmación: el webhook valida firma HMAC, monto y estado; marca `payment.status = VALIDATED` y `enrollment.status = CONFIRMED` en la misma transacción."
- S9 (doc 02 §4): "RN-08 importe: `enrollment.amount` copia `academic_term.enrollment_fee` al registrarse." (ya hecho en F5; `payment.amount` copia `enrollment.amount`).
- S10 (plan, riesgos): "Webhook sin verificar firma | Alta (bypass de RN-09) | HMAC obligatorio + test firma inválida".
- S11 (decisión del usuario): `/banco-demo` requiere sesión (cualquier rol logueado puede simular el pago).
- S12 (decisión del usuario): `IN_PAYMENT_VALIDATION` es un paso interno del webhook: recibe la matrícula `PENDING_PAYMENT` y ejecuta `PENDING_PAYMENT → IN_PAYMENT_VALIDATION → CONFIRMED|reintento` en la misma transacción; el intermedio no queda observable en la UI.
- S13 (decisión del usuario, desvío del doc 02): monto incorrecto → el `payment` queda `REJECTED` (histórico), la matrícula vuelve a `PENDING_PAYMENT` y se genera un código nuevo para reintentar. La matrícula `REJECTED` queda fuera del alcance del webhook (inalcanzable desde pagos); registrar el desvío en doc 01 §5.
- S14 (decisión del usuario): los fixes de la sesión anterior (clonar DB local a Supabase cloud) van commiteados tal cual en esta rama, sin verificación contra el proyecto cloud.

## Diseño

- **Relación payment 1:N**: el schema actual tiene `Payment.enrollmentId @unique` (1:1, doc 02).
  El reintento (S13) requiere varios `payment` históricos por matrícula: quitar el `@unique`
  de `enrollmentId` en migración nueva; `payment_code` sigue `@unique`.
- **Código de pago**: base `UNFV-<termCode normalizado>-<studentCode>` (ej. term `2026-I` →
  `20261`); intentos posteriores agregan sufijo `-2`, `-3`, … El intento activo es el único
  `PENDING` de la matrícula.
- **Creación del pago**: perezosa vía `ensureActivePayment(enrollmentId)` — bloquea la fila de
  matrícula (`SELECT … FOR UPDATE`), busca el `PENDING` o lo crea con `amount` copiado de
  `enrollment.amount` (S9). La llama la vista del estudiante y el webhook al rechazar (crea el
  siguiente intento en la misma transacción). No se toca la transacción de matrícula de F5.
- **Webhook** `POST /api/webhook/banco`: payload `{ paymentCode, amount, bankReference }`,
  firma HMAC-SHA256 del body crudo en header, comparación timing-safe. Respuestas: `401`
  firma inválida (sin efectos), `400` payload malformado, `404` código inexistente, `422`
  monto incorrecto (payment `REJECTED` + matrícula a `PENDING_PAYMENT` + nuevo intento),
  `409` estado no procesable, `200` confirmado (payment `VALIDATED` + matrícula
  `CONFIRMED`) o no-op idempotente si el pago ya fue procesado. Secreto en
  `BANCO_WEBHOOK_SECRET` (fail-closed, sin default en código).
- **Banco demo**: server action firma el payload con el secreto y hace `fetch` HTTP real al
  webhook (ejerce el camino producción: HTTP + HMAC).
- **Tesorería**: listado read-only (RN-09/10 son automáticas) con filtros por estado y ciclo.

## Tasks

| ID | Spec | Ruta | Tarea | Commit |
| --- | --- | --- | --- | --- |
| T1 | S14 | inline | Rama + commit de fixes de cloud de la sesión anterior | f501770 |
| T2 | S7, S9, S13 | worker | Migración payment 1:N + `app/lib/pagos.ts` (código de pago con sufijo, `ensureActivePayment`) + tests unit | 4465d7e |
| T3 | S1, S3, S8, S10, S12, S13 | worker | `POST /api/webhook/banco` (HMAC timing-safe, transiciones en transacción única) + tests de integración (firma válida/inválida, monto incorrecto, reintento confirma) | 6f4e81e |
| T4 | S2, S11 | worker+inline | `/banco-demo` con sesión (formulario código + monto → firma HMAC + POST al webhook) + fix de acceso del webhook | 3c679ef + 73b78fe |
| T5 | S4 | worker+inline | `/tesoreria`: listado y supervisión de pagos (rol TREASURY, filtros estado/ciclo) | 73b78fe |
| T6 | S1, S6 | worker+inline | `/estudiante/matricula`: código de pago, importe y estado; link a `/banco-demo` | 73b78fe |
| T7 | S13 | inline | Docs: README (env `BANCO_WEBHOOK_SECRET`, guía de revisión F6) + desvío de reintento en doc 01 §5 | commit E |
| T8 | S5, S6 | inline | Verificación final: `npm test`, `npm run test:integration`, `npx tsc --noEmit`, `npm run build`, flujo punta a punta; assess + revisión nativa | review-125be2bacd01051a → approved |
| T9 | follow-up R1-001 | inline | Locks payment → enrollment en orden fijo en el webhook + test concurrente RED→GREEN (deadlock 40P01 observado pre-fix) | fc99fcb |
| T10 | follow-up R1-003 | inline | Cap de body 4 KiB antes de leer/verificar firma (413) + tests (declarado y stream) | fc99fcb |
| T11 | follow-up R1-002 | inline | `/banco-demo` sin lookup de pago ni prefill de monto (sin PII); `getPaymentByCode` y `defaultAmount` eliminados | 6a1e3a3 |

## Log

- L1: "Implementa la Fase 6 del plan @docs/planificacion/04-plan-implementacion.md en una nueva rama con sus propios commits. También incluye en esa nueva rama los cambios o fixes que se hicieron en la sesión anterior para clonar la base de datos local a supabase. Hazme todas las preguntas que necesites."
- L2: Decisiones del usuario (4 preguntas): /banco-demo requiere sesión (cualquier rol); IN_PAYMENT_VALIDATION interno al webhook en una transacción; monto incorrecto → payment REJECTED histórico + matrícula a PENDING_PAYMENT + código nuevo (reintento); fixes de cloud solo se commitean, sin verificación contra el cloud real.
- L3: Slice: commit f501770 (fixes de cloud, 1636 líneas cambiadas) excede el slice de ~400 líneas por decisión explícita del usuario (incluir tal cual los cambios de la sesión anterior); la forma de entrega (push/PR) se decide al publicar.
- L4: T1 completado: rama `feat/f6-pagos` creada desde `main` (60659d1), fixes de cloud commiteados en f501770 (`feat(db): clone local stack data and auth to supabase cloud`).
- L5: T2+T3 (worker backend): migración `20261211183908_payment_retry_1n` (payment 1:N), `app/lib/pagos.ts` (normalizeTermCode/buildPaymentCode/ensureActivePayment con FOR UPDATE, verifyBancoSignature timing-safe, parseBancoWebhookPayload), `app/api/webhook/banco/route.ts` (500/401/400/404/409/422/200 + idempotencia). Worker reportó: unit 9/9, integración 50/50, tsc OK. Verificación propia del padre antes de commitear: `npm test` 104/104, `test:integration` 50/50, `tsc --noEmit` OK. Commits 4465d7e (T2) y 6f4e81e (T3).
- L6: T4–T6 inline (una unidad de comportamiento, UI del flujo de pago): `app/lib/pagos-queries.ts`, `/banco-demo` (página + server action que firma HMAC y POSTea por HTTP real + form cliente), `/tesoreria` (listado read-only con filtros), código de pago en `/estudiante/matricula` y `/registros/matricula` vía `EnrollmentDetail` con prop opcional `payment`.
- L7 (hallazgo del e2e, fix con test-first): el proxy de sesión redirigía `POST /api/webhook/banco` a `/login` — el banco no tiene sesión, el webhook era inalcanzable. RED: 2 tests nuevos en `access.test.ts` (webhook anónimo permitido + otras rutas API siguen protegidas). Bug secundario encontrado durante el GREEN: el prefijo `/api/webhook/` con barra final nunca matcheaba (el check agrega `${prefix}/` → `//`); corregido a `/api/webhook` siguiendo la convención de `AREA_BY_PREFIX`. Commit 3c679ef. **Risk: item 2** (guarda de acceso; mitigado con tests de frontera y HMAC fail-closed en la ruta).
- L8 (e2e punta a punta contra `npm run start` con `BANCO_WEBHOOK_SECRET` inline, S6): 11/11 PASS — guardas sin sesión (307 → `/login` en `/banco-demo` y `/tesoreria`), webhook sin firma 401, pago correcto confirma (payment VALIDATED + matrícula CONFIRMED + bankReference), reenvío idempotente (already_processed), monto incorrecto 422 con `nextPaymentCode`, BD tras rechazo `REJECTED,PENDING`, reintento confirma. Datos de prueba limpiados de la base de desarrollo. Commits de UI: 73b78fe.
- L9: T7 docs: README (estado F6, `BANCO_WEBHOOK_SECRET` en el setup, guía "Cómo revisar la Fase 6", próximos pasos F7) + desvío 6 en doc 01 §5 (reintento vs REJECTED terminal). `.env.example` no se pudo tocar (guard del harness sobre archivos sensibles): agregar `BANCO_WEBHOOK_SECRET="<secreto HMAC>"` a mano.
- L10: verificación final (T8): `npm test` 106/106, `npm run test:integration` 50/50, `npx tsc --noEmit` OK, `npm run build` OK, e2e 11/11 (L8). Assess del candidato: high (escalada item 2, security: webhook HMAC + cambio en la guarda de acceso); verificador independiente `gentle-ai-verify` → PASS global en los 6 puntos (RN-09, RN-10, RN-08/S9, guarda, UI, calidad de tests) con evidencia path:line.
- L11 (revisión nativa, RDD): corrida `review-960e343f512bf73f` (2 lentes: risk + reliability; refuter). **Correction_required** con 1 hallazgo CRITICAL determinista introducido: R3-002 — `scripts/db-push-cloud.mjs` truncaba y repoblab a `_prisma_migrations` desde el dump local; un local atrasado sobrescribía la historia de migraciones del cloud y el próximo `migrate deploy` fallaba en el DDL. **Corregido** en ac8bf8e (exclusión de `_prisma_migrations` del truncate y del dump con `--exclude-table-data`). No bloqueantes: R1-001 y R3-001 (raza concurrente del webhook) **refutados** por el provider refuter; R1-002 (Host header → destino del POST del banco demo), R3-003 (filtro `?ciclo=` sin tope de 64 bits), R3-004 (maxBuffer 1 MiB del pg_dump) quedan como follow-ups informativos.
- L12 (defecto del provider, sin resolver): el slot de captura del plan de corrección rechaza el binding que renderiza el propio STATUS con un mismatch de hash estable (recibido `ea5c79…`, esperado `29fd7a…`; verificado byte-exacto localmente en forma string y objeto, y descartada la sustitución del valor). El ciclo de corrección nativo quedó truncado: la autoridad queda en `correction_required` (no abandonada); el fix está commiteado como trabajo ordinario (ac8bf8e) con el hallazgo corroborado como evidencia. Pendiente de decisión del usuario: reportar el defecto al repo de gentle-ai y/o reintentar la revisión nativa más adelante.
- L13 (decisión del usuario + revisión nativa ronda 2): el usuario eligió reintentar la revisión sobre el candidato actual. Corrida `review-125be2bacd01051a` (risk + reliability + refuter) sobre el diff completo incluido ac8bf8e → **APPROVED, recibo quemado** (acknowledge-approved completado; delivery queda sujeto a política ordinaria del repo: revisión del usuario antes de push/PR). El hallazgo R3-002 de la ronda 1 quedó cubierto por el fix y bajó a WARNING informativo. Advisories no bloqueantes de esta ronda (follow-ups, no reabren la revisión): R1-001/R3-001 (raza concurrente del webhook) refutados por el provider refuter; R1-002 INFO (`/banco-demo?codigo=` muestra datos de pago a cualquier usuario logueado, códigos predecibles); R1-003 INFO (webhook bufferea el body entero antes de verificar HMAC — cap de tamaño sugerido); R3-002 INFO (maxBuffer 1 MiB de spawnSync en el pg_dump del sync cloud); R3-003 INFO (filtro `?ciclo=` sin tope de 64 bits → 500 posible).
- L14 (pedido del usuario): "Revisa R1-001, R1-002 y R1-003 en esta misma rama." T9/T10/T11 con test-first donde hubo RED observable: R1-001 — el test concurrente (10 rondas correcta+incorrecta sobre el mismo código) reprodujo el deadlock real (`40P01` en `tx.payment.update`) contra el código sin locks; con los locks payment → enrollment el test pasa y solo admite los dos estados finales consistentes. R1-003 — RED (400≠413) → cap de 4 KiB con 413 tanto por content-length como por stream, verificado además contra el server de producción (e2e 11/11 + 413 en curl). R1-002 — cambio de página sin RED (quitada la consulta `getPaymentByCode`, el prefill de monto y la sección de datos del estudiante). Verificación: `npm test` 106/106, `npm run test:integration` 54/54 (nuevo archivo webhook-hardening), `npx tsc --noEmit`, `npm run lint`, `npm run build`, e2e 11/11 + cap 413. Commits fc99fcb (R1-001+R1-003) y 6a1e3a3 (R1-002). Risk del webhook: item 4 (concurrency; además endurece item 2).
- L15 (revisión nativa ronda 3, pausada por decisión del usuario): assess sobre los commits nuevos (330 líneas, escalada item 4) → reviewDue true; corrida `review-9fc5ba1065718d56` (risk + reliability). El reviewer excedió DOS veces el límite del relay pi_host_relay (~930s por intento; en las rondas aprobadas el mismo modelo tardaba ~5 min — latencia externa del provider, no del candidato). El provider reofreció los slots por STATUS pero el usuario decidió **cerrar sin revisión nativa** para estos commits: el lineage queda pausado en `reviewing` (retomable con un STATUS + captura de los slots reofrecidos). Evidencia de respaldo: RED→GREEN del deadlock, 413 verificado en producción, e2e 11/11, y verificador independiente de los tres fixes (verdicto en L16).
- L16 (verificador independiente de los fixes de advisories): PASS global 4/4 — R1-001 (locks payment→enrollment en orden fijo antes de leer estado, re-lock de enrollment sin self-deadlock, test de 10 rondas que solo admite estados consistentes), R1-003 (cap 4 KiB antes de leer y antes de la firma, 413 por content-length y stream, firma sobre bytes exactos), R1-002 (sin lookup ni PII en /banco-demo, sin superficie muerta, la acción no toca la base), regresiones (idempotencia/422/401/400/404/409/500 fail-closed siguen cubiertos). Suites: 106/106 unit, 54/54 integración, tsc limpio. Cierre de la ronda de advisories: T9-T11 verificados; revisión nativa de estos commits dispensada por decisión explícita del usuario.
