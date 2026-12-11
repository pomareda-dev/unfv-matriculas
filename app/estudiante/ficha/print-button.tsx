'use client'

/**
 * F7 (S9): impresión de la ficha. `window.print()` dispara el bloque
 * `@media print` de app/globals.css, donde el chrome del área
 * (`AreaShell`) y este mismo botón quedan ocultos.
 */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 print:hidden"
    >
      Imprimir ficha
    </button>
  )
}
