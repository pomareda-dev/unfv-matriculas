import 'server-only'

import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/app/generated/prisma/client'

/**
 * Prisma 7 exige un driver adapter en tiempo de ejecución. La app conecta con
 * DATABASE_URL (transaction pooler en entornos hosteados; URL directa en
 * local). Las migraciones siguen usando DIRECT_DATABASE_URL via prisma7.config.ts.
 *
 * El cliente se crea de forma diferida en el primer uso, NO al importar el
 * módulo: los builds (Vercel) recolectan datos de páginas sin base de datos, así
 * que la falta de DATABASE_URL solo debe fallar cuando la app realmente consulta.
 */
function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL
  if (connectionString === undefined || connectionString === '') {
    throw new Error(
      'Falta la variable de entorno DATABASE_URL (Postgres/Supabase). Revisa .env.',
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
 * Proxy singleton diferido: los sitios de llamada siguen usando
 * `prisma.model.query(...)` mientras el cliente real (y su validación de
 * DATABASE_URL) se crea solo en la primera consulta efectiva. Las recargas del
 * servidor de desarrollo reutilizan el cliente cacheado.
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrisma()
    const value = Reflect.get(client, prop, receiver)
    return typeof value === 'function' ? value.bind(client) : value
  },
})
