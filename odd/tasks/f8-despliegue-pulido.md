# F8 — Despliegue y pulido

Feature: cierre del plan (fase 8) sobre la rama `feat/f8-despliegue-pulido`: rediseño completo
de UI con shadcn + el Design System de Sainsbury (`docs/DESIGN.md`), textos en español neutro
en toda la superficie, y despliegue a Supabase prod + Vercel con smoke test final.

## Specs

- S1: «Quiero implementar la Fase 8 en una nueva rama y con sus respectivos commits» — rama
  `feat/f8-despliegue-pulido` con commits por unidad de trabajo; sin push ni PR (decisión L2).
- S2: Pasos de Fase 8 del plan `docs/planificacion/04-plan-implementacion.md`, verbatim:
  «Migraciones + seed en Supabase prod; env vars en Vercel; deploy.»
  «Landing pública, mensajes de error en español, chequeo responsive.»
  «Recorrido de humo (smoke test) del flujo completo en la URL de Vercel.»
  «Entrega: demo pública con datos ficticios.»
- S3: «incluyendo el rediseño completo de la interfaz de usuario usando shadcn y los skills
  necesarios como impeccable» — toda la UI existente (login, landing, áreas por rol,
  banco-demo, tesorería, ficha) migra a componentes shadcn con calidad de UX revisada.
- S4: «utiliza el Design System de Sainsbury en @docs/DESIGN.md» — paleta, tokens de tamaño,
  tipografía (Arial), radios y foco de `docs/DESIGN.md` como tokens base; naranja solo como
  relleno con texto oscuro, nunca texto naranja pequeño sobre blanco.
- S5: «corrige todos los textos a un español neutro» + decisión L2 «Todo en español»: textos
  visibles, comentarios de código y documentación de proyecto (README, docs/) en español
  neutro (ni voseo ni regionalismos).
- S6: Decisión L2: el usuario ejecutará conmigo el deploy — yo corro migraciones, deploy y
  smoke test con las credenciales que provea el usuario al llegar a ese paso.

## Tasks

- [x] T1 | S1 | Commit base en la rama: `docs/DESIGN.md` (sin trackear) y `skills-lock.json` (modificado) | commit: 51a296e
- [x] T2 | S3, S4 | Inicializar shadcn (base-lyra, 16 componentes) + tokens Sainsbury (paleta,
  radios 2/12px, breakpoints 576/768/992/1200, Arial, foco 3px #135CA3, escala tipográfica,
  hover/pressed del naranja, success, plum) en `globals.css` + cva de componentes restilados
  (controles 48px) | commit: 1a186fc
- [x] T3 | S2, S3, S4 | Rediseño de layout raíz + navegación por rol (AreaShell con banda
  naranja 8px, wordmark UNFV, badges) + landing pública «solo consulta pública» + login con
  shadcn + TermOffer compartido + `scripts/check-responsive.mjs` (Playwright, breakpoints del
  DS) | commit: ee25d32
- [x] T4 | S3, S4 | Rediseño de las áreas por rol por 3 workers con superficies disjuntas:
  W1 académico → ea50d1f · W2 registros/admin/tesorería/banco-demo → 855514e · W3
  estudiante+compartidos → 405c590 · fix SSR NativeSelect + role label → 8e78c06
- [x] T5 | S5 | Pasada de español neutro: textos visibles (por superficie W1/W2/W3), README/docs
  y lib/scripts (8e78c06), comentarios del académico (7a0805b). Suite 127/127 verde.
- [x] T6 | S2 | Chequeo responsive por rol (scripts/check-responsive.mjs, 375/1440px, sin
  desbordes ni errores de consola en los 5 roles) + detector impeccable sin hallazgos. La ficha
  se verifica en T9 por diseño (404 sin matrícula CONFIRMED).
- [x] T7 | S2, S6 | Migraciones + seed en Supabase prod: `db:push:cloud` (esquema + datos de
  public) + `db:seed:cloud` (15 usuarios demo relinkeados) — ejecutados con las credenciales
  del usuario | commit: scripts ya existentes
