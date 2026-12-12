import Link from 'next/link'

import { WarningCircle } from '@phosphor-icons/react/dist/ssr'

import { formatTermFee } from '@/app/academico/ciclos/term-format'
import { EnrollmentStatus, PaymentStatus } from '@/app/generated/prisma/enums'
import {
  buildEnrollmentTimeline,
  type TimelineEvent,
} from '@/app/lib/estado'
import {
  getStudentEnrollmentsWithPayments,
  pickFeaturedEnrollment,
} from '@/app/lib/estado-queries'
import {
  ENROLLMENT_STATUS_LABELS,
  ENROLLMENT_STATUS_STYLES,
} from '@/app/lib/matricula-queries'
import { getStudentForUser } from '@/app/lib/oferta'
import { getSessionUser } from '@/app/lib/session'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'

export const dynamic = 'force-dynamic'

/** Código de un intento de pago activo (el único `PENDING` de la matrícula). */
function findPendingPayment(payments: { paymentCode: string; status: PaymentStatus }[]) {
  return payments.find((payment) => payment.status === PaymentStatus.PENDING)
}

/**
 * Color del marcador del timeline: registro, pago, o estado actual. El
 * color solo acompaña al texto del evento (docs/DESIGN.md: el color es
 * una señal complementaria, nunca la única).
 */
function dotClass(event: TimelineEvent, status: EnrollmentStatus): string {
  if (event.kind === 'ENROLLMENT') return 'bg-muted-foreground'
  if (event.kind === 'PAYMENT') {
    if (event.paymentStatus === PaymentStatus.VALIDATED) return 'bg-success'
    if (event.paymentStatus === PaymentStatus.REJECTED) return 'bg-destructive'
    return 'bg-primary'
  }
  if (status === EnrollmentStatus.CONFIRMED) return 'bg-success'
  if (status === EnrollmentStatus.IN_PAYMENT_VALIDATION) return 'bg-ring'
  if (status === EnrollmentStatus.REJECTED) return 'bg-destructive'
  return 'bg-primary'
}

function fichaHref(code: string): string {
  return `/estudiante/ficha?matricula=${encodeURIComponent(code)}`
}

