import { describe, expect, it } from 'vitest'

import {
  AcademicTermStatus,
  EnrollmentStatus,
  PaymentStatus,
} from '@/app/generated/prisma/enums'

import {
  PAYMENT_STATUS_LABELS,
  buildEnrollmentTimeline,
  type TimelineEnrollmentInput,
  type TimelinePaymentInput,
} from '../estado'
import { pickFeaturedEnrollment } from '../estado-queries'

// ── Fixtures ────────────────────────────────────────────────────────

function payment(overrides: Partial<TimelinePaymentInput> = {}): TimelinePaymentInput {
  return {
    id: BigInt(1),
    paymentCode: 'UNFV-20261-20230045',
    status: PaymentStatus.PENDING,
    bankReference: null,
    ...overrides,
  }
}

function enrollment(
  overrides: Partial<TimelineEnrollmentInput> = {},
): TimelineEnrollmentInput {
  return {
    code: 'MAT-2026-I-20230045',
    status: EnrollmentStatus.PENDING_PAYMENT,
    termCode: '2026-I',
    payments: [payment()],
    ...overrides,
  }
}

/** Ciclo para resolveDefaultTerm (mismo shape que getOfferTerms). */
function term(
  overrides: Partial<{
    id: bigint
    code: string
    status: AcademicTermStatus
    enrollmentStart: Date
    enrollmentEnd: Date
  }> = {},
) {
  return {
    id: BigInt(1),
    code: '2026-I',
    status: AcademicTermStatus.OPEN,
    enrollmentStart: new Date('2026-03-02T00:00:00.000Z'),
    enrollmentEnd: new Date('2026-03-20T00:00:00.000Z'),
    ...overrides,
  }
}

// ── buildEnrollmentTimeline (S1/S4) ─────────────────────────────────

describe('buildEnrollmentTimeline — registro (S1/S4)', () => {
  it('starts with the registration event carrying the enrollment and term code', () => {
    const events = buildEnrollmentTimeline(enrollment())

    expect(events[0].title).toBe('Matrícula registrada')
    expect(events[0].kind).toBe('ENROLLMENT')
    expect(events[0].detail).toContain('MAT-2026-I-20230045')
    expect(events[0].detail).toContain('2026-I')
  })

  it('still registers the enrollment when it has no payment attempts yet', () => {
    const events = buildEnrollmentTimeline(enrollment({ payments: [] }))

    expect(events.map((event) => event.kind)).toEqual(['ENROLLMENT', 'STATUS'])
  })
})

describe('buildEnrollmentTimeline — sin fechas (S8)', () => {
  it('never emits dates or timestamps, because the schema has none', () => {
    const events = buildEnrollmentTimeline(
      enrollment({
        payments: [
          payment({ id: BigInt(1), status: PaymentStatus.REJECTED }),
          payment({ id: BigInt(2), paymentCode: 'UNFV-20261-20230045-2' }),
        ],
      }),
    )

    const text = JSON.stringify(events)
    expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}/)
    expect(text).not.toMatch(/\d{2}\/\d{2}\/\d{4}/)
    expect(text).not.toMatch(/T\d{2}:\d{2}/)
  })
})

