---
version: 1
slug: "app-shell"
primary_target: "app-shell"
related_targets: ["app/components/area-shell.tsx"]
---

# Brief: app-shell + áreas por rol

## Scope
`app/components/area-shell.tsx`, layouts de las cinco áreas por rol, dashboards y páginas internas de
`estudiante/`, `academico/`, `admin/`, `registros/`, `tesoreria/`, `banco-demo/`.

## Mode
Operate. El visitante completa tareas de gestión académica: CRUDs densos, formularios
server-side, tablas de datos, estados de matrícula y pagos.

## Audience / Job
Personal por rol (REGISTRAR, ACADEMIC, TREASURY, ADMIN) y estudiantes (STUDENT): necesitan
escanear listas, completar formularios y confirmar acciones con mensajes de regla claros.

## Proof
Flujos reales ya implementados (F1–F7): validaciones RN-01..RN-10 con mensajes en español
neutro; estados honestos de matrícula y pago.

## Constraints
- Ficha imprimible (`/estudiante/ficha`): contrato `print:` se conserva (header/botones
  ocultos en impresión, fondo blanco, sin cortes de fila).
- WCAG 2.2 AA; foco 3px #135CA3; objetivos táctiles 48px en acciones primarias.
- Patrón vigente: página server + form cliente con `useActionState`; no introducir una segunda
  capa de validación cliente duplicando la server-side.
- Español neutro en todo texto visible.

## Direction contract
THESIS: una herramienta de gestión universitaria que se lee como papel oficial digitalizado:
superficies blancas, jerarquía Arial, tablas densas con bordes finos y acciones naranjas de 48px;
se niega al look SaaS genérico de tarjetas redondeadas con sombras suaves.
OWN-WORLD: banda superior naranja de 8px, wordmark textual UNFV, monochrome #262626 sobre blanco,
controles de 2px de radio, resúmenes sobre #FEF5F0 con radio 12px, estados con superficies
semánticas (éxito #E6F4ED/#246127) y etiquetas textuales, nunca solo color.
STORY: el usuario entra a su área, escanea su tarea del día en el dashboard, entra a un CRUD o
flujo, completa la acción y recibe confirmación o un mensaje de regla que nombra el problema y
su recuperación.
FIRST VIEWPORT: banda naranja + cabecera con wordmark y área activa; título de página con
jerarquía display; tabla o tarjetas de acción inmediatas debajo, sin hero decorativo.
FORM: shadcn base-lyra restilado con tokens Sainsbury; seed: none (pinned) — «utiliza el Design
System de Sainsbury en @docs/DESIGN.md» + «rediseño completo de la interfaz usando shadcn».
FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance".

## Open decisions
Ninguna abierta: identidad (wordmark UNFV), landing (solo consulta pública) y accesibilidad
(WCAG 2.2 AA) confirmadas por el usuario (odd/tasks/f8-despliegue-pulido.md, L4).
