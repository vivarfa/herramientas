import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { PT_Sans } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import { ThemeProvider } from '@/contexts/ThemeProvider';
import { Toaster } from '@/components/ui/toaster';
import MonetagSW from '@/components/MonetagSW';
import { AppShell } from '@/components/AppShell';
import { SITE_NAME, SITE_URL } from '@/lib/catalogo';

const ptSans = PT_Sans({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-pt-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B2248',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Calculadoras Gratuitas SUNAT y Laborales`,
    template: '%s',
  },
  description:
    'Suite gratuita de herramientas contables, tributarias y laborales para Perú: IGV, SIRE, Consulta RUC y SSCO, Validador CPE, CTS, Gratificaciones, Cronograma SUNAT y más.',
  applicationName: SITE_NAME,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'es_PE',
    siteName: SITE_NAME,
    url: SITE_URL,
    title: `${SITE_NAME} — Calculadoras Gratuitas SUNAT y Laborales`,
    description:
      'Calculadoras contables y tributarias para Perú sin registro. Consultas externas RUC/SSCO y CPE con cuota mensual visible antes de enviar.',
  },
  twitter: {
    card: 'summary',
    title: `${SITE_NAME}`,
    description: 'Calculadoras contables, tributarias y laborales gratuitas para Perú.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-PE" suppressHydrationWarning>
      <body
        className={cn(
          'min-h-screen bg-background font-sans antialiased',
          ptSans.variable
        )}
      >
        <MonetagSW />
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <AppShell>{children}</AppShell>
          <Toaster />
        </ThemeProvider>
        {/* Carga diferida del script publicitario para no bloquear LCP ni INP */}
        <Script
          id="monetag-inpage-push"
          strategy="lazyOnload"
          data-cfasync="false"
        >
          {`(function(s){s.dataset.zone='10659236',s.src='https://nap5k.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')));`}
        </Script>
      </body>
    </html>
  );
}
