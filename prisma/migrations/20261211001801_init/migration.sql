-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('STUDENT', 'REGISTRAR', 'ACADEMIC', 'TREASURY', 'ADMIN');

-- CreateEnum
CREATE TYPE "StudentStatus" AS ENUM ('ENABLED', 'DISABLED');

-- CreateEnum
CREATE TYPE "AcademicTermStatus" AS ENUM ('PLANNED', 'OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "EnrollmentStatus" AS ENUM ('PENDING_PAYMENT', 'IN_PAYMENT_VALIDATION', 'CONFIRMED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'VALIDATED', 'REJECTED');

-- CreateTable
CREATE TABLE "faculty" (
    "id" BIGSERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "faculty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professional_school" (
    "id" BIGSERIAL NOT NULL,
    "facultyId" BIGINT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "professional_school_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "curriculum" (
    "id" BIGSERIAL NOT NULL,
    "schoolId" BIGINT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "curriculum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course" (
    "id" BIGSERIAL NOT NULL,
    "curriculumId" BIGINT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "cycleLevel" INTEGER NOT NULL,

    CONSTRAINT "course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_prerequisite" (
    "courseId" BIGINT NOT NULL,
    "prerequisiteCourseId" BIGINT NOT NULL,

    CONSTRAINT "course_prerequisite_pkey" PRIMARY KEY ("courseId","prerequisiteCourseId")
);

-- CreateTable
CREATE TABLE "academic_term" (
    "id" BIGSERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "enrollmentStart" DATE NOT NULL,
    "enrollmentEnd" DATE NOT NULL,
    "enrollmentFee" DECIMAL(10,2) NOT NULL,
    "status" "AcademicTermStatus" NOT NULL DEFAULT 'PLANNED',

    CONSTRAINT "academic_term_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "section" (
    "id" BIGSERIAL NOT NULL,
    "courseId" BIGINT NOT NULL,
    "termId" BIGINT NOT NULL,
    "code" TEXT NOT NULL,
    "teacher" TEXT NOT NULL,
    "totalSlots" INTEGER NOT NULL,

    CONSTRAINT "section_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_slot" (
    "id" BIGSERIAL NOT NULL,
    "sectionId" BIGINT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "startTime" TIME NOT NULL,
    "endTime" TIME NOT NULL,

    CONSTRAINT "schedule_slot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_user" (
    "id" BIGSERIAL NOT NULL,
    "authUserId" UUID,
    "email" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "app_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student" (
    "id" BIGSERIAL NOT NULL,
    "userId" BIGINT,
    "schoolId" BIGINT NOT NULL,
    "studentCode" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "status" "StudentStatus" NOT NULL DEFAULT 'ENABLED',

    CONSTRAINT "student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enrollment" (
    "id" BIGSERIAL NOT NULL,
    "studentId" BIGINT NOT NULL,
    "termId" BIGINT NOT NULL,
    "code" TEXT NOT NULL,
    "status" "EnrollmentStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "amount" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "enrollment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enrollment_item" (
    "id" BIGSERIAL NOT NULL,
    "enrollmentId" BIGINT NOT NULL,
    "sectionId" BIGINT NOT NULL,

    CONSTRAINT "enrollment_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment" (
    "id" BIGSERIAL NOT NULL,
    "enrollmentId" BIGINT NOT NULL,
    "paymentCode" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "bankReference" TEXT,

    CONSTRAINT "payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "faculty_code_key" ON "faculty"("code");

-- CreateIndex
CREATE UNIQUE INDEX "professional_school_code_key" ON "professional_school"("code");

-- CreateIndex
CREATE INDEX "professional_school_facultyId_idx" ON "professional_school"("facultyId");

-- CreateIndex
CREATE UNIQUE INDEX "curriculum_code_key" ON "curriculum"("code");

-- CreateIndex
CREATE INDEX "curriculum_schoolId_idx" ON "curriculum"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "course_code_key" ON "course"("code");

-- CreateIndex
CREATE INDEX "course_curriculumId_idx" ON "course"("curriculumId");

-- CreateIndex
CREATE UNIQUE INDEX "academic_term_code_key" ON "academic_term"("code");

-- CreateIndex
CREATE INDEX "section_termId_idx" ON "section"("termId");

-- CreateIndex
CREATE INDEX "section_courseId_idx" ON "section"("courseId");

-- CreateIndex
CREATE INDEX "schedule_slot_sectionId_idx" ON "schedule_slot"("sectionId");

-- CreateIndex
CREATE UNIQUE INDEX "app_user_authUserId_key" ON "app_user"("authUserId");

-- CreateIndex
CREATE UNIQUE INDEX "app_user_email_key" ON "app_user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "student_studentCode_key" ON "student"("studentCode");

-- CreateIndex
CREATE INDEX "student_schoolId_idx" ON "student"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "enrollment_code_key" ON "enrollment"("code");

-- CreateIndex
CREATE UNIQUE INDEX "enrollment_studentId_termId_key" ON "enrollment"("studentId", "termId");

-- CreateIndex
CREATE UNIQUE INDEX "enrollment_item_enrollmentId_sectionId_key" ON "enrollment_item"("enrollmentId", "sectionId");

-- CreateIndex
CREATE UNIQUE INDEX "payment_enrollmentId_key" ON "payment"("enrollmentId");

-- CreateIndex
CREATE UNIQUE INDEX "payment_paymentCode_key" ON "payment"("paymentCode");

-- AddForeignKey
ALTER TABLE "professional_school" ADD CONSTRAINT "professional_school_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "faculty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "curriculum" ADD CONSTRAINT "curriculum_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "professional_school"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course" ADD CONSTRAINT "course_curriculumId_fkey" FOREIGN KEY ("curriculumId") REFERENCES "curriculum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_prerequisite" ADD CONSTRAINT "course_prerequisite_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_prerequisite" ADD CONSTRAINT "course_prerequisite_prerequisiteCourseId_fkey" FOREIGN KEY ("prerequisiteCourseId") REFERENCES "course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "section" ADD CONSTRAINT "section_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "section" ADD CONSTRAINT "section_termId_fkey" FOREIGN KEY ("termId") REFERENCES "academic_term"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_slot" ADD CONSTRAINT "schedule_slot_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "section"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student" ADD CONSTRAINT "student_userId_fkey" FOREIGN KEY ("userId") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student" ADD CONSTRAINT "student_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "professional_school"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_termId_fkey" FOREIGN KEY ("termId") REFERENCES "academic_term"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollment_item" ADD CONSTRAINT "enrollment_item_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollment_item" ADD CONSTRAINT "enrollment_item_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "section"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment" ADD CONSTRAINT "payment_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
