# 01 — Alcance y decisiones

## 1. Contexto

Sistema de registro de matrículas para la Universidad Nacional Federico Villarreal (UNFV),
según el análisis y diseño UML del documento base (`docs/uml-sistema-matriculas-unfv.rtf`).
El sistema centraliza: registro de estudiantes, oferta académica, matrícula con validaciones,
pagos con validación automática, consulta de estado y gestión de usuarios/roles.

**Propósito del despliegue:** demo académica del curso Análisis y Diseño de Sistemas OO (IDAT),
desplegada en Vercel con datos de prueba ficticios. No procesa datos personales reales ni dinero.

## 2. Actores y roles

| Actor del documento | Rol en el sistema | Responsabilidad |
| --- | --- | --- |
| Estudiante | `STUDENT` | Consulta oferta, selecciona cursos, se matricula, paga, consulta estado |
| Personal administrativo | `REGISTRAR` | Registra/actualiza estudiantes y matrículas presenciales |
| Responsable académico | `ACADEMIC` | Gestiona facultades, escuelas, planes, cursos, secciones, horarios, vacantes |
| Personal de Tesorería | `TREASURY` | Supervisa pagos y transacciones (no confirma a mano, RN: validación automática) |
| Administrador del sistema | `ADMIN` | Gestiona usuarios, roles y accesos |
| Entidad bancaria | — | Actor externo; se simula con el "banco demo" (webhook) |

## 3. Alcance funcional (12 RF del documento)

| RF | Requerimiento | Módulo |
| --- | --- | --- |
| RF-01 | Autenticación de usuarios | Auth |
| RF-02 | Registro de estudiantes | Estudiantes |
| RF-03 | Actualización de estudiantes | Estudiantes |
| RF-04 | Gestión de oferta académica | Oferta académica |
| RF-05 | Consulta de cursos y horarios | Oferta académica |
| RF-06 | Registro de matrícula | Matrícula |
| RF-07 | Validación de matrícula | Matrícula |
| RF-08 | Generación de código de pago | Pagos |
| RF-09 | Validación automática de pagos | Pagos (banco demo + webhook) |
| RF-10 | Actualización del estado de matrícula | Pagos |
| RF-11 | Consulta del estado de matrícula | Estado / ficha |
| RF-12 | Gestión de usuarios y roles | Administración |

Requerimientos no funcionales relevantes (RNF-01 seguridad, RNF-02 rendimiento, RNF-03
disponibilidad, RNF-08 confiabilidad, RNF-10 respaldo) quedan cubiertos por: HTTPS automático
de Vercel, Postgres administrado con respaldos de Supabase, validación server-side de todas
las reglas de negocio y transacciones para integridad.

## 4. Decisiones de planificación (confirmadas)

| # | Decisión | Elección | Justificación |
| --- | --- | --- | --- |
| D1 | Base de datos | **Supabase (Postgres)** | Postgres administrado con capa gratuita, conexión serverless (pooler), respaldos; el modelo del UML es fuertemente relacional (FKs, prerrequisitos, vacantes) y mapea natural a SQL. MySQL serverless en Vercel es torpe y sin ventajas. |
| D2 | Acceso a datos | **Prisma** | Schema declarativo, migraciones versionadas, tipos TS generados y Prisma Studio para inspeccionar datos; documentación serverless sólida. |
| D3 | Autenticación | **Supabase Auth** | Credenciales gestionadas, JWT y recuperación de contraseña sin código propio; la autorización por rol se resuelve en la capa de aplicación. |
| D4 | Pagos | **Webhook simulado** | El documento exige validación automática vía entidad bancaria (RF-09, RN-09); sin cuenta comercial real, se implementa un "banco demo" que dispara un webhook firmado (HMAC) que reproduce fielmente el flujo del proceso. |
| D5 | Alcance | **Sistema completo** | Los 6 módulos y 12 RF del documento. |
| D6 | Propósito | **Demo académica** | Datos ficticios, rigor de seguridad proporcional (ver riesgos en 03). |

## 5. Desvíos respecto al documento original (y por qué)

1. **MySQL → Postgres (Supabase)** (RS-05). El doc se escribió para un despliegue tradicional;
   Vercel es serverless y la integración natural es Postgres administrado. El modelo relacional
   se conserva íntegro; solo cambia el motor (y gana: respaldos y pooler incluidos).
2. **Node.js + React por separado → Next.js fullstack** (RS-06/RS-07). El repo ya es Next.js 16
   (App Router): React 19 en el cliente/servidor y la lógica de servidor en Route Handlers y
   Server Actions de Node. Se cumple el espíritu (React + Node) con un solo despliegue.
3. **Entidad bancaria → banco demo.** Se mantiene el flujo exacto del documento (código de pago,
   transacción, validación automática, estados), simulado dentro de la app.
4. **Ficha de matrícula → vista imprimible generada al vuelo.** No se almacena como tabla:
   se genera desde la matrícula confirmada (vista optimizada para impresión/PDF del navegador).
5. **Prerrequisitos (RN-05) sin historia académica.** El documento no define entidad de notas ni
   cursos aprobados. Decisión: los prerrequisitos se validan contra las matrículas CONFIRMADAS
   de ciclos anteriores del estudiante (proxy de "curso llevado"). Es un gap del análisis original
   que se documenta aquí para no inventar entidades nuevas fuera del alcance.
6. **Monto incorrecto → reintento (no rechazo terminal).** El documento define que la matrícula
   pasa a `REJECTED` cuando el pago no se valida (RN-10). Decisión F6: un pago con monto
   incorrecto marca solo ese intento `payment.status = REJECTED` (histórico), devuelve la
   matrícula a `PENDING_PAYMENT` y genera un código de pago nuevo para reintentar. Consecuencia:
   el estado de matrícula `REJECTED` queda fuera del alcance del flujo de pagos (no hay transición
   que lo alcance); sigue existiendo en el modelo para futuras reglas. Motivo: amabilidad de la
   demo — sin reintento, un pago fallido bloquearía el ciclo del estudiante de forma terminal
   (la unicidad `student_id + term_id` impediría re-matricularse).

## 6. Reglas de negocio a implementar (RN-01..RN-10)

| RN | Regla | Dónde se valida |
| --- | --- | --- |
| RN-01 | Estudiante registrado | Server action de matrícula |
| RN-02 | Pertenencia a escuela + plan | Registro de estudiante (obligatorio) |
| RN-03 | Periodo de matrícula habilitado | Fechas del ciclo académico |
| RN-04 | Estudiante habilitado | Flag de estado del estudiante |
| RN-05 | Prerrequisitos cumplidos | Matrículas confirmadas previas (ver desvío 5) |
| RN-06 | Vacantes disponibles | Transacción con bloqueo de fila (ver 02, §conurrencia) |
| RN-07 | Sin cruces de horario | Chequeo de solapamiento de horarios de secciones |
| RN-08 | Importe fijo del ciclo | Monto definido en el ciclo académico |
| RN-09 | Validación automática del pago | Webhook del banco demo (HMAC) |
| RN-10 | Confirmación solo con pago validado | Transición de estado en el webhook |

## 7. Fuera de alcance

- Integración bancaria real (Culqi/Niubiz/u otra) y procesamiento de dinero.
- Datos personales reales de estudiantes (demo con datos ficticios).
- Historia académica completa, notas, promedios ponderados.
- Módulos no listados en los 12 RF del documento.
