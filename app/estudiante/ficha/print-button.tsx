'use client'

import { Printer } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'

/**
 * F7 (S9): impresión de la ficha. `window.print()` dispara el bloque
 * `@media print` de app/globals.css, donde el chrome del área
 * (`AreaShell`) y este mismo botón quedan ocultos.
 */
export function PrintButton() {
  return (
    <Button
      type="button"
      onClick={() => window.print()}
      className="print:hidden"
    >
      <Printer data-icon="inline-start" />
      Imprimir ficha
    </Button>
  )
}
