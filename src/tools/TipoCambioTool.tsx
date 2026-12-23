"use client";

import React, { useEffect, useState, useCallback } from 'react';
import { ArrowLeftRight, RefreshCw, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { formatPEN, formatUSD, parseLocalizedNumber } from '@/lib/format';

interface TcResponse {
  ok: true;
  compra: number;
  venta: number;
  fechaPublicacion: string;
  consultadoEnLima: string;
  fuente: string;
  stale?: boolean;
}

export function TipoCambioTool() {
  const [data, setData] = useState<TcResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [amountStr, setAmountStr] = useState('100');
  const [direction, setDirection] = useState<'usd_to_pen' | 'pen_to_usd'>('usd_to_pen');
  const [rateType, setRateType] = useState<'venta' | 'compra'>('venta');

  const fetchRate = useCallback(async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(force ? '/api/tipo-cambio?refresh=1' : '/api/tipo-cambio');
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setData(null);
        setError(json?.error ?? 'Servicio de SUNAT no disponible en este momento.');
      } else {
        setData(json as TcResponse);
      }
    } catch {
      setData(null);
      setError('Error de red al consultar /api/tipo-cambio.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRate(false);
  }, [fetchRate]);

  const amount = parseLocalizedNumber(amountStr);
  const rate = data ? (rateType === 'venta' ? data.venta : data.compra) : null;
  const converted =
    rate && Number.isFinite(amount) && amount >= 0
      ? direction === 'usd_to_pen'
        ? amount * rate
        : amount / rate
      : null;

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ArrowLeftRight className="h-5 w-5 text-primary" aria-hidden />
              Última cotización publicada por SUNAT
            </CardTitle>
            <CardDescription>
              El feed TXT público entrega únicamente el último tipo de cambio (no es histórico).
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-10 gap-1.5 shrink-0"
            onClick={() => void fetchRate(true)}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
            Actualizar
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <p className="text-sm text-muted-foreground py-4">Consultando última cotización...</p>
          ) : error ? (
            <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm flex gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0" aria-hidden />
              <div>
                <p className="font-semibold">Sin verificar en este momento</p>
                <p className="text-muted-foreground">{error}</p>
              </div>
            </div>
          ) : data ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border bg-muted/40 p-5 text-center">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Compra</p>
                  <p className="mt-1 text-3xl font-bold tabular-nums text-foreground">
                    S/ {data.compra.toFixed(3)}
                  </p>
                </div>
                <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 text-center">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Venta</p>
                  <p className="mt-1 text-3xl font-bold tabular-nums text-primary">
                    S/ {data.venta.toFixed(3)}
                  </p>
                </div>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-lg border bg-card p-3 text-xs">
                <div>
                  <dt className="font-semibold text-foreground">Fecha de publicación</dt>
                  <dd className="text-muted-foreground tabular-nums">{data.fechaPublicacion}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-foreground">Hora de consulta (Lima)</dt>
                  <dd className="text-muted-foreground tabular-nums">{data.consultadoEnLima}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-foreground">Fuente</dt>
                  <dd className="text-muted-foreground">{data.fuente}</dd>
                </div>
              </dl>
            </>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Conversor rápido USD / PEN</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="tc-amount">Monto ({direction === 'usd_to_pen' ? 'US$' : 'S/'})</Label>
              <Input
                id="tc-amount"
                inputMode="decimal"
                value={amountStr}
                onChange={e => setAmountStr(e.target.value)}
                className="h-11 tabular-nums text-base"
              />
            </div>

            <div className="flex gap-1.5">
              <Button
                type="button"
                variant={rateType === 'compra' ? 'default' : 'outline'}
                className="flex-1 h-11"
                onClick={() => setRateType('compra')}
              >
                Compra
              </Button>
              <Button
                type="button"
                variant={rateType === 'venta' ? 'default' : 'outline'}
                className="flex-1 h-11"
                onClick={() => setRateType('venta')}
              >
                Venta
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              className="h-11 gap-2"
              onClick={() => setDirection(d => (d === 'usd_to_pen' ? 'pen_to_usd' : 'usd_to_pen'))}
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden />
              {direction === 'usd_to_pen' ? 'USD → PEN' : 'PEN → USD'}
            </Button>
          </div>

          <div aria-live="polite" className="rounded-xl border border-primary/25 bg-primary/5 p-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Equivalente ({rateType})
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums text-primary">
              {converted !== null
                ? direction === 'usd_to_pen'
                  ? formatPEN(converted, 2)
                  : formatUSD(converted, 2)
                : '—'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
