"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Home, Menu, X } from 'lucide-react';
import { CATALOGO_HERRAMIENTAS, TOOL_CATEGORIES } from '@/lib/catalogo';
import { cn } from '@/lib/utils';
import { ToolIcon } from './ToolIcon';
import { SettingsModal } from './SettingsModal';
import { GlobalTcWidget } from './GlobalTcWidget';
import { GlobalCalculator } from './GlobalCalculator';
import { AdContainer } from './AdContainer';
import { Button } from './ui/button';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const groupedTools = TOOL_CATEGORIES.map(category => ({
    category,
    items: CATALOGO_HERRAMIENTAS.filter(t => t.category === category),
  }));

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <a href="#contenido-principal" className="skip-link">
        Saltar al contenido principal
      </a>

      {/* Header sticky global */}
      <header className="sticky top-0 z-40 h-16 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="flex h-full items-center justify-between gap-2 px-3 sm:px-5 max-w-[1600px] mx-auto">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden h-11 w-11 shrink-0"
              aria-label={mobileMenuOpen ? 'Cerrar menú de herramientas' : 'Abrir menú de herramientas'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMobileMenuOpen(prev => !prev)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            </Button>

            <Link href="/" className="flex items-center gap-2.5 min-w-0 rounded-md focus-visible:outline-primary">
              <Image
                src="/logo.png"
                alt="BILUZ"
                width={36}
                height={36}
                priority
                className="h-9 w-9 rounded-md shrink-0 object-contain"
              />
              <span className="flex flex-col leading-tight min-w-0">
                <span className="font-bold text-base sm:text-lg text-foreground tracking-tight truncate">
                  BILUZ
                </span>
                <span className="hidden sm:inline text-[11px] text-muted-foreground truncate">
                  Herramientas Contables Perú
                </span>
              </span>
            </Link>
          </div>

          <nav aria-label="Accesos rápidos de cabecera" className="hidden md:flex items-center gap-1 text-sm">
            <Link
              href="/calculadora-igv"
              className={cn(
                'px-2.5 py-2 rounded-md font-medium transition-colors whitespace-nowrap',
                pathname === '/calculadora-igv' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-foreground'
              )}
            >
              IGV
            </Link>
            <Link
              href="/analizador-sire"
              className={cn(
                'px-2.5 py-2 rounded-md font-medium transition-colors whitespace-nowrap',
                pathname === '/analizador-sire' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-foreground'
              )}
            >
              SIRE
            </Link>
            <Link
              href="/consulta-ruc-ssco"
              className={cn(
                'px-2.5 py-2 rounded-md font-medium transition-colors whitespace-nowrap',
                pathname === '/consulta-ruc-ssco' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-foreground'
              )}
            >
              RUC/SSCO
            </Link>
            <Link
              href="/validador-cpe"
              className={cn(
                'px-2.5 py-2 rounded-md font-medium transition-colors whitespace-nowrap',
                pathname === '/validador-cpe' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-foreground'
              )}
            >
              CPE
            </Link>
            <Link
              href="/cronograma-sunat"
              className={cn(
                'px-2.5 py-2 rounded-md font-medium transition-colors whitespace-nowrap',
                pathname === '/cronograma-sunat' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-foreground'
              )}
            >
              Cronograma
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <GlobalTcWidget />
            <SettingsModal />
          </div>
        </div>
      </header>

      {/* Menú móvil desplegable con enlaces HTML reales */}
      {mobileMenuOpen ? (
        <div
          id="mobile-nav-drawer"
          className="fixed inset-0 top-16 z-50 lg:hidden bg-background/95 backdrop-blur-sm overflow-y-auto"
        >
          <nav aria-label="Menú completo de herramientas" className="p-4 space-y-5 max-w-lg mx-auto pb-20">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-semibold min-h-[44px]',
                pathname === '/' ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground'
              )}
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden />
              Inicio — Todas las herramientas
            </Link>

            {groupedTools.map(group => (
              <div key={group.category} className="space-y-1.5">
                <p className="px-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {group.category}
                </p>
                <ul className="space-y-1">
                  {group.items.map(tool => {
                    const active = pathname === `/${tool.slug}`;
                    return (
                      <li key={tool.id}>
                        <Link
                          href={`/${tool.slug}`}
                          onClick={() => setMobileMenuOpen(false)}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm min-h-[44px] transition-colors',
                            active
                              ? 'bg-primary text-primary-foreground font-semibold'
                              : 'bg-card text-foreground border border-transparent hover:border-border hover:bg-secondary'
                          )}
                        >
                          <ToolIcon name={tool.iconName} className="h-4 w-4 shrink-0" />
                          <span className="flex-1 truncate">{tool.name}</span>
                          {tool.isNew ? (
                            <span className="rounded bg-biluz-teal/20 px-1.5 py-0.5 text-[10px] font-bold text-foreground">
                              Nuevo
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      ) : null}

      {/* Cuerpo principal: sidebar (desktop) + main único + aside publicitario reservado */}
      <div className="flex-1 flex w-full max-w-[1600px] mx-auto">
        <aside className="hidden lg:flex lg:flex-col lg:w-60 shrink-0 border-r border-border bg-card sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          <nav aria-label="Herramientas BILUZ" className="p-2.5 space-y-2.5">
            <Link
              href="/"
              aria-current={pathname === '/' ? 'page' : undefined}
              className={cn(
                'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-colors min-h-[34px]',
                pathname === '/'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-secondary'
              )}
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden />
              Inicio
            </Link>

            {groupedTools.map(group => (
              <div key={group.category} className="space-y-0.5">
                <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {group.category}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map(tool => {
                    const active = pathname === `/${tool.slug}`;
                    return (
                      <li key={tool.id}>
                        <Link
                          href={`/${tool.slug}`}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'flex items-center gap-2 rounded-md px-2.5 py-1 text-[13px] transition-colors min-h-[31px]',
                            active
                              ? 'bg-primary text-primary-foreground font-semibold'
                              : 'text-foreground/90 hover:bg-secondary hover:text-foreground'
                          )}
                        >
                          <ToolIcon name={tool.iconName} className="h-4 w-4 shrink-0" />
                          <span className="truncate flex-1">{tool.shortName}</span>
                          {tool.isNew ? (
                            <span
                              className={cn(
                                'rounded px-1.5 py-0.5 text-[10px] font-bold',
                                active ? 'bg-white/20 text-white' : 'bg-biluz-teal/15 text-accent-accessible'
                              )}
                            >
                              Nuevo
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        <main
          id="contenido-principal"
          tabIndex={-1}
          className="flex-1 min-w-0 px-3 py-4 sm:px-6 sm:py-6 lg:px-8 focus:outline-none"
        >
          <div className="max-w-5xl mx-auto">{children}</div>
        </main>

        {/* Espacio reservado para publicidad sin CLS */}
        <aside
          aria-label="Espacio publicitario"
          className="hidden xl:block w-[320px] shrink-0 border-l border-border/60 bg-background/50 p-2"
        >
          <div className="sticky top-20 flex justify-center">
            <AdContainer />
          </div>
        </aside>
      </div>

      <footer className="border-t border-border bg-card px-4 py-5">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-muted-foreground text-center sm:text-left space-y-1">
            <p>
              <strong className="text-foreground">BILUZ Herramientas Contables Perú</strong> — Sitio independiente, no es un portal oficial de SUNAT.
            </p>
            <p>
              © {new Date().getFullYear()} BILUZ · Guías en{' '}
              <a
                href="https://ebiluz.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline hover:no-underline"
              >
                ebiluz.com
              </a>
              {' · '}
              Desarrollado por{' '}
              <a
                href="https://www.billcodex.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline hover:no-underline"
              >
                BillCodex
              </a>
            </p>
          </div>
          <div className="shrink-0">
            <GlobalCalculator />
          </div>
        </div>
      </footer>
    </div>
  );
}
