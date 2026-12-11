-- F2 / T7 — Seed de oferta académica (S3): datos ficticios inspirados en la UNFV.
--
-- Se ejecuta con el CLI de Prisma, que toma la URL del datasource desde
-- prisma7.config.ts:
--   npx prisma db execute --file scripts/seed-academic.sql
-- o como parte de `npm run db:seed` (scripts/seed.mjs lo lanza después de los
-- usuarios demo).
--
-- Idempotencia:
--   * faculty, professional_school, curriculum, course y academic_term se
--     actualizan con ON CONFLICT (code) DO UPDATE (upsert por código).
--   * course_prerequisite usa ON CONFLICT DO NOTHING (PK compuesta).
--   * section y schedule_slot no tienen clave única (curso, ciclo, código), así
--     que se recrean: se borran las filas del ciclo sembrado y se reinsertan.
--     El borrado falla ruidosamente (FK RESTRICT) si ya existen enrollment_item,
--     por lo que este seed nunca destruye matrículas.
--
-- Los ids se resuelven por código con subselects; no hay ids fijos.

BEGIN;

-- ── Facultades ─────────────────────────────────────────────────────
INSERT INTO "faculty" ("code", "name")
VALUES
  ('FI',  'Facultad de Ingeniería'),
  ('FCE', 'Facultad de Ciencias Económicas'),
  ('FCS', 'Facultad de Ciencias Sociales')
ON CONFLICT ("code") DO UPDATE
SET "name" = EXCLUDED."name";

-- ── Escuelas profesionales ─────────────────────────────────────────
INSERT INTO "professional_school" ("facultyId", "code", "name")
SELECT f."id", v."code", v."name"
FROM (
  VALUES
    ('IS',  'Ingeniería de Sistemas',        'FI'),
    ('II',  'Ingeniería Industrial',         'FI'),
    ('ADM', 'Administración',                'FCE'),
    ('CON', 'Contabilidad',                  'FCE'),
    ('SOC', 'Sociología',                    'FCS'),
    ('COM', 'Comunicación',                  'FCS')
) AS v ("code", "name", "faculty_code")
JOIN "faculty" f ON f."code" = v."faculty_code"
ON CONFLICT ("code") DO UPDATE
SET "facultyId" = EXCLUDED."facultyId",
    "name" = EXCLUDED."name";

-- ── Planes de estudio ──────────────────────────────────────────────
INSERT INTO "curriculum" ("schoolId", "code", "name")
SELECT s."id", v."code", v."name"
FROM (
  VALUES
    ('IS-2020',  'Plan IS-2020',  'IS'),
    ('ADM-2020', 'Plan ADM-2020', 'ADM')
) AS v ("code", "name", "school_code")
JOIN "professional_school" s ON s."code" = v."school_code"
ON CONFLICT ("code") DO UPDATE
SET "schoolId" = EXCLUDED."schoolId",
    "name" = EXCLUDED."name";

