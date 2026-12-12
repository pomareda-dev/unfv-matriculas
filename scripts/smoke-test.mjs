// Smoke test del flujo completo (F8, T9; recorrido del §2.5 del documento):
// login → oferta → selección → confirmación → código de pago → banco demo →
// webhook (HMAC) → confirmación → ficha imprimible.
//
// Uso: node scripts/smoke-test.mjs [baseUrl]
//   baseUrl por defecto: https://unfv-matriculas.vercel.app
// Corre con una cuenta de estudiante real del seed (student08@demo =
// Valeria, escuela ADM, código 20230007): la cuenta de rol estudiante@demo
// NO tiene registro de estudiante (RN-01) y no puede matricularse.
// MUTA la base de datos objetivo: registra (o retoma) la matrícula del
// estudiante demo y valida el pago por el banco demo. Pensado para la demo
// con datos ficticios; para re-ejecutarlo, restaurar el seed antes.
//
// Si el estudiante ya tiene matrícula CONFIRMED (p. ej. una corrida previa),
// salta el registro y el pago, y verifica estado y ficha directamente.

import { chromium } from 'playwright'

const BASE_URL = process.argv[2] ?? 'https://unfv-matriculas.vercel.app'
const EMAIL = 'student08@demo'
const PASSWORD = 'Demo1234!'

let failures = 0

function ok(step, detail = '') {
  console.log(`ok   ${step}${detail !== '' ? ` — ${detail}` : ''}`)
}

function fail(step, detail) {
  failures += 1
  console.log(`FAIL ${step} — ${detail}`)
}

async function expectText(page, step, text) {
  const body = await page.textContent('body')
  if (body === null || !body.includes(text)) {
    fail(step, `no se encontró «${text}» en la página`)
    return false
  }
  ok(step)
  return true
}

async function main() {
  const browser = await chromium.launch()
  const context = await browser.newContext()
  const page = await context.newPage()

  // 1. Login
  await page.goto(`${BASE_URL}/login`)
  await page.fill('#email', EMAIL)
  await page.fill('#password', PASSWORD)
  await page.click('button[type="submit"]')
  await page.waitForURL((url) => url.pathname.startsWith('/estudiante'))
  ok('1. login', `sesión como ${EMAIL}`)

  // 2. Dashboard: estado inicial de la matrícula
  await page.goto(`${BASE_URL}/estudiante`)
  const dashboard = await page.textContent('body')
  const alreadyConfirmed = dashboard !== null && dashboard.includes('Confirmada')
  const hasPending =
    dashboard !== null &&
    (dashboard.includes('pendiente de pago') || dashboard.includes('Pendiente'))
  ok(
    '2. dashboard',
    alreadyConfirmed ? 'matrícula ya CONFIRMED' : hasPending ? 'pendiente de pago' : 'sin matrícula',
  )

  let paymentCode = null
  let amount = null

  if (!alreadyConfirmed && !hasPending) {
    // 3. Oferta: marcar secciones
    await page.goto(`${BASE_URL}/estudiante/oferta`)
    const enabled = page.locator('form[action="/estudiante/matricula"] input[name="secciones"]:not([disabled])')
    const count = await enabled.count()
    if (count === 0) {
      fail('3. oferta', 'no hay secciones con vacantes en el ciclo vigente')
    } else {
      const picks = Math.min(count, 2)
      for (let i = 0; i < picks; i += 1) await enabled.nth(i).check()
      await page.click('button[type="submit"]:has-text("Matricularme con esta selección")')
      await page.waitForURL((url) => url.pathname === '/estudiante/matricula')
      ok('3. oferta', `${picks} sección(es) marcadas`)
    }

    // 4. Confirmación de la matrícula
    await page.click('button:has-text("Confirmar matrícula")')
    await page.waitForURL((url) => !url.searchParams.has('secciones'), { timeout: 15_000 })
    await page.goto(`${BASE_URL}/estudiante/matricula`)
    const registered = await page.textContent('body')
    if (registered === null || !registered.includes('Código de pago')) {
      fail('4. confirmación', 'la matrícula no quedó pendiente de pago con código')
    } else {
      ok('4. confirmación')
    }
  } else {
    ok('3. oferta', 'omitido: ya hay matrícula registrada')
    ok('4. confirmación', 'omitido: ya hay matrícula registrada')
  }

  // 5. Código de pago e importe (matrícula pendiente)
  if (!alreadyConfirmed) {
    await page.goto(`${BASE_URL}/estudiante/matricula`)
    const detail = await page.textContent('body')
    const codeMatch = detail?.match(/Código de pago\s*([A-Z0-9-]+)/)
    const amountMatch = detail?.match(/importe a pagar\s*S\/\s*([\d.]+)/)
    if (codeMatch === null || amountMatch === null) {
      fail('5. código de pago', 'no se pudo extraer código o importe')
    } else {
      paymentCode = codeMatch[1]
      amount = amountMatch[1]
      ok('5. código de pago', `${paymentCode} · S/ ${amount}`)
    }
  }

  // 6. Banco demo: pagar el importe exacto (dispara el webhook firmado)
  if (!alreadyConfirmed && paymentCode !== null) {
    await page.goto(`${BASE_URL}/banco-demo?codigo=${encodeURIComponent(paymentCode)}`)
    const codeField = page.locator('input[name="codigo"]')
    if ((await codeField.inputValue()) === '') await codeField.fill(paymentCode)
    await page.locator('input[name="monto"]').fill(amount)
    await page.locator('input[name="referencia"]').fill('SMOKE-TEST-001')
    await page.click('button:has-text("Pagar")')
    await page.waitForTimeout(3000)
    const paid = await page.textContent('body')
    if (paid === null || !/valid|confirm/i.test(paid)) {
      fail('6. banco demo', 'el pago no se validó (revisar webhook/HMAC en producción)')
    } else {
      ok('6. banco demo', `pago ${paymentCode} validado por webhook`)
    }
  } else {
    ok('5. código de pago', 'omitido: matrícula ya confirmada')
    ok('6. banco demo', 'omitido: matrícula ya confirmada')
  }

  // 7. Dashboard: estado CONFIRMED
  await page.goto(`${BASE_URL}/estudiante`)
  await expectText(page, '7. estado CONFIRMED', 'Confirmada')

  // 8. Ficha imprimible
  const response = await page.goto(`${BASE_URL}/estudiante/ficha`)
  if (response === null || response.status() !== 200) {
    fail('8. ficha', `HTTP ${response === null ? 'sin respuesta' : response.status()}`)
  } else {
    await expectText(page, '8. ficha', 'Ficha de matrícula')
  }

  await browser.close()
  if (failures > 0) {
    console.error(`\n${failures} paso(s) con problemas`)
    process.exit(1)
  }
  console.log('\nRecorrido completo: los 8 pasos del flujo funcionan')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
