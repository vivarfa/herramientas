"use client";

import React, { useMemo, useState } from 'react';
import { Wallet, AlertTriangle, CheckCircle2, Info, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DETRACCION_CATALOGO } from '@/lib/peruTaxData';
import { calculateDetraccion } from '@/lib/calculators';
import { formatPEN, parseLocalizedNumber } from '@/lib/format';
import { useLocalStorage } from '@/hooks/use-local-storage';

export function DetraccionesCalculator() {
  const [code, setCode] = useLocalStorage('detraccion-code-v2', '022');
  const [amountStr, setAmountStr] = useLocalStorage('detraccion-amount-v2', '1000');
  const [customPctStr, setCustomPctStr] = useState('');

  const amount = parseLocalizedNumber(amountStr);
  const customPct = customPctStr.trim() ? parseLocalizedNumber(customPctStr) : undefined;

  const result = useMemo(
    () =>
      calculateDetraccion({
        code,
        amount: Number.isFinite(amount) && amount >= 0 ? amount : 0,
        customPct: customPct !== undefined && Number.isFinite(customPct) ? customPct : undefined,
      }),
    [code, amount, customPct]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Wallet className="h-5 w-5 text-primary" aria-hidden />
            Datos de la operación SPOT
          </CardTitle>
          <CardDescription>
            Simula cualquier monto sin bloqueos universales por S/ 700. El aviso se ajusta al umbral específico del código elegido.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="spot-code">Código de bien o servicio (Catálogo SUNAT 001–099)</Label>
            <Select
              value={code}
              onValueChange={v => {
                setCode(v);
                setCustomPctStr('');
              }}
            >
              <SelectTrigger id="spot-code" className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-80">
                {DETRACCION_CATALOGO.map(item => (
                  <SelectItem key={item.code} value={item.code}>
                    {item.code} — {item.label} ({item.pct}%)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="spot-amount">Importe total de la operación (S/)</Label>
              <Input
                id="spot-amount"
                inputMode="decimal"
                value={amountStr}
                onChange={e => setAmountStr(e.target.value)}
                placeholder="Ej. 1000.00"
                className="h-11 tabular-nums text-base"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="spot-pct">Tasa (%) — opcional para simular otra</Label>
              <Input
                id="spot-pct"
                inputMode="decimal"
                value={customPctStr}
                onChange={e => setCustomPctStr(e.target.value)}
                placeholder={`Por defecto: ${result.item.pct}%`}
                className="h-11 tabular-nums"
              />
            </div>
          </div>

          <div
            role="status"
            className={`rounded-lg border p-3.5 text-xs sm:text-sm flex gap-2 ${
              result.thresholdStatus === 'debajo'
                ? 'border-amber-500/50 bg-amber-500/10'
                : result.thresholdStatus === 'igual'
                ? 'border-amber-600/50 bg-amber-500/15'
                : result.thresholdStatus === 'encima'
                ? 'border-biluz-teal/50 bg-biluz-teal/10'
                : 'border-primary/30 bg-primary/5'
            }`}
          >
            {result.thresholdStatus === 'debajo' || result.thresholdStatus === 'igual' ? (
              <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden />
            ) : result.thresholdStatus === 'encima' ? (
              <CheckCircle2 className="h-5 w-5 text-accent-accessible shrink-0 mt-0.5" aria-hidden />
            ) : (
              <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden />
            )}
            <div className="space-y-1">
              <p className="font-semibold text-foreground">
                Código {result.item.code} ({result.item.effectiveNote}) — Umbral:{' '}
                {result.item.thresholdPen > 0 ? `> S/ ${result.item.thresholdPen.toFixed(2)}` : 'Sin piso S/ 700'}
              </p>
              <p className="text-muted-foreground">{result.thresholdMessage}</p>
              <a
                href={result.item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Ver tabla oficial SUNAT <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5 border-primary/30 lg:sticky lg:top-20">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Resultado de la detracción</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3" aria-live="polite">
          <div className="rounded-lg border bg-muted/30 p-3 flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Detracción exacta ({result.pct}%)</span>
            <span className="font-bold tabular-nums text-foreground">{formatPEN(result.detraccionExacta)}</span>
          </div>
          <div className="rounded-lg border border-primary/40 bg-primary/5 p-3.5 flex justify-between items-center">
            <span className="text-sm font-semibold text-primary">Depósito BN (redondeo sol entero)</span>
            <span className="text-2xl font-bold tabular-nums text-primary">{formatPEN(result.detraccionRedondeada, 0)}</span>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3 flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Neto a pagar al proveedor</span>
            <span className="text-xl font-bold tabular-nums text-foreground">{formatPEN(result.netoAPagar)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
