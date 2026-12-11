'use server'

import { createHmac } from 'node:crypto'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'

import { BANCO_SIGNATURE_HEADER } from '@/app/lib/pagos'
import { getSessionUser } from '@/app/lib/session'

/**
 * F6, T4 — Pago en el banco demo (RF-09, S2/S11).
 *
 * Reproduce el rol de la entidad bancaria: arma el payload
 * `{ paymentCode, amount, bankReference }`, lo firma con el mismo secreto
 * HMAC que verifica el webhook (RN-09) y lo envía por HTTP real al
 * endpoint de la universidad. La decisión (confirmar/rechazar) la toma
 * exclusivamente el webhook: esta acción nunca toca la base.
 */

export type BancoDemoActionState =
  | { error: string }
  | { success: string }
  | null

const AMOUNT_TEXT = /^\d+(?:\.\d+)?$/

export async function payInBancoDemo(
  _prevState: BancoDemoActionState,
  formData: FormData,
): Promise<BancoDemoActionState> {
  // S11: cualquier rol con sesión puede operar el banco demo.
  const user = await getSessionUser()
  if (user === null) {
    return { error: 'Tu sesión expiró. Vuelve a iniciar sesión para operar el banco demo.' }
  }

  const paymentCode = String(formData.get('codigo') ?? '').trim()
  const amountText = String(formData.get('monto') ?? '').trim()
  const bankReference = String(formData.get('referencia') ?? '').trim()

  if (paymentCode === '') {
    return { error: 'Ingresa el código de pago que figura en la matrícula.' }
  }
  if (!AMOUNT_TEXT.test(amountText)) {
    return { error: 'Ingresa el monto a pagar como número decimal positivo (ej. 350.00).' }
  }

  const secret = process.env.BANCO_WEBHOOK_SECRET
  if (secret === undefined || secret === '') {
    return {
      error:
        'El banco demo no está configurado: falta BANCO_WEBHOOK_SECRET en el servidor.',
    }
  }

  // El monto viaja como texto para evitar aritmética de float en la firma.
  const payload = JSON.stringify({
    paymentCode,
    amount: amountText,
    ...(bankReference === '' ? {} : { bankReference }),
  })
  const signature = createHmac('sha256', secret).update(payload).digest('hex')

  // El webhook vive en este mismo servidor: se deriva la URL del request.
  const requestHeaders = await headers()
  const host = requestHeaders.get('host')
  if (host === null) {
    return { error: 'No se pudo determinar la dirección del servidor. Intenta de nuevo.' }
  }
  const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http'
  const url = new URL('/api/webhook/banco', `${protocol}://${host}`)

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        [BANCO_SIGNATURE_HEADER]: signature,
      },
      body: payload,
    })
  } catch {
    return {
      error: 'El banco demo no pudo contactar al webhook de la universidad. Intenta de nuevo.',
    }
  }

  const body: unknown = await response.json().catch(() => null)
  const record = (body !== null && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const message = typeof record.error === 'string' ? record.error : null

  if (response.status === 200 && record.status === 'confirmed') {
    revalidatePath('/estudiante/matricula')
    revalidatePath('/tesoreria')
    const reference = typeof record.bankReference === 'string' ? record.bankReference : null
    return {
      success:
        `Pago acreditado: la matrícula ${String(record.enrollmentCode)} quedó confirmada` +
        (reference === null ? '.' : ` (referencia bancaria ${reference}).`),
    }
  }

  if (response.status === 200 && record.status === 'already_processed') {
    return {
      success: `Este pago ya estaba procesado: la matrícula ${String(record.enrollmentCode)} figura ${String(record.enrollmentStatus)}.`,
    }
  }

  if (response.status === 422) {
    // S13: monto incorrecto → nuevo código para reintentar.
    revalidatePath('/estudiante/matricula')
    revalidatePath('/tesoreria')
    const next = typeof record.nextPaymentCode === 'string' ? record.nextPaymentCode : null
    return {
      error:
        (message ?? 'El monto pagado no coincide con el importe de la matrícula.') +
        (next === null ? '' : ` Nuevo código de pago para reintentar: ${next}.`),
    }
  }

  return { error: message ?? 'El pago no pudo procesarse. Intenta de nuevo.' }
}