-- ── Cursos (30: 16 de Ingeniería de Sistemas, 14 de Administración) ──
INSERT INTO "course" ("curriculumId", "code", "name", "credits", "cycleLevel")
SELECT c."id", v."code", v."name", v."credits", v."cycle_level"
FROM (
  VALUES
    -- Plan IS-2020
    ('IS101', 'Introducción a la Programación',       4, 1,  'IS-2020'),
    ('MA101', 'Cálculo I',                            4, 1,  'IS-2020'),
    ('HU101', 'Comunicación y Redacción',             3, 1,  'IS-2020'),
    ('IS102', 'Matemática Discreta',                  4, 2,  'IS-2020'),
    ('IS202', 'Álgebra Lineal',                       3, 2,  'IS-2020'),
    ('IS201', 'Estructuras de Datos',                 4, 3,  'IS-2020'),
    ('MA201', 'Cálculo II',                           4, 3,  'IS-2020'),
    ('IS301', 'Base de Datos I',                      4, 4,  'IS-2020'),
    ('IS302', 'Arquitectura de Computadoras',         3, 4,  'IS-2020'),
    ('IS401', 'Base de Datos II',                     4, 5,  'IS-2020'),
    ('IS402', 'Sistemas Operativos',                  4, 5,  'IS-2020'),
    ('IS403', 'Ingeniería de Software I',             4, 6,  'IS-2020'),
    ('IS501', 'Redes de Computadoras',                4, 7,  'IS-2020'),
    ('IS601', 'Ingeniería de Software II',            4, 8,  'IS-2020'),
    ('IS701', 'Gestión de Proyectos de TI',           3, 9,  'IS-2020'),
    ('IS801', 'Proyecto de Tesis',                    3, 10, 'IS-2020'),
    -- Plan ADM-2020
    ('AD101', 'Fundamentos de Administración',        4, 1,  'ADM-2020'),
    ('AD102', 'Matemática Aplicada a la Gestión',     3, 1,  'ADM-2020'),
    ('AD103', 'Economía General',                     4, 1,  'ADM-2020'),
    ('AD104', 'Contabilidad General',                 4, 2,  'ADM-2020'),
    ('AD105', 'Administración de Recursos Humanos',   3, 3,  'ADM-2020'),
    ('AD106', 'Estadística para la Gestión',          4, 3,  'ADM-2020'),
    ('AD201', 'Costos y Presupuestos',                4, 4,  'ADM-2020'),
    ('AD202', 'Comportamiento Organizacional',        3, 4,  'ADM-2020'),
    ('AD301', 'Finanzas Corporativas',                4, 5,  'ADM-2020'),
    ('AD302', 'Investigación de Mercados',            4, 5,  'ADM-2020'),
    ('AD401', 'Marketing Estratégico',                4, 6,  'ADM-2020'),
    ('AD402', 'Gestión de Operaciones',               4, 6,  'ADM-2020'),
    ('AD501', 'Planeamiento Estratégico',             4, 7,  'ADM-2020'),
    ('AD502', 'Taller de Tesis en Administración',    3, 8,  'ADM-2020')
) AS v ("code", "name", "credits", "cycle_level", "curriculum_code")
JOIN "curriculum" c ON c."code" = v."curriculum_code"
ON CONFLICT ("code") DO UPDATE
SET "curriculumId" = EXCLUDED."curriculumId",
    "name" = EXCLUDED."name",
    "credits" = EXCLUDED."credits",
    "cycleLevel" = EXCLUDED."cycleLevel";

-- ── Prerrequisitos (cadenas dentro de cada plan) ────────────────────
INSERT INTO "course_prerequisite" ("courseId", "prerequisiteCourseId")
SELECT c."id", p."id"
FROM (
  VALUES
    -- Plan IS-2020
    ('IS201', 'IS101'),
    ('IS202', 'IS102'),
    ('IS301', 'IS201'),
    ('IS302', 'IS102'),
    ('MA201', 'MA101'),
    ('IS401', 'IS301'),
    ('IS402', 'IS302'),
    ('IS403', 'IS301'),
    ('IS501', 'IS402'),
    ('IS601', 'IS403'),
    ('IS701', 'IS601'),
    ('IS801', 'IS701'),
    -- Plan ADM-2020
    ('AD104', 'AD103'),
    ('AD105', 'AD101'),
    ('AD106', 'AD102'),
    ('AD201', 'AD104'),
    ('AD202', 'AD105'),
    ('AD301', 'AD201'),
    ('AD302', 'AD105'),
    ('AD401', 'AD302'),
    ('AD402', 'AD106'),
    ('AD501', 'AD301'),
    ('AD502', 'AD501')
) AS v ("course_code", "prerequisite_code")
JOIN "course" c ON c."code" = v."course_code"
JOIN "course" p ON p."code" = v."prerequisite_code"
ON CONFLICT DO NOTHING;

-- ── Ciclo 2026-I abierto (fechas vigentes al momento del seed) ──────
INSERT INTO "academic_term"
  ("code", "enrollmentStart", "enrollmentEnd", "enrollmentFee", "status")
VALUES
  ('2026-I',
   CURRENT_DATE - 7,
   CURRENT_DATE + 30,
   350.00,
   'OPEN')
ON CONFLICT ("code") DO UPDATE
SET "enrollmentStart" = EXCLUDED."enrollmentStart",
    "enrollmentEnd" = EXCLUDED."enrollmentEnd",
    "enrollmentFee" = EXCLUDED."enrollmentFee",
    "status" = EXCLUDED."status";

-- ── Secciones del ciclo 2026-I: recreadas para mantener idempotencia ──
DELETE FROM "schedule_slot"
WHERE "sectionId" IN (
  SELECT s."id"
  FROM "section" s
  JOIN "academic_term" t ON t."id" = s."termId"
  WHERE t."code" = '2026-I'
);

DELETE FROM "section"
WHERE "termId" = (SELECT "id" FROM "academic_term" WHERE "code" = '2026-I');

