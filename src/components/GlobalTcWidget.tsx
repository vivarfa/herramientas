"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, RefreshCw, AlertTriangle, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export const TC_WIDGET_PREF_KEY = 'biluz_tc_widget_enabled_v1';

interface TcData {
  ok: true;
  compra: number;
  venta: number;
  fechaPublicacion: string;
  consultadoEnLima: string;
  fuente: string;
  stale?: boolean;
}

export function GlobalTcWidget() {
  const [enabled, setEnabled] = useState(true);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<TcData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const syncPref = () => {
      try {
        const stored = window.localStorage.getItem(TC_WIDGET_PREF_KEY);
        setEnabled(stored !== 'false');
      } catch {
        setEnabled(true);
      }
    };
    syncPref();
    window.addEventListener('biluz-tc-pref-changed', syncPref);
    return () => window.removeEventListener('biluz-tc-pref-changed', syncPref);
  }, []);

  const loadRate = useCallback(async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(force ? '/api/tipo-cambio?refresh=1' : '/api/tipo-cambio');
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setData(null);
        setError(json?.error ?? 'No se pudo consultar el tipo de cambio en SUNAT.');
      } else {
        setData(json as TcData);
      }
    } catch {
      setData(null);
      setError('Sin conexión con el servicio de tipo de cambio.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && !data && !loading) {
      void loadRate(false);
    }
  }, [open, data, loading, loadRate]);

  if (!enabled) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-10 min-w-[44px] gap-1.5 border-biluz-teal/40 text-foreground hover:bg-secondary px-2.5 sm:px-3"
          aria-label="T.C. — Consultar Tipo de Cambio SUNAT"
        >
          <ArrowLeftRight className="h-4 w-4 text-accent-accessible shrink-0" aria-hidden />
          <span className="font-semibold text-xs sm:text-sm">T.C.</span>
          {data ? (
            <span className="hidden md:inline text-xs tabular-nums text-muted-foreground">
              {data.venta.toFixed(3)}
            </span>
          ) : null}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <ArrowLeftRight className="h-5 w-5 text-accent-accessible" aria-hidden />
            Tipo de Cambio SUNAT
          </DialogTitle>
          <DialogDescription>
            Última cotización pública publicada por SUNAT (no es histórico).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {loading ? (
            <div className="rounded-lg border bg-muted/40 p-5 text-center text-sm text-muted-foreground">
              Consultando SUNAT...
            </div>
          ) : error ? (
            <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground flex gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" aria-hidden />
              <div>
                <p className="font-semibold">Sin verificar en este momento</p>
                <p className="text-muted-foreground mt-0.5">{error}</p>
              </div>
            </div>
          ) : data ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border bg-muted/40 p-3 text-center">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Compra</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                    S/ {data.compra.toFixed(3)}
                  </p>
                </div>
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-center">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Venta</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-primary">
                    S/ {data.venta.toFixed(3)}
                  </p>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-xs text-muted-foreground rounded-lg border p-3 bg-card">
                <div>
                  <dt className="font-semibold text-foreground">Fecha publicación</dt>
                  <dd className="tabular-nums">{data.fechaPublicacion}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-foreground">Consulta (Lima)</dt>
                  <dd className="tabular-nums">{data.consultadoEnLima}</dd>
                </div>
              </dl>
              {data.stale ? (
                <p className="text-xs text-amber-800 dark:text-amber-300">
                  Mostrando última copia guardada por demora temporal en SUNAT.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              className="h-10 gap-1.5"
              onClick={() => void loadRate(true)}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
              Actualizar
            </Button>
            <Button asChild size="sm" className="h-10 gap-1.5">
              <Link href="/tipo-de-cambio" onClick={() => setOpen(false)}>
                Abrir conversor USD/PEN
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Puedes ocultar este botón desde Configuración → Ajustes.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