- [x] T8 | S2, S6 | Env vars en Vercel (cargadas a mano por el usuario; 5 vars verificadas con
  `vercel env ls`) + `vercel deploy --prod` → **https://unfv-matriculas.vercel.app** |
  revisión nativa del slice auth aprobada + advisories en 1d6653c (ver L6)
- L6 (disposición RDD del rango F8): el candidato completo (141 paths, ~32k líneas) excede el
  presupuesto de contexto del revisor nativo (stop terminal `lens_context_budget_exceeded`,
  targets e7b4a866… y el previo; la continuación sancionada es trozar). Slice con la señal de
  riesgo (auth/login/shell, commit ee25d32 en worktree propio): **revisión nativa aprobada**
  (lineage review-0b8153adaa83e485, 3 lentes, 7 advisories → aplicados en 1d6653c). Delta
  restante (base ee25d32 → HEAD: rediseños W1/W2/W3, comentarios, docs, fixes): assess nativo
  **riesgo medio, reviewDue false (under_budget)** — sin revisión debida; cubierto por suite
  127/127, TSC, chequeo responsive por rol (6 anchos del DS) y detector impeccable limpio.
  Delta final (58762aa → deb4582: registro L6 + smoke-test.mjs + README): assess nativo riesgo
  **medio, reviewDue false (under_budget)**; el smoke script se verificó ejecutándolo 8/8 verde
  contra la URL de producción. Cadena de disposiciones completa para todos los commits de la
  rama.
- [x] T9 | S2 | Smoke test del flujo completo contra la URL de Vercel
  (`scripts/smoke-test.mjs`): 8/8 verde — login (student08@demo) → oferta → 2 secciones →
  confirmación → código `UNFV-20261-20230008` · S/ 350.00 → banco demo → webhook → CONFIRMED →
  ficha imprimible | commit: smoke-test.mjs en este slice

## Log

- L1 (solicitud original, verbatim): «Quiero implementar la Fase 8 en una nueva rama y con sus
  respectivos commits, pero incluyendo el rediseño completo de la interfaz de usuario usando
  shadcn y los skills necesarios como impeccable. Y utiliza el Design System de Sainsbury en
  @docs/DESIGN.md . También corrige todos los textos a un español neutro. Por último sigue todos
  los pasos de la fase 8 del plan @docs/planificacion/04-plan-implementacion.md . Hazme todas
  las preguntas necesarias.»
- L2 (decisiones del usuario tras las preguntas): deploy: «Yo ejecuto el deploy» (el usuario
  provee credenciales y yo ejecuto migraciones, deploy y smoke test); remoto: «Solo commits
  locales» (sin push ni PR); español: «Todo en español» (textos visibles + comentarios +
  documentación de proyecto, en español neutro); archivos sueltos: «Commitear en la rama»
  (`docs/DESIGN.md` y `skills-lock.json` entran al primer commit de la rama).
- L4 (entrevista PRODUCT.md, requisitos de impeccable antes del rediseño): identidad → «Wordmark
  textual UNFV» (sin logotipo oficial); landing pública → «Solo consulta pública» (la vista de
  oferta del F4 manda, con acceso discreto al login); accesibilidad → «WCAG 2.2 AA».
  `PRODUCT.md` escrito en la raíz con estos hechos confirmados.
- L3 (límite de slice): los commits 51a296e + 0f9d6b1 suman 739 líneas, por encima del
  slice de ~400: 632 son la referencia de diseño (`docs/DESIGN.md`, documento importado, no
  código) y 55 el lockfile de skills; se registra como límite deliberado del slice de
  preparación. El delivery shape al publicar se decide con el usuario (L2: sin push).
- L5 (límite de slice 2): el commit 1a186fc (T2) suma ~2.6k líneas authored, casi todo
  generado (package-lock, 16 componentes shadcn, CSS de tokens); authored deliberado
  ≈140 líneas (globals.css, layout.tsx, ediciones cva). Slice de infraestructura, no de lógica.
