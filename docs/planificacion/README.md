# Planificación — Sistema de Registro de Matrículas UNFV

Planificación derivada del documento UML `docs/uml-sistema-matriculas-unfv.rtf`
(Evaluación Preliminar — Análisis y Diseño de Sistemas Orientado a Objetos, IDAT, 2026)
adaptada para su implementación y despliegue en Vercel.

## Decisiones clave

| Decisión | Elección |
| --- | --- |
| Base de datos | Supabase (Postgres administrado) |
| Acceso a datos | Prisma ORM |
| Autenticación | Supabase Auth (email/contraseña) + roles en aplicación |
| Pagos (RF-09) | Webhook simulado — "banco demo" dentro de la app |
| Alcance | Sistema completo: los 6 módulos / 12 RF del documento |
| Propósito | Demo académica desplegada, con datos de prueba ficticios |
| Stack | Next.js 16 (App Router) + React 19 + TypeScript + Tailwind 4 |

## Documentos

1. [`01-alcance-y-decisiones.md`](./01-alcance-y-decisiones.md) — alcance, decisiones justificadas y desvíos respecto al documento original.
2. [`02-modelo-datos.md`](./02-modelo-datos.md) — modelo de datos propuesto (tablas, relaciones, reglas de negocio, diagrama ER).
3. [`03-arquitectura-y-despliegue.md`](./03-arquitectura-y-despliegue.md) — arquitectura, autenticación, webhook del banco demo y despliegue en Vercel.
4. [`04-plan-implementacion.md`](./04-plan-implementacion.md) — fases de implementación, entregables, riesgos y criterios de aceptación.

> Nota: el stack del documento original (Node.js + React + MySQL, RS-05/RS-07) se adapta a
> Next.js fullstack + Postgres por el objetivo de desplegar en Vercel (serverless).
> Ver justificación en el documento 01.