INSERT INTO "section" ("courseId", "termId", "code", "teacher", "totalSlots")
SELECT c."id", t."id", v."section_code", v."teacher", v."total_slots"
FROM (
  VALUES
    -- Plan IS-2020
    ('IS101', 'A', 'Mg. Rosa Quispe Huamán',         35),
    ('IS101', 'B', 'Lic. Jorge Antúnez Salas',       35),
    ('MA101', 'A', 'Mg. Elena Ticona Parra',         40),
    ('HU101', 'A', 'Lic. Patricia Rojas Vega',       30),
    ('IS102', 'A', 'Mg. Daniel Huamán Lazo',         30),
    ('IS201', 'A', 'Mg. Rosa Quispe Huamán',         32),
    ('IS202', 'A', 'Ing. Luis Cárdenas Pinto',       28),
    ('IS301', 'A', 'Mg. Ana Beltrán Ochoa',          30),
    ('IS301', 'B', 'Ing. César Vilca Ramos',         30),
    ('IS302', 'A', 'Ing. Miguel Soria Díaz',         25),
    ('IS401', 'A', 'Mg. Ana Beltrán Ochoa',          24),
    ('IS403', 'A', 'Ing. Sofía Ramírez Ccahuana',    22),
    ('IS501', 'A', 'Ing. Ricardo Palomino Cruz',     20),
    -- Plan ADM-2020
    ('AD101', 'A', 'Mg. Carmen Zavaleta Ríos',       40),
    ('AD102', 'A', 'Lic. Fernando Ávila Chávez',     38),
    ('AD103', 'A', 'Mg. Gloria Paredes Núñez',       36),
    ('AD104', 'A', 'Lic. Marco Salazar Bustamante',  34),
    ('AD105', 'A', 'Mg. Silvia Bermúdez Tello',      32),
    ('AD201', 'A', 'Lic. Óscar Gutiérrez Puente',    30),
    ('AD301', 'A', 'Mg. Verónica Llerena Campos',    28)
) AS v ("course_code", "section_code", "teacher", "total_slots")
JOIN "course" c ON c."code" = v."course_code"
CROSS JOIN (SELECT "id" FROM "academic_term" WHERE "code" = '2026-I') t;

-- ── Horarios (1–2 bloques por sección, sin solapamiento interno) ────
INSERT INTO "schedule_slot" ("sectionId", "weekday", "startTime", "endTime")
SELECT s."id", v."weekday", v."start_time"::time, v."end_time"::time
FROM (
  VALUES
    -- weekday: 1 = Lunes … 7 = Domingo
    ('IS101', 'A', 1, '07:00', '09:00'),
    ('IS101', 'A', 3, '07:00', '09:00'),
    ('IS101', 'B', 2, '09:00', '11:00'),
    ('IS101', 'B', 4, '09:00', '11:00'),
    ('MA101', 'A', 1, '09:00', '11:00'),
    ('HU101', 'A', 3, '11:00', '13:00'),
    ('IS102', 'A', 4, '07:00', '09:00'),
    ('IS201', 'A', 1, '11:00', '13:00'),
    ('IS201', 'A', 3, '13:00', '15:00'),
    ('IS202', 'A', 5, '07:00', '09:00'),
    ('IS301', 'A', 2, '11:00', '13:00'),
    ('IS301', 'A', 4, '11:00', '13:00'),
    ('IS301', 'B', 1, '14:00', '16:00'),
    ('IS302', 'A', 5, '09:00', '11:00'),
    ('IS401', 'A', 1, '16:00', '18:00'),
    ('IS401', 'A', 3, '16:00', '18:00'),
    ('IS403', 'A', 2, '18:00', '20:00'),
    ('IS501', 'A', 4, '18:00', '20:00'),
    ('AD101', 'A', 1, '07:00', '09:00'),
    ('AD102', 'A', 2, '07:00', '09:00'),
    ('AD103', 'A', 3, '07:00', '09:00'),
    ('AD104', 'A', 4, '07:00', '09:00'),
    ('AD105', 'A', 5, '07:00', '09:00'),
    ('AD105', 'A', 6, '07:00', '09:00'),
    ('AD201', 'A', 1, '19:00', '21:00'),
    ('AD301', 'A', 2, '19:00', '21:00')
) AS v ("course_code", "section_code", "weekday", "start_time", "end_time")
JOIN "course" c ON c."code" = v."course_code"
JOIN "section" s
  ON s."courseId" = c."id"
 AND s."code" = v."section_code"
 AND s."termId" = (SELECT "id" FROM "academic_term" WHERE "code" = '2026-I');

COMMIT;
