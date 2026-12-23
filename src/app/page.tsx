import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { CATALOGO_HERRAMIENTAS, SITE_NAME, SITE_URL } from '@/lib/catalogo';
import { HomeDirectory } from '@/components/HomeDirectory';

export default function HomePage() {
  const priorityTools = CATALOGO_HERRAMIENTAS.filter(t => t.priority);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: 'es-PE',
        description:
          'Herramientas contables, tributarias y laborales gratuitas para Perú. Cálculos locales sin registro y consultas externas con cuota mensual visible.',
      },
      {
        '@type': 'Organization',
        name: 'BILUZ',
        url: 'https://ebiluz.com/',
        logo: `${SITE_URL}/logo.png`,
      },
    ],
  };

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero BILUZ con degradado oficial #0B2248 -> #124FC2 y contraste alto */}
      <section className="biluz-hero rounded-2xl p-6 sm:p-8 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          <div className="space-y-4 flex-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-[#7AEFF2]" aria-hidden />
              Perú · {CATALOGO_HERRAMIENTAS.length} herramientas · Sin registro obligatorio
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
              Herramientas contables y tributarias gratuitas para Perú
            </h1>

            <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-relaxed">
              Llega directo a la calculadora que necesitas, obtén tu resultado al instante y revisa la fórmula y norma aplicable. Tus cálculos locales y exportaciones Excel/PDF son gratuitos; las consultas externas RUC/SSCO y CPE muestran su cuota mensual antes de enviar datos.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href="/calculadora-igv"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#00A6AA] px-4 py-2.5 text-sm font-bold text-[#0B2248] hover:bg-[#00bfc3] transition-colors"
              >
                Abrir Calculadora IGV
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/analizador-sire"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                Analizar SIRE (RVIE/RCE)
              </Link>
            </div>
          </div>

          <div className="hidden md:flex shrink-0 items-center justify-center">
            <Image
              src="/logo.png"
              alt="Logo oficial BILUZ"
              width={112}
              height={112}
              priority
              className="h-28 w-28 rounded-2xl bg-white p-2 shadow-lg object-contain"
            />
          </div>
        </div>
      </section>

      {/* Resumen transparente: gratis vs cuota */}
      <section aria-label="Qué es gratuito y qué tiene cuota" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-2">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-accent-accessible shrink-0" aria-hidden />
            100% gratis y en tu navegador
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            IGV, Analizador SIRE (con exportación Excel), Detracciones SPOT, Cronograma SUNAT 2025–2027, Multas, Intereses TIM, CTS, Gratificaciones, Vacaciones, Liquidación, Renta, Regímenes, Asientos PCGE, N.º a Letras, Conversor de Unidades, Ratios y Préstamos funcionan sin registro y sin subir archivos de clientes.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-2">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Info className="h-5 w-5 text-primary shrink-0" aria-hidden />
            Consultas externas con cuota visible
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            <strong>Consulta RUC/SSCO</strong> y <strong>Validador CPE</strong> usan bolsas mensuales independientes por IP (100 consultas RUC y 100 validaciones CPE/mes en el plan gratuito). Antes de enviar cualquier dato verás qué campos salen de tu equipo y el saldo real.
          </p>
        </div>
      </section>

      {/* Accesos prioritarios en HTML del servidor */}
      <section aria-labelledby="frecuentes-heading" className="space-y-3">
        <h2 id="frecuentes-heading" className="text-lg font-bold text-foreground">
          Herramientas más consultadas
        </h2>
        <div className="flex flex-wrap gap-2">
          {priorityTools.map(tool => (
            <Link
              key={tool.id}
              href={`/${tool.slug}`}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:border-primary hover:bg-secondary transition-colors"
            >
              {tool.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Directorio buscable y filtrable */}
      <HomeDirectory />
    </div>
  );
}
