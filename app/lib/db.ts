import 'server-only'

import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/app/generated/prisma/client'

/**
 * Prisma 7 requires a driver adapter at runtime. The app connects with
 * DATABASE_URL (transaction pooler in hosted environments; direct URL
 * locally). Migrations keep using DIRECT_DATABASE_URL via prisma7.config.ts.
 *
 * The client is created lazily on first use, NOT at module import: builds
 * (Vercel) collect page data without a database, so a missing DATABASE_URL
 * must only fail when the app actually queries.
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

function getPrisma(): PrismaClient {
  if (globalForPrisma.prisma === undefined) {
    globalForPrisma.prisma = createPrismaClient()
  }
  return globalForPrisma.prisma
}

/**
 * Lazy singleton proxy: call sites keep using `prisma.model.query(...)`
 * while the real client (and its DATABASE_URL validation) is only created
 * on the first actual query. Dev-server reloads reuse the cached client.
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrisma()
    const value = Reflect.get(client, prop, receiver)
    return typeof value === 'function' ? value.bind(client) : value
  },
})