export default async function EstudiantePage() {
  const user = await getSessionUser()
  const student = user !== null ? await getStudentForUser(BigInt(user.id)) : null
  const enrollments =
    student !== null ? await getStudentEnrollmentsWithPayments(student.id) : []

  // S1: la matrícula del ciclo por defecto; el resto, como lista compacta.
  const featured = pickFeaturedEnrollment(enrollments)
  const others = enrollments.filter((enrollment) => enrollment.id !== featured?.id)
  const pendingPayment = featured !== null ? findPendingPayment(featured.payments) : undefined
  const timeline =
    featured !== null
      ? buildEnrollmentTimeline({
          code: featured.code,
          status: featured.status,
          termCode: featured.term.code,
          payments: featured.payments,
        })
      : []

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <p className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
          Área del estudiante
        </p>
        <h1 className="type-display-2">Inicio</h1>
        <p className="type-caption text-muted-foreground">
          Estado de tu matrícula, pagos pendientes y datos del ciclo.
        </p>
      </header>

      {student === null && (
        <Alert>
          <WarningCircle />
          <AlertTitle>Sin registro de estudiante</AlertTitle>
          <AlertDescription>
            No encontramos tu registro de estudiante vinculado a esta cuenta, así
            que no podemos mostrarte tus matrículas. Escribe a Registros para
            regularizar tu registro.
          </AlertDescription>
        </Alert>
      )}

      {student !== null && featured === null && (
        <Empty className="rounded-xl border border-dashed border-border bg-card p-8">
          <EmptyHeader>
            <EmptyTitle className="type-label">
              Todavía no tienes ninguna matrícula registrada
            </EmptyTitle>
            <EmptyDescription>
              Revisa la oferta del ciclo, elige tus secciones y confirma tu
              matrícula. El importe y las vacantes se validan en el servidor.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button nativeButton={false} render={<Link href="/estudiante/oferta" />}>
              Elige tus secciones y matricúlate
            </Button>
          </EmptyContent>
        </Empty>
      )}

      {featured !== null && (
        <section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="type-display-1">Ciclo {featured.term.code}</h2>
              <Badge
                variant="outline"
                className={ENROLLMENT_STATUS_STYLES[featured.status]}
              >
                {ENROLLMENT_STATUS_LABELS[featured.status]}
              </Badge>
            </div>
            <p className="type-caption text-muted-foreground">
              Importe {formatTermFee(featured.amount)}
            </p>
          </div>

          <p className="type-caption text-foreground">
            Matrícula{' '}
            <span className="font-mono font-semibold">{featured.code}</span>
            {featured.items.length > 0 && (
              <>
                {' '}
                · Secciones:{' '}
                <span className="font-semibold">
                  {featured.items
                    .map((item) => item.section.course.code)
                    .join(', ')}
                </span>
              </>
            )}
          </p>

          {featured.status === EnrollmentStatus.CONFIRMED && (
            <Button
              nativeButton={false}
              className="self-start"
              render={<Link href={fichaHref(featured.code)} />}
            >
              Ver ficha imprimible →
            </Button>
          )}

          {featured.status === EnrollmentStatus.PENDING_PAYMENT && pendingPayment !== undefined && (
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-accent px-4 py-3 type-caption text-foreground">
              <p>
                La matrícula está pendiente de pago: la vacante de cada sección
                queda reservada a tu nombre.
              </p>
              <p>
                Código de pago{' '}
                <span className="font-mono font-semibold">
                  {pendingPayment.paymentCode}
                </span>
              </p>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                className="self-start"
                render={
                  <Link
                    href={`/banco-demo?codigo=${encodeURIComponent(pendingPayment.paymentCode)}`}
                  />
                }
              >
                Pagar en el banco demo →
              </Button>
            </div>
          )}

          {featured.status === EnrollmentStatus.PENDING_PAYMENT && pendingPayment === undefined && (
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-accent px-4 py-3 type-caption text-foreground">
              <p>
                La matrícula está pendiente de pago y todavía no tiene un código
                emitido.
              </p>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                className="self-start"
                render={<Link href="/estudiante/matricula" />}
              >
                Consulta tu matrícula →
              </Button>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h3 className="type-caption font-semibold uppercase tracking-wide text-muted-foreground">
                Historial de la matrícula
              </h3>
              <p className="type-caption text-muted-foreground">
                Sin fechas: se muestra en orden lógico (registro, intentos de
                pago y estado actual).
              </p>
            </div>
            <ol className="flex flex-col">
              {timeline.map((event, index) => (
                <li key={event.key} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 size-2.5 shrink-0 rounded-full ${dotClass(
                        event,
                        featured.status,
                      )}`}
                    />
                    {index < timeline.length - 1 && (
                      <span aria-hidden="true" className="w-px flex-1 bg-border" />
                    )}
                  </div>
                  <div
                    className={`flex flex-col gap-0.5 ${
                      index < timeline.length - 1 ? 'pb-4' : ''
                    }`}
                  >
                    <p className="type-caption font-semibold text-foreground">
                      {event.title}
                    </p>
                    <p className="type-caption text-muted-foreground">
                      {event.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="type-display-1">Otros ciclos</h2>
          <ul className="flex flex-col gap-2">
            {others.map((enrollment) => (
              <li
                key={enrollment.id.toString()}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-border bg-card px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="type-label">Ciclo {enrollment.term.code}</span>
                  <Badge
                    variant="outline"
                    className={ENROLLMENT_STATUS_STYLES[enrollment.status]}
                  >
                    {ENROLLMENT_STATUS_LABELS[enrollment.status]}
                  </Badge>
                  <span className="type-caption text-muted-foreground">
                    {enrollment.code} · {formatTermFee(enrollment.amount)}
                  </span>
                </div>
                {enrollment.status === EnrollmentStatus.CONFIRMED && (
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={<Link href={fichaHref(enrollment.code)} />}
                  >
                    Ficha imprimible
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="type-display-1">Acciones rápidas</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="type-label">Oferta académica</CardTitle>
              <CardDescription>
                Elige tus secciones y matricúlate: el sistema valida periodo,
                prerrequisitos, vacantes y horarios en una sola transacción.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/estudiante/oferta" />}
              >
                Ver la oferta
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="type-label">Tu matrícula</CardTitle>
              <CardDescription>
                Consulta el estado y los ítems de tu matrícula del ciclo activo,
                con el importe fijado al registrarse.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/estudiante/matricula" />}
              >
                Ver mi matrícula
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}
