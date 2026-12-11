---
version: 1
slug: "public-landing"
primary_target: "public-landing"
related_targets: ["app/page.tsx","app/login/page.tsx"]
---

# Brief: landing pública `/` + login

## Scope
`app/page.tsx`, `app/login/page.tsx`, `app/components/term-offer.tsx` (uso público).

## Mode
Operate público con vocación Persuade contenida: el visitante consulta la oferta académica del
ciclo vigente; el login es un acceso discreto, no el grito de la página.

## Audience / Job
Estudiante (o visitante) que quiere saber qué cursos y horarios ofrece la UNFV este ciclo antes
de matricularse; personal que entra a su área.

## Proof
La oferta pública real del ciclo vigente (secciones, docentes, vacantes libres, horarios) —
datos ficticios del seed, presentados como lo que son.

## Constraints
- «Solo consulta pública» (L4): la vista de oferta manda; el acceso al login es discreto.
- WCAG 2.2 AA; español neutro; tokens Sainsbury; sin imágenes de marca.

## Direction contract
THESIS: la universidad publica su oferta como un tablero oficial: el ciclo vigente, sus escuelas
y sus secciones legibles de inmediato; se niega al hero de marketing con claim vacío.
OWN-WORLD: banda naranja de 8px, wordmark UNFV, título display Arial sobre blanco, oferta en
tarjetas/tablas con bordes finos, resumen lateral #FEF5F0 con radio 12px; pie con nota de demo
académica.
STORY: el visitante ve qué ciclo está vigente, explora la oferta por escuela, entiende que puede
matricularse con cuenta institucional y entra al login solo cuando decide actuar.
FIRST VIEWPORT: banda + cabecera; título display-4 «Oferta académica» + subtítulo con ciclo y
fechas; controles de filtro por escuela y la primera escuela con secciones visibles sin scroll
excesivo.
FORM: mismo mundo que app-shell (Sainsbury sobre shadcn); seed: none (pinned) — L4 «Solo
consulta pública».
FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance".