describe('buildEnrollmentTimeline — intentos de pago (S4)', () => {
  it('adds one event per attempt ordered by id, whatever the input order', () => {
    const events = buildEnrollmentTimeline(
      enrollment({
        payments: [
          payment({ id: BigInt(3), paymentCode: 'UNFV-20261-20230045-3' }),
          payment({ id: BigInt(1), paymentCode: 'UNFV-20261-20230045' }),
          payment({ id: BigInt(2), paymentCode: 'UNFV-20261-20230045-2' }),
        ],
      }),
    )

    const attempts = events.filter((event) => event.kind === 'PAYMENT')
    expect(attempts).toHaveLength(3)
    expect(attempts[0].detail).toContain('UNFV-20261-20230045 ')
    expect(attempts[1].detail).toContain('UNFV-20261-20230045-2')
    expect(attempts[2].detail).toContain('UNFV-20261-20230045-3')
  })

  it('numbers the attempts in id order', () => {
    const events = buildEnrollmentTimeline(
      enrollment({
        payments: [
          payment({ id: BigInt(7) }),
          payment({ id: BigInt(2) }),
        ],
      }),
    )

    const attempts = events.filter((event) => event.kind === 'PAYMENT')
    expect(attempts[0].title).toBe('Intento de pago 1')
    expect(attempts[1].title).toBe('Intento de pago 2')
  })

  it('labels each attempt with its Spanish payment status', () => {
    const events = buildEnrollmentTimeline(
      enrollment({
        payments: [
          payment({ id: BigInt(1), status: PaymentStatus.PENDING }),
          payment({ id: BigInt(2), status: PaymentStatus.VALIDATED, bankReference: 'REF-1' }),
          payment({ id: BigInt(3), status: PaymentStatus.REJECTED }),
        ],
      }),
    )

    const attempts = events.filter((event) => event.kind === 'PAYMENT')
    expect(attempts[0].paymentStatus).toBe(PaymentStatus.PENDING)
    expect(attempts[0].detail).toContain(PAYMENT_STATUS_LABELS[PaymentStatus.PENDING])
    expect(attempts[1].detail).toContain(PAYMENT_STATUS_LABELS[PaymentStatus.VALIDATED])
    expect(attempts[2].detail).toContain(PAYMENT_STATUS_LABELS[PaymentStatus.REJECTED])
  })

  it('shows the bank reference only when the payment has one', () => {
    const events = buildEnrollmentTimeline(
      enrollment({
        payments: [
          payment({ id: BigInt(1), bankReference: null }),
          payment({ id: BigInt(2), status: PaymentStatus.VALIDATED, bankReference: 'REF-9931' }),
        ],
      }),
    )

    const attempts = events.filter((event) => event.kind === 'PAYMENT')
    expect(attempts[0].detail).not.toMatch(/referencia bancaria/i)
    expect(attempts[1].detail).toMatch(/referencia bancaria REF-9931/)
  })

  it('notes that a rejected attempt got a new code for retrying', () => {
    const events = buildEnrollmentTimeline(
      enrollment({
        payments: [
          payment({ id: BigInt(1), status: PaymentStatus.REJECTED }),
          payment({ id: BigInt(2), paymentCode: 'UNFV-20261-20230045-2' }),
        ],
      }),
    )

    const attempts = events.filter((event) => event.kind === 'PAYMENT')
    expect(attempts[0].detail).toMatch(/se generó un nuevo código para reintentar/i)
    expect(attempts[1].detail).not.toMatch(/nuevo código/i)
  })
})

describe('buildEnrollmentTimeline — cierre por estado actual (S4)', () => {
  const closing: Array<[EnrollmentStatus, string]> = [
    [EnrollmentStatus.CONFIRMED, 'Matrícula confirmada'],
    [EnrollmentStatus.PENDING_PAYMENT, 'Pendiente de pago'],
    [EnrollmentStatus.IN_PAYMENT_VALIDATION, 'En validación de pago'],
    [EnrollmentStatus.REJECTED, 'Matrícula rechazada'],
  ]

  it.each(closing)('closes a %s enrollment with «%s»', (status, title) => {
    const events = buildEnrollmentTimeline(enrollment({ status }))
    const last = events[events.length - 1]

    expect(last.kind).toBe('STATUS')
    expect(last.title).toBe(title)
    expect(last.detail.length).toBeGreaterThan(0)
  })

  it('tells the student to present the active payment code when one is pending (R3-001)', () => {
    const events = buildEnrollmentTimeline(
      enrollment({
        status: EnrollmentStatus.PENDING_PAYMENT,
        payments: [payment({ id: BigInt(1), status: PaymentStatus.PENDING })],
      }),
    )
    const last = events[events.length - 1]

    expect(last.detail).toContain('banco demo')
  })

  it('tells the student to generate the code in Matrícula when none is pending (R3-001)', () => {
    const events = buildEnrollmentTimeline(
      enrollment({ status: EnrollmentStatus.PENDING_PAYMENT, payments: [] }),
    )
    const last = events[events.length - 1]

    expect(last.detail).toContain('Matrícula')
    expect(last.detail).not.toContain('banco demo')
  })

  it('places the closing event after the payment attempts', () => {
    const events = buildEnrollmentTimeline(
      enrollment({
        status: EnrollmentStatus.CONFIRMED,
        payments: [
          payment({ id: BigInt(1), status: PaymentStatus.REJECTED }),
          payment({ id: BigInt(2), status: PaymentStatus.VALIDATED, bankReference: 'REF-1' }),
        ],
      }),
    )

    expect(events.map((event) => event.kind)).toEqual([
      'ENROLLMENT',
      'PAYMENT',
      'PAYMENT',
      'STATUS',
    ])
  })

  it('keeps the pending-payment bank link out of the builder (the page adds it)', () => {
    const events = buildEnrollmentTimeline(
      enrollment({ status: EnrollmentStatus.PENDING_PAYMENT }),
    )

    expect(JSON.stringify(events)).not.toContain('/banco-demo')
    expect(JSON.stringify(events)).not.toContain('href')
  })
})

