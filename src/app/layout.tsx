import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Open POS Modern — Punto de Venta',
  description: 'Punto de venta reactivo de alto rendimiento y baja carga cognitiva',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="antialiased overflow-hidden h-screen bg-slate-900 text-slate-100">
        {children}
      </body>
    </html>
  );
}
