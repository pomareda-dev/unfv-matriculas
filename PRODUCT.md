# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Primarios (demo con datos ficticios): estudiantes de la UNFV (rol `STUDENT`) que consultan la
  oferta, se matriculan, pagan y siguen su estado; personal administrativo (`REGISTRAR`);
  responsables académicos (`ACADEMIC`); tesorería (`TREASURY`); administradores (`ADMIN`).
- Secundarios confirmados: docente y revisores del curso que evalúan la demo recorriendo el flujo
  completo con los 5 usuarios de prueba (uno por rol) y el banco demo.
- Actor externo simulado: entidad bancaria (banco demo + webhook HMAC), sin UI de rol.

## Product Purpose

Sistema de registro de matrículas de la Universidad Nacional Federico Villarreal (UNFV):
centraliza registro de estudiantes, oferta académica, matrícula con validaciones (RN-01..RN-10),
pagos con validación automática y consulta de estado/ficha imprimible. Es una **demo académica**
del curso Análisis y Diseño de Sistemas OO (IDAT): datos ficticios, sin dinero real ni datos
personales reales. El éxito es que los 12 RF funcionen de punta a punta en la demo pública
desplegada (criterios de aceptación de `docs/planificacion/04-plan-implementacion.md`).

## Positioning

Reproduce con rigor de producción el flujo académico-bancario completo (login → oferta →
matrícula validada → código de pago → banco simulado → webhook firmado → confirmación → ficha)
sin procesar dinero ni datos reales; la validación automática del pago está fielmente simulada.

## Operating Context

Demo desplegada en Vercel con base de datos Supabase (Postgres). Flujos por rol guardados por
ruta; matrícula presencial por `REGISTRAR` sigue el mismo flujo que el estudiante. La ficha de
matrícula confirmada se imprime desde el navegador (vista optimizada para impresión/PDF).

## Capabilities and Constraints

- 12 RF: auth, registro/actualización de estudiantes, gestión y consulta de oferta, matrícula con
  validaciones, código de pago, validación automática (webhook HMAC), estados de matrícula,
  consulta de estado/ficha, gestión de usuarios y roles.
- Estados de matrícula observables: `PENDING_PAYMENT → IN_PAYMENT_VALIDATION → CONFIRMED`
  (el reintento por monto incorrecto devuelve a `PENDING_PAYMENT`; `REJECTED` existe en el modelo
  pero no es alcanzable en el flujo de la demo).
- Fuera de alcance: integración bancaria real, datos personales reales, historia académica
  completa (notas/promedios).
- Terminología del dominio: facultad, escuela, plan, curso, sección, ciclo, vacante, prerrequisito,
  código de pago.

## Brand Commitments

- Presentación de identidad confirmada: wordmark textual «UNFV» (Universidad Nacional Federico
  Villarreal), sin logotipo oficial.
- Sistema visual fijado por el usuario: Design System Sainsbury's (`docs/DESIGN.md`) sobre
  shadcn/ui; naranja solo como relleno con texto oscuro, foco visible azul `#135CA3`.
- Voz de textos: español neutro (sin voseo ni regionalismos), confirmado por el usuario.

## Evidence on Hand

- Planificación completa: `docs/planificacion/01..04` (alcance, modelo de datos, arquitectura,
  plan de fases) y documento base UML (`docs/uml-sistema-matriculas-unfv.rtf`).
- Seed con datos ficticios: 5 usuarios demo (uno por rol), oferta académica de ejemplo.
- Referencia visual: `docs/DESIGN.md` (paleta, tokens, tipografía y componentes de Sainsbury's).

## Product Principles

1. La regla de negocio se valida en el servidor, siempre (RN-01..RN-10 server-side); la UI nunca
   es la fuente de verdad.
2. Cada rol ve y ejecuta solo lo que le corresponde.
3. Los cuatro estados de matrícula son observables y honestos en la UI; nada simula éxito.
4. La demo es amable: un pago fallido reintenta, no bloquea el ciclo del estudiante.
5. Todo texto visible en español neutro y legible por cualquier hispanohablante.

## Accessibility & Inclusion

Objetivo confirmado por el usuario: WCAG 2.2 AA (contraste, foco visible, navegación por teclado,
HTML semántico) para toda la interfaz rediseñada.
