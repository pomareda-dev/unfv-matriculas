import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vitest/config'

const root = fileURLToPath(new URL('.', import.meta.url))

// Configuración de los tests de integración (F5, T2): corren contra el
// Postgres real de la base dedicada `unfv_matriculas_test`, preparada por
// `npm run test:integration` (scripts/test-db.mjs). El setup inyecta
// TEST_DATABASE_URL como DATABASE_URL para que `app/lib/db` conecte a ella.
export default defineConfig({
  // Las corridas de integración comparten una base truncada por cada test
  // (helpers.resetDb): un solo worker evita que tests paralelos pisen los
  // mismos fixtures.
  pool: 'forks',
  poolOptions: { forks: { singleFork: true } },
  resolve: {
    alias: {
      // '@/*' mirrors the tsconfig path alias.
      '@': root,
      // 'server-only' throws outside the react-server condition; stub it for tests.
      'server-only': fileURLToPath(new URL('./test/stubs/server-only.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['test/integration/**/*.test.ts'],
    setupFiles: ['test/integration/setup.ts'],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
})
