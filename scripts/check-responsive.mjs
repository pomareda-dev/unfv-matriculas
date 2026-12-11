// Chequeo responsive de F8 (docs/DESIGN.md: breakpoints de tokens 576/768/
// 992/1200 px). Carga rutas con y sin sesión, en móvil (375) y escritorio
// (1440), y falla si hay desbordamiento horizontal o errores de consola.
//
// Uso: node scripts/check-responsive.mjs [baseUrl]
//   baseUrl por defecto: http://localhost:3000
// CHECK_ROLE=<estudiante|academico|registros|tesoreria|admin> entra con esa
//   cuenta demo y revisa las rutas autenticadas del rol.
//
// Nota: /estudiante/ficha responde 404 por diseño sin una matrícula
// CONFIRMED (F7, S5); se verifica en el smoke test con datos reales.

import { chromium } from 'playwright'

const BASE_URL = process.argv[2] ?? 'http://localhost:3000'
const ROLE = process.env.CHECK_ROLE ?? 'estudiante'

const PUBLIC_ROUTES = ['/', '/login', '/banco-demo']

const ROLE_ROUTES = {
  estudiante: ['/estudiante', '/estudiante/oferta', '/estudiante/matricula'],
  academico: [
    '/academico',
    '/academico/facultades',
    '/academico/escuelas',
    '/academico/planes',
    '/academico/cursos',
    '/academico/ciclos',
    '/academico/secciones',
  ],
  registros: ['/registros', '/registros/estudiantes', '/registros/matricula'],
  tesoreria: ['/tesoreria'],
  admin: ['/admin', '/admin/usuarios'],
}

const ROLE_EMAIL = {
  estudiante: 'estudiante@demo',
  academico: 'academico@demo',
  registros: 'registros@demo',
  tesoreria: 'tesoreria@demo',
  admin: 'admin@demo',
}

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 812 },
  { name: 'sm-576', width: 576, height: 812 },
  { name: 'md-768', width: 768, height: 900 },
  { name: 'lg-992', width: 992, height: 900 },
  { name: 'xl-1200', width: 1200, height: 900 },
  { name: 'desktop', width: 1440, height: 900 },
]

async function login(page, email) {
  await page.goto(`${BASE_URL}/login`)
  await page.fill('#email', email)
  await page.fill('#password', 'Demo1234!')
  await page.click('button[type="submit"]')
  await page.waitForURL((url) => !url.pathname.endsWith('/login'))
}

async function checkRoute(page, route, viewport) {
  const url = `${BASE_URL}${route}`
  const consoleErrors = []
  const onError = (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  }
  page.on('console', onError)

  await page.setViewportSize({
    width: viewport.width,
    height: viewport.height,
  })
  const response = await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(300)

  // R3-001 (revisión nativa): sin sesión la ruta protegida redirige al
  // login (200) y el chequeo daría un falso ok. Verificar la URL final,
  // salvo /login con sesión, que por diseño manda al área del rol.
  const finalPath = new URL(page.url()).pathname
  if (finalPath !== route && !(route === '/login' && finalPath !== '/login')) {
    problems.push(`redirigido a ${finalPath} (¿sesión perdida?)`)
  }

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))

  page.off('console', onError)

  const problems = []
  if (response === null || response.status() >= 400) {
    problems.push(`HTTP ${response === null ? 'sin respuesta' : response.status()}`)
  }
  if (metrics.scrollWidth > metrics.innerWidth) {
    problems.push(
      `desbordamiento horizontal: scrollWidth ${metrics.scrollWidth}px > viewport ${metrics.innerWidth}px`,
    )
  }
  if (consoleErrors.length > 0) {
    problems.push(`errores de consola: ${consoleErrors.join(' | ')}`)
  }
  return problems
}

async function main() {
  const routes = [...PUBLIC_ROUTES, ...ROLE_ROUTES[ROLE]]

  const browser = await chromium.launch()
  const context = await browser.newContext()
  const page = await context.newPage()

  await login(page, ROLE_EMAIL[ROLE])

  let failures = 0
  for (const route of routes) {
    for (const viewport of VIEWPORTS) {
      const problems = await checkRoute(page, route, viewport)
      const label = `${route} [${viewport.name} ${viewport.width}px]`
      if (problems.length === 0) {
        console.log(`ok   ${label}`)
      } else {
        failures += 1
        console.log(`FAIL ${label}`)
        for (const problem of problems) console.log(`     - ${problem}`)
      }
    }
  }

  await browser.close()
  if (failures > 0) {
    console.error(`\n${failures} chequeo(s) con problemas (rol ${ROLE})`)
    process.exit(1)
  }
  console.log(`\nTodos los chequeos pasaron (rol ${ROLE})`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
