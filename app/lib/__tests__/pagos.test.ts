import { describe, expect, it } from 'vitest'

import { buildPaymentCode, normalizeTermCode } from '../pagos'

// F6 — Código de pago (RN-08/S7): `UNFV-<ciclo normalizado>-<estudiante>`
// con sufijo de intento desde el segundo (S13).

describe('normalizeTermCode (S7)', () => {
  it('collapses the roman cycle suffix into a digit', () => {
    expect(normalizeTermCode('2026-I')).toBe('20261')
    expect(normalizeTermCode('2026-II')).toBe('20262')
    expect(normalizeTermCode('2026-III')).toBe('20263')
  })

  it('accepts lowercase and spacing variants', () => {
    expect(normalizeTermCode(' 2026-i ')).toBe('20261')
    expect(normalizeTermCode('2026 I')).toBe('20261')
  })

  it('leaves an already normalized code untouched', () => {
    expect(normalizeTermCode('20261')).toBe('20261')
  })

  it('drops separators for non-roman suffixes instead of guessing', () => {
    expect(normalizeTermCode('2026-A')).toBe('2026A')
  })
})

describe('buildPaymentCode (S7)', () => {
  it('derives the first attempt code from term and student codes', () => {
    expect(buildPaymentCode('2026-I', '20230045')).toBe('UNFV-20261-20230045')
  })

  it('normalizes the term code', () => {
    expect(buildPaymentCode('2026-II', '20230045')).toBe('UNFV-20262-20230045')
  })

  it('keeps the unsuffixed code for the explicit first attempt', () => {
    expect(buildPaymentCode('2026-I', '20230045', 1)).toBe('UNFV-20261-20230045')
  })

  it('appends the attempt suffix from the second attempt on (S13)', () => {
    expect(buildPaymentCode('2026-I', '20230045', 2)).toBe('UNFV-20261-20230045-2')
    expect(buildPaymentCode('2026-I', '20230045', 3)).toBe('UNFV-20261-20230045-3')
    expect(buildPaymentCode('2026-I', '20230045', 10)).toBe('UNFV-20261-20230045-10')
  })

  it('rejects an attempt number out of range with a Spanish message', () => {
    expect(() => buildPaymentCode('2026-I', '20230045', 0)).toThrow(/intento/i)
    expect(() => buildPaymentCode('2026-I', '20230045', 1.5)).toThrow(/intento/i)
  })
})
