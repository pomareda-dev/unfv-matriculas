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
- [ ] T3 | S2, S3, S4 | Rediseño de layout raíz + navegación por rol + landing pública en `/` | commit: —
- [ ] T4 | S3, S4 | Rediseño de las áreas por rol: login, estudiante (oferta, matrícula, dashboard, ficha), académico, admin, registros, tesorería, banco-demo | commit: —
- [ ] T5 | S5 | Pasada de español neutro: textos visibles, mensajes de error, comentarios y documentación (README + docs/) | commit: —
- [ ] T6 | S2 | Chequeo responsive (breakpoints del design system) y accesibilidad básica de las vistas rediseñadas | commit: —
- [ ] T7 | S2, S6 | Migraciones + seed en Supabase prod (credenciales del usuario; `db:push:cloud`/`db:seed:cloud`) | commit: scripts/docs si cambian
- [ ] T8 | S2, S6 | Env vars en Vercel + deploy con credenciales del usuario | commit: docs del deploy
- [ ] T9 | S2 | Smoke test del flujo completo (login → oferta → matrícula → pago → confirmación → ficha) contra la URL de Vercel | commit: —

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
