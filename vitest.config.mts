import { fileURLToPath } from 'node:url'

import { configDefaults, defineConfig } from 'vitest/config'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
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
    include: ['app/**/*.test.ts', 'test/**/*.test.ts'],
    // Las pruebas de integración necesitan un Postgres real y corren aparte:
    // `npm run test:integration` (vitest.integration.config.mts).
    exclude: [...configDefaults.exclude, 'test/integration/**'],
  },
})
