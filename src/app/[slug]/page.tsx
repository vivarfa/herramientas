import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, ExternalLink, Info, AlertCircle, CalendarDays, UserCheck, ArrowRight } from 'lucide-react';
import {
  CATALOGO_HERRAMIENTAS,
  SITE_URL,
  getRelatedTools,
  getToolBySlug,
} from '@/lib/catalogo';
import { ToolRegistry } from '@/components/ToolRegistry';
import { ToolIcon } from '@/components/ToolIcon';
import { Badge } from '@/components/ui/badge';

export function generateStaticParams() {
  return CATALOGO_HERRAMIENTAS.map(tool => ({ slug: tool.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) {
    return {
      title: 'Herramienta no encontrada | BILUZ',
      robots: { index: false, follow: false },
    };
  }

  return {
    title: tool.seoTitle,
    description: tool.metaDescription,
    alternates: {
      canonical: `/${tool.slug}`,
    },
    openGraph: {
      type: 'website',
      locale: 'es_PE',
      url: `${SITE_URL}/${tool.slug}`,
      title: tool.seoTitle,
      description: tool.metaDescription,
    },
  };
}

export default async function ToolSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) {
    notFound();
  }

  const related = getRelatedTools(tool);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: tool.name,
        url: `${SITE_URL}/${tool.slug}`,
        description: tool.metaDescription,
        inLanguage: 'es-PE',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'PEN',
        },
        publisher: {
          '@type': 'Organization',
          name: 'BILUZ',
          url: 'https://ebiluz.com/',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: tool.name, item: `${SITE_URL}/${tool.slug}` },
        ],
      },
    ],
  };

  return (
    <div className="space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Migas de pan visibles */}
      <nav aria-label="Migas de pan" className="text-xs sm:text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-primary hover:underline">
              Inicio
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li className="text-muted-foreground">{tool.category}</li>
          <li aria-hidden>
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li aria-current="page" className="font-semibold text-foreground">
            {tool.name}
          </li>
        </ol>
      </nav>

      {/* Cabecera semántica visible sin JS */}
      <header className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{tool.category}</Badge>
          {tool.hasExternalApi ? (
            <Badge variant="outline" className="border-biluz-teal/50 text-accent-accessible">
              Cuota mensual visible
            </Badge>
          ) : (
            <Badge variant="outline" className="text-muted-foreground">
              Cálculo local gratuito
            </Badge>
          )}
          {tool.isNew ? (
            <Badge className="bg-biluz-teal/15 text-accent-accessible hover:bg-biluz-teal/20 border-biluz-teal/40">
              Nuevo
            </Badge>
          ) : null}
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight leading-tight">
          {tool.h1}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-3xl">
          {tool.introParagraph}
        </p>
        {tool.quotaNote ? (
          <p className="text-xs sm:text-sm font-medium text-foreground flex items-center gap-1.5">
            <Info className="h-4 w-4 text-primary shrink-0" aria-hidden />
            {tool.quotaNote}
          </p>
        ) : null}
      </header>

      {/* Isla interactiva cargada bajo demanda */}
      <section aria-label={`Herramienta interactiva: ${tool.name}`}>
        <ToolRegistry toolId={tool.id} />
      </section>

      {/* Contenido explicativo SSR (visible sin JavaScript) */}
      <section aria-labelledby="ejemplo-heading" className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 id="ejemplo-heading" className="text-base sm:text-lg font-bold text-foreground">
            {tool.exampleTitle}
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
            {tool.exampleLines.map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-primary shrink-0" aria-hidden />
            Límites y consideraciones
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
            {tool.limits.map((lim, idx) => (
              <li key={idx}>{lim}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Revisión, fuente oficial y aviso legal */}
      <section
        aria-label="Revisión técnica y fuente oficial"
        className="rounded-xl border border-border bg-muted/40 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs sm:text-sm"
      >
        <div className="space-y-1">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-foreground">
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="h-4 w-4 text-accent-accessible" aria-hidden />
              Revisado por: <strong>{tool.reviewer}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <CalendarDays className="h-4 w-4 text-primary" aria-hidden />
              Fecha de revisión: <strong>{tool.reviewedDate}</strong>
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            Herramienta referencial independiente. BILUZ no es un portal oficial de SUNAT, MEF ni MTPE.
          </p>
        </div>

        <a
          href={tool.officialSourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs sm:text-sm font-semibold text-primary hover:bg-secondary"
        >
          {tool.officialSourceLabel}
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </a>
      </section>

      {/* Herramientas relacionadas */}
      {related.length > 0 ? (
        <section aria-labelledby="relacionadas-heading" className="space-y-3 pt-2">
          <h2 id="relacionadas-heading" className="text-lg font-bold text-foreground">
            Herramientas relacionadas
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {related.map(rel => (
              <Link
                key={rel.id}
                href={`/${rel.slug}`}
                className="group rounded-xl border border-border bg-card p-3.5 hover:border-primary transition-colors flex flex-col justify-between gap-2"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-primary">
                    <ToolIcon name={rel.iconName} className="h-4 w-4 shrink-0" />
                    <span className="text-sm font-bold text-foreground group-hover:text-primary">
                      {rel.shortName}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{rel.shortDescription}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  Ir <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
