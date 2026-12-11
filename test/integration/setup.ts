// Setup de los tests de integración (F5, T2).
// Corre antes de importar cualquier test file: fija DATABASE_URL a la base
// dedicada para que `app/lib/db` (lazy singleton) conecte a `unfv_matriculas_test`.

import 'dotenv/config'

const testUrl = process.env.TEST_DATABASE_URL
if (testUrl === undefined || testUrl === '') {
  throw new Error(
    'Falta TEST_DATABASE_URL. Corré los tests de integración con ' +
      '`npm run test:integration`, que prepara la base dedicada y pasa la URL ' +
      'al entorno (derivada de DIRECT_DATABASE_URL si no está configurada).',
  )
}

// La app (app/lib/db) lee DATABASE_URL en la primera consulta.
process.env.DATABASE_URL = testUrl
