import type { Metadata } from "next";
import "./globals.css";

// Tipografía del design system Sainsbury's: Arial del sistema (docs/DESIGN.md,
// «Respetar los límites de las fuentes de marca»), sin webfonts externas.
export const metadata: Metadata = {
  title: {
    default: "Sistema de Matrículas — UNFV",
    template: "%s — Sistema de Matrículas UNFV",
  },
  description:
    "Consulta la oferta académica y el proceso de matrícula de la Universidad Nacional Federico Villarreal. Demo académica con datos ficticios.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
