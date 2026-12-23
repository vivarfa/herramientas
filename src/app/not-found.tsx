import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CATALOGO_HERRAMIENTAS } from '@/lib/catalogo';

export default function NotFound() {
  const popular = CATALOGO_HERRAMIENTAS.filter(t => t.priority);

  return (
    <div className="max-w-2xl mx-auto py-12 space-y-6 text-center">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-primary">
        <Search className="h-7 w-7" aria-hidden />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-wider text-accent-accessible">Error 404</p>
        <h1 className="text-3xl font-bold text-foreground">Página no encontrada</h1>
        <p className="text-muted-foreground">
          La ruta solicitada no existe o fue reubicada. Elige una de las herramientas contables de BILUZ:
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {popular.map(tool => (
          <Link
            key={tool.id}
            href={`/${tool.slug}`}
            className="rounded-lg border bg-card px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary min-h-[44px] inline-flex items-center"
          >
            {tool.name}
          </Link>
        ))}
      </div>
      <div>
        <Button asChild className="h-11 gap-2">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver al inicio
          </Link>
        </Button>
      </div>
    </div>
  );
}
