"use client";

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, Star, Clock, X, ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  CATALOGO_HERRAMIENTAS,
  TOOL_CATEGORIES,
  type ToolCategory,
  type CatalogTool,
} from '@/lib/catalogo';
import { normalizeText } from '@/lib/format';
import { ToolIcon } from './ToolIcon';
import { cn } from '@/lib/utils';

const FAVORITES_KEY = 'biluz_favorites_ids_v1';
const RECENTS_KEY = 'biluz_recent_ids_v1';

export function recordRecentTool(id: string) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(RECENTS_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    const next = [id, ...list.filter(x => x !== id)].slice(0, 6);
    window.localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
  } catch {
    // ignorar
  }
}

export function HomeDirectory() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'Todas'>('Todas');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recents, setRecents] = useState<string[]>([]);

  useEffect(() => {
    try {
      const fRaw = window.localStorage.getItem(FAVORITES_KEY);
      if (fRaw) setFavorites(JSON.parse(fRaw));
      const rRaw = window.localStorage.getItem(RECENTS_KEY);
      if (rRaw) setRecents(JSON.parse(rRaw));
    } catch {
      // ignorar
    }
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // ignorar
      }
      return next;
    });
  };

  const filteredTools = useMemo(() => {
    const normQuery = normalizeText(query);
    return CATALOGO_HERRAMIENTAS.filter(tool => {
      if (selectedCategory !== 'Todas' && tool.category !== selectedCategory) return false;
      if (!normQuery) return true;
      const haystack = normalizeText(
        [tool.name, tool.shortName, tool.category, tool.shortDescription, ...tool.searchKeywords].join(' ')
      );
      return haystack.includes(normQuery);
    });
  }, [query, selectedCategory]);

  const favoriteTools = useMemo(
    () => favorites.map(id => CATALOGO_HERRAMIENTAS.find(t => t.id === id)).filter((t): t is CatalogTool => Boolean(t)),
    [favorites]
  );

  const recentTools = useMemo(
    () => recents.map(id => CATALOGO_HERRAMIENTAS.find(t => t.id === id)).filter((t): t is CatalogTool => Boolean(t)),
    [recents]
  );

  const renderCard = (tool: CatalogTool) => {
    const isFav = favorites.includes(tool.id);
    return (
      <article
        key={tool.id}
        className="group relative flex flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-sm hover:border-primary/50 hover:shadow-md transition-colors"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ToolIcon name={tool.iconName} className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-muted-foreground truncate">{tool.category}</p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {tool.isNew ? (
                    <Badge className="bg-biluz-teal/15 text-accent-accessible border-biluz-teal/40 hover:bg-biluz-teal/20 text-[10px] px-1.5 py-0">
                      Nuevo
                    </Badge>
                  ) : null}
                  {tool.hasExternalApi ? (
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-muted-foreground">
                      Cuota mensual
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                      100% local
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => toggleFavorite(tool.id)}
              aria-label={isFav ? `Quitar ${tool.name} de favoritos` : `Agregar ${tool.name} a favoritos`}
              aria-pressed={isFav}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-primary"
            >
              <Star className={cn('h-4 w-4', isFav && 'fill-amber-400 text-amber-500')} aria-hidden />
            </button>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-foreground leading-snug">
              <Link
                href={`/${tool.slug}`}
                className="hover:text-primary focus-visible:outline-primary"
              >
                {tool.name}
              </Link>
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {tool.shortDescription}
            </p>
          </div>
        </div>

        <div className="pt-4 mt-2 border-t border-border/60">
          <Link
            href={`/${tool.slug}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-bold text-primary hover:underline"
          >
            Abrir herramienta
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Buscador y filtros por categoría */}
      <section aria-label="Buscar herramientas" className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden />
            <label htmlFor="buscador-herramientas" className="sr-only">
              Buscar herramienta (tolerante a tildes)
            </label>
            <Input
              id="buscador-herramientas"
              type="search"
              placeholder="Buscar calculadora: igv, sire, ruc, cpe, cts, gratificacion, detraccion..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="pl-9 pr-10 h-11 text-base sm:text-sm"
            />
            {query ? (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-md hover:bg-secondary text-muted-foreground"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por categoría">
          {(['Todas', ...TOOL_CATEGORIES] as const).map(cat => {
            const active = selectedCategory === cat;
            return (
              <Button
                key={cat}
                type="button"
                variant={active ? 'default' : 'outline'}
                size="sm"
                className="min-h-[40px] rounded-full text-xs font-semibold"
                aria-pressed={active}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </Button>
            );
          })}
        </div>
      </section>

      {/* Favoritos (solo si el usuario marcó alguno) */}
      {favoriteTools.length > 0 && !query && selectedCategory === 'Todas' ? (
        <section aria-labelledby="favoritos-heading" className="space-y-3">
          <h2 id="favoritos-heading" className="text-lg font-bold text-foreground flex items-center gap-2">
            <Star className="h-5 w-5 text-amber-500 fill-amber-400" aria-hidden />
            Tus favoritos
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {favoriteTools.map(renderCard)}
          </div>
        </section>
      ) : null}

      {/* Recientes (solo IDs de herramientas, sin importes) */}
      {recentTools.length > 0 && !query && selectedCategory === 'Todas' ? (
        <section aria-labelledby="recientes-heading" className="space-y-2">
          <h2 id="recientes-heading" className="text-sm font-bold text-muted-foreground flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden />
            Usadas recientemente (sin guardar importes)
          </h2>
          <div className="flex flex-wrap gap-2">
            {recentTools.map(t => (
              <Link
                key={t.id}
                href={`/${t.slug}`}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:border-primary/50 hover:bg-secondary"
              >
                <ToolIcon name={t.iconName} className="h-4 w-4 text-primary" />
                {t.shortName}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Directorio completo */}
      <section aria-labelledby="directorio-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="directorio-heading" className="text-xl font-bold text-foreground">
            {selectedCategory === 'Todas' ? 'Todas las herramientas' : selectedCategory} ({filteredTools.length})
          </h2>
          {(query || selectedCategory !== 'Todas') ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9"
              onClick={() => {
                setQuery('');
                setSelectedCategory('Todas');
              }}
            >
              Ver todas
            </Button>
          ) : null}
        </div>

        {filteredTools.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-card p-8 text-center space-y-2">
            <p className="font-semibold text-foreground">No encontramos herramientas para &ldquo;{query}&rdquo;.</p>
            <p className="text-sm text-muted-foreground">Prueba buscando IGV, SIRE, RUC, CPE, CTS, multas o unidades.</p>
            <Button
              type="button"
              variant="outline"
              className="mt-2 h-10"
              onClick={() => {
                setQuery('');
                setSelectedCategory('Todas');
              }}
            >
              Limpiar filtros
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTools.map(renderCard)}
          </div>
        )}
      </section>
    </div>
  );
}
