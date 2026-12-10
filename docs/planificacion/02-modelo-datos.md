# 02 — Modelo de datos

Postgres (Supabase) + Prisma. Identificadores en inglés; etiquetas de UI en español.
Mapea las 11 entidades de negocio del documento (§2.4.2) a 13 tablas.

## 1. Mapeo entidades → tablas

| Entidad de negocio (doc) | Tabla | Nota |
| --- | --- | --- |
| FACULTAD | `faculty` | |
| ESCUELA PROFESIONAL | `professional_school` | FK a facultad |
| PLAN DE ESTUDIOS | `curriculum` | FK a escuela |
| CURSO | `course` | FK a plan; prerrequisitos vía `course_prerequisite` |
| CICLO ACADÉMICO | `academic_term` | Incluye fechas de matrícula (RN-03) e importe (RN-08) |
| SECCIÓN | `section` | FK a curso y ciclo; docente y vacantes |
| HORARIO | `schedule_slot` | N slots por sección (día, hora inicio, hora fin) |
| ESTUDIANTE | `student` | FK a escuela y al usuario de auth |
| MATRÍCULA | `enrollment` | FK a estudiante y ciclo; estado del doc §2.4.4 |
| — (detalle) | `enrollment_item` | Secciones seleccionadas de una matrícula |
| PAGO | `payment` | Código de pago (RF-08) + resultado del webhook (RF-09) |
| — (usuarios) | `app_user` | Vínculo Supabase Auth ↔ rol del sistema (RF-12) |
| FICHA DE MATRÍCULA | *vista generada* | No se almacena (ver 01, desvío 4) |

## 2. Diagrama ER

```mermaid
erDiagram
    faculty ||--o{ professional_school : "ofrece"
    professional_school ||--o{ curriculum : "define"
    professional_school ||--o{ student : "matricula"
    curriculum ||--o{ course : "contiene"
    course ||--o{ course_prerequisite : "requiere"
    course ||--o{ section : "se dicta en"
    academic_term ||--o{ section : "habilita"
    academic_term ||--o{ enrollment : "abre"
    section ||--o{ schedule_slot : "tiene"
    section ||--o{ enrollment_item : "ocupa"
    student ||--o{ enrollment : "realiza"
    enrollment ||--o{ enrollment_item : "incluye"
    enrollment ||--o| payment : "genera"
    app_user ||--o| student : "es"

    faculty { bigint id PK
             string code
             string name }
    professional_school { bigint id PK
                         bigint faculty_id FK
                         string code
                         string name }
    curriculum { bigint id PK
                bigint school_id FK
                string code
                string name }
    course { bigint id PK
             bigint curriculum_id FK
             string code
             string name
             int credits
             int cycle_level }
    course_prerequisite { bigint course_id FK
                          bigint prerequisite_course_id FK }
    academic_term { bigint id PK
                   string code
                   date enrollment_start
                   date enrollment_end
                   decimal enrollment_fee
                   enum status }
    section { bigint id PK
              bigint course_id FK
              bigint term_id FK
              string code
              string teacher
              int total_slots }
    schedule_slot { bigint id PK
                   bigint section_id FK
                   int weekday
                   time start_time
                   time end_time }
    student { bigint id PK
              bigint user_id FK
              bigint school_id FK
              string student_code
              string first_name
              string last_name
              enum status }
    enrollment { bigint id PK
                 bigint student_id FK
                 bigint term_id FK
                 string code
                 enum status
                 decimal amount }
    enrollment_item { bigint id PK
                      bigint enrollment_id FK
                      bigint section_id FK }
    payment { bigint id PK
              bigint enrollment_id FK
              string payment_code
              decimal amount
              enum status
              string bank_reference }
    app_user { bigint id PK
               uuid auth_user_id
               string email
               enum role
               bool active }
```

## 3. Enums

```text
// enrollment.status — estados del documento §2.4.4
PENDING_PAYMENT        // PENDIENTE DE PAGO
IN_PAYMENT_VALIDATION  // EN VALIDACIÓN DE PAGO
CONFIRMED              // CONFIRMADA
REJECTED               // RECHAZADA

payment.status: PENDING | VALIDATED | REJECTED
app_user.role:  STUDENT | REGISTRAR | ACADEMIC | TREASURY | ADMIN
student.status: ENABLED | DISABLED            // RN-04
academic_term.status: PLANNED | OPEN | CLOSED  // RN-03 se valida con fechas + status
```

## 4. Reglas de negocio → implementación

- **RN-03 periodo:** `enrollment_start <= hoy <= enrollment_end` Y `term.status = OPEN`.
- **RN-05 prerrequisitos:** para cada curso seleccionado, todos sus `course_prerequisite`
  deben existir en `enrollment_item` de matrículas `CONFIRMED` del mismo estudiante en
  ciclos anteriores. Si el curso no tiene prerrequisitos, pasa.
- **RN-06 vacantes (concurrency):** la matrícula se registra en **una transacción** que por
  cada sección hace `SELECT ... FOR UPDATE` sobre la fila de sección y cuenta ítems de
  matrículas activas (`PENDING_PAYMENT`, `IN_PAYMENT_VALIDATION`, `CONFIRMED`) contra
  `total_slots`. Si no hay vacante → rollback y error. La vacante se **reserva** al registrar
  la matrícula y se libera solo si la matrícula pasa a `REJECTED`.
  *Decisión documentada: una matrícula pendiente de pago ocupa vacante; el doc no define
  liberación por vencimiento.*
- **RN-07 cruces:** dos `schedule_slot` se solapan si `weekday` coincide Y
  `start < otherEnd AND otherStart < end`. Se valida entre todas las secciones del carrito
  del estudiante (y contra nada más: el doc solo prohíbe cruces dentro de la propia matrícula).
- **RN-08 importe:** `enrollment.amount` copia `academic_term.enrollment_fee` al registrarse.
- **RN-09/10 confirmación:** el webhook valida firma HMAC, monto y estado; marca
  `payment.status = VALIDATED` y `enrollment.status = CONFIRMED` en la misma transacción.
- **Código de pago (RF-08):** `payment.payment_code` derivado de `student_code + term.code`
  (ej. `UNFV-20261-20230045`), único por matrícula y ciclo.
- **Unicidad:** un estudiante tiene **una matrícula por ciclo** (`unique(student_id, term_id)`)
  y no puede tomar dos secciones del mismo curso (`unique(enrollment_id, course_id)` vía lógica
  en `enrollment_item`, ya que el curso no es columna directa).

## 5. Índices mínimos

- `section(term_id)` y `section(course_id)` — consulta de oferta por ciclo.
- `schedule_slot(section_id)`.
- `enrollment(student_id, term_id)` unique.
- `payment(payment_code)` unique.
- `app_user(auth_user_id)` unique.

## 6. Semilla (seed) para la demo

Datos ficticios inspirados en la UNFV: ~3 facultades, ~6 escuelas, 2 planes de ejemplo
(Ing. de Sistemas, Administración), ~30 cursos con prerrequisitos reales entre ellos,
1 ciclo `2026-I` abierto (fechas vigentes, importe S/ 350), ~20 secciones con horarios sin
cruces internos, ~10 estudiantes de prueba y 1 usuario por cada rol
(admin@demo, academico@demo, registros@demo, tesoreria@demo, estudiante@demo).
