import 'server-only'

import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/app/generated/prisma/client'

/**
 * Prisma 7 requires a driver adapter at runtime. The app connects with
 * DATABASE_URL (transaction pooler in hosted environments; direct URL
 * locally). Migrations keep using DIRECT_DATABASE_URL via prisma7.config.ts.
 */
function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL
  if (connectionString === undefined || connectionString === '') {
    throw new Error(
      'Falta la variable de entorno DATABASE_URL (Postgres/Supabase). Revisá .env.',
    )
  }
  const adapter = new PrismaPg({ connectionString })
  return new PrismaClient({ adapter })
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

// Avoid growing a client pool on every dev-server module reload.
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
