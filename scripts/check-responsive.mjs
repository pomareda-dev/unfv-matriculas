// Chequeo responsive de F8 (docs/DESIGN.md: breakpoints de tokens 576/768/
// 992/1200 px). Carga rutas con y sin sesión, en móvil (375) y escritorio
// (1440), y falla si hay desbordamiento horizontal o errores de consola.
//
// Uso: node scripts/check-responsive.mjs [baseUrl]
//   baseUrl por defecto: http://localhost:3000
// Con CHECK_AUTH=1 entra primero con la cuenta demo del estudiante y
// revisa también las rutas autenticadas del área.

import { chromium } from 'playwright'

const BASE_URL = process.argv[2] ?? 'http://localhost:3000'
const AUTH = process.env.CHECK_AUTH === '1'

const PUBLIC_ROUTES = ['/', '/login']
const AUTH_ROUTES = [
  '/estudiante',
  '/estudiante/oferta',
  '/estudiante/matricula',
  '/estudiante/ficha',
]

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 812 },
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
  const routes = [...PUBLIC_ROUTES]
  if (AUTH) routes.push(...AUTH_ROUTES)

  const browser = await chromium.launch()
  const context = await browser.newContext()
  const page = await context.newPage()

  if (AUTH) {
    await login(page, 'estudiante@demo')
  }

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
    console.error(`\n${failures} chequeo(s) con problemas`)
    process.exit(1)
  }
  console.log('\nTodos los chequeos pasaron')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