describe('buildEnrollmentTimeline — función pura', () => {
  it('does not mutate the input payments array', () => {
    const payments = [payment({ id: BigInt(3) }), payment({ id: BigInt(1) })]
    const input = enrollment({ payments })

    buildEnrollmentTimeline(input)

    expect(input.payments.map((item) => item.id)).toEqual([BigInt(3), BigInt(1)])
    expect(payments).toHaveLength(2)
  })

  it('is deterministic and gives every event a unique key', () => {
    const input = enrollment({
      payments: [payment({ id: BigInt(1) }), payment({ id: BigInt(2) })],
    })

    const first = buildEnrollmentTimeline(input)
    const second = buildEnrollmentTimeline(input)

    expect(second).toEqual(first)
    expect(new Set(first.map((event) => event.key)).size).toBe(first.length)
  })
})

// ── pickFeaturedEnrollment (S1) ─────────────────────────────────────

describe('pickFeaturedEnrollment', () => {
  it('returns null when the student has no enrollments', () => {
    expect(pickFeaturedEnrollment([])).toBeNull()
  })

  it('features the enrollment of the active (OPEN) term', () => {
    const closed = term({
      id: BigInt(1),
      code: '2025-II',
      status: AcademicTermStatus.CLOSED,
      enrollmentStart: new Date('2025-08-01T00:00:00.000Z'),
      enrollmentEnd: new Date('2025-08-20T00:00:00.000Z'),
    })
    const open = term({ id: BigInt(2) })

    const events = [
      { termId: closed.id, term: closed, code: 'MAT-2025-II' },
      { termId: open.id, term: open, code: 'MAT-2026-I' },
    ]

    expect(pickFeaturedEnrollment(events)?.code).toBe('MAT-2026-I')
  })

  it('falls back to the newest enrollment when the active term has none', () => {
    const older = term({
      id: BigInt(1),
      code: '2025-II',
      status: AcademicTermStatus.CLOSED,
      enrollmentStart: new Date('2025-08-01T00:00:00.000Z'),
      enrollmentEnd: new Date('2026-04-20T00:00:00.000Z'),
    })
    const newest = term({
      id: BigInt(2),
      code: '2025-I',
      status: AcademicTermStatus.CLOSED,
      enrollmentStart: new Date('2025-03-01T00:00:00.000Z'),
      enrollmentEnd: new Date('2025-03-20T00:00:00.000Z'),
    })

    // Ningún ciclo OPEN: se usa el más reciente del listado (orden de la query).
    const enrollments = [
      { termId: older.id, term: older, code: 'MAT-2025-II' },
      { termId: newest.id, term: newest, code: 'MAT-2025-I' },
    ]

    expect(pickFeaturedEnrollment(enrollments)?.code).toBe('MAT-2025-II')
  })
})
