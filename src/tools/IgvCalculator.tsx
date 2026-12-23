"use client";

import React, { useMemo, useState } from 'react';
import { Copy, Check, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { copyToClipboard } from '@/lib/utils';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { calculateIgv, type IgvOrigin } from '@/lib/calculators';
import { parseLocalizedNumber } from '@/lib/format';

export function IgvCalculator() {
  const { toast } = useToast();

  // Conserva claves previas compatibles y evita bucles de redondeo guardando el campo origen.
  const [origin, setOrigin] = useLocalStorage<IgvOrigin>('igv-origin-v2', 'total');
  const [amountStr, setAmountStr] = useLocalStorage<string>('igv-total', '118');
  const [rateStr, setRateStr] = useLocalStorage<string>('igv-rate', '18');
  const [unitsStr, setUnitsStr] = useLocalStorage<string>('igv-units', '');
  const [decimals, setDecimals] = useLocalStorage<string>('igv-decimals', '2');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const dec = useMemo(() => {
    const n = Number.parseInt(decimals, 10);
    return Number.isFinite(n) && n >= 0 && n <= 8 ? n : 2;
  }, [decimals]);

  const parsedAmount = parseLocalizedNumber(amountStr);
  const parsedRate = parseLocalizedNumber(rateStr);
  const parsedUnits = parseLocalizedNumber(unitsStr);

  const invalidAmount = amountStr.trim() !== '' && (!Number.isFinite(parsedAmount) || parsedAmount < 0);
  const invalidRate = !Number.isFinite(parsedRate) || parsedRate < 0 || parsedRate > 100;

  const result = useMemo(
    () =>
      calculateIgv({
        origin,
        amount: invalidAmount ? 0 : (Number.isFinite(parsedAmount) ? parsedAmount : 0),
        ratePct: invalidRate ? 18 : parsedRate,
        units: Number.isFinite(parsedUnits) && parsedUnits > 0 ? parsedUnits : 0,
      }),
    [origin, parsedAmount, parsedRate, parsedUnits, invalidAmount, invalidRate]
  );

  const fmt = (n: number) =>
    n.toLocaleString('es-PE', { minimumFractionDigits: dec, maximumFractionDigits: dec });

  const handleCopy = (text: string, label: string, key: string) => {
    void copyToClipboard(
      text,
      () => {
        setCopiedKey(key);
        toast({ title: 'Copiado', description: `${label} copiado al portapapeles.` });
        setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 1500);
      },
      () => {
        toast({ variant: 'destructive', title: 'No se pudo copiar', description: 'Copia el valor manualmente.' });
      }
    );
  };

  const handleCopyAll = () => {
    const lines = [
      `Base imponible: S/ ${fmt(result.base)}`,
      `IGV (${result.ratePct}%): S/ ${fmt(result.igv)}`,
      `Total con IGV: S/ ${fmt(result.total)}`,
    ];
    if (result.units > 0) {
      lines.push(`Unidades: ${result.units}`);
      lines.push(`Valor unitario (sin IGV): S/ ${fmt(result.unitBasePrice)}`);
      lines.push(`Precio unitario (con IGV): S/ ${fmt(result.unitTotalPrice)}`);
    }
    handleCopy(lines.join('\n'), 'Resumen completo', 'all');
  };

  const handleReset = () => {
    setOrigin('total');
    setAmountStr('118');
    setRateStr('18');
    setUnitsStr('');
    setDecimals('2');
  };

  const originLabel =
    origin === 'total'
      ? 'Monto total con IGV (S/)'
      : origin === 'base'
      ? 'Base imponible sin IGV (S/)'
      : 'Importe de IGV (S/)';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Formulario */}
      <Card className="lg:col-span-7">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg">Datos de cálculo</CardTitle>
          <CardDescription>
            Elige qué importe conoces y escribe el monto. El cálculo se actualiza al instante sin ciclos de redondeo.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Selector de origen */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-foreground">¿Qué importe vas a ingresar?</legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: 'total', label: 'Total (con IGV)' },
                  { id: 'base', label: 'Base (sin IGV)' },
                  { id: 'igv', label: 'Solo IGV' },
                ] as const
              ).map(opt => (
                <Button
                  key={opt.id}
                  type="button"
                  variant={origin === opt.id ? 'default' : 'outline'}
                  className="min-h-[44px] text-sm font-semibold"
                  aria-pressed={origin === opt.id}
                  onClick={() => setOrigin(opt.id)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </fieldset>

          {/* Importe principal */}
          <div className="space-y-1.5">
            <Label htmlFor="igv-amount-input" className="text-sm font-semibold">
              {originLabel}
            </Label>
            <Input
              id="igv-amount-input"
              type="text"
              inputMode="decimal"
              value={amountStr}
              onChange={e => setAmountStr(e.target.value)}
              placeholder="Ej. 118.00"
              aria-invalid={invalidAmount}
              aria-describedby={invalidAmount ? 'igv-amount-error' : undefined}
              className="h-12 text-lg font-semibold tabular-nums"
            />
            {invalidAmount ? (
              <p id="igv-amount-error" role="alert" className="text-xs text-destructive font-medium">
                Ingresa un importe numérico igual o mayor a 0.
              </p>
            ) : null}
          </div>

          {/* Tasa IGV + atajos normativos */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="space-y-1.5 sm:w-32 shrink-0">
                <Label htmlFor="igv-rate-input" className="text-sm font-semibold">
                  Tasa (%)
                </Label>
                <Input
                  id="igv-rate-input"
                  type="text"
                  inputMode="decimal"
                  value={rateStr}
                  onChange={e => setRateStr(e.target.value)}
                  aria-invalid={invalidRate}
                  className="h-11 tabular-nums"
                />
              </div>

              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <Button
                  type="button"
                  variant={rateStr === '18' ? 'default' : 'outline'}
                  size="sm"
                  className="min-h-[44px] whitespace-nowrap"
                  onClick={() => setRateStr('18')}
                >
                  18% General
                </Button>
                <Button
                  type="button"
                  variant={rateStr === '10.5' ? 'default' : 'outline'}
                  size="sm"
                  className="min-h-[44px] whitespace-nowrap"
                  onClick={() => setRateStr('10.5')}
                >
                  10.5% MYPE Rest./Hot.
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              El atajo 10.5% aplica únicamente a MYPE de restaurantes y hoteles que cumplen requisitos de la Ley N.º 31556 / Ley N.º 32219 (IGV 8% + IPM 2.5% en 2026). Para 2027 la norma prevé 15%.
            </p>
          </div>

          {/* Unidades + decimales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="igv-units-input" className="text-sm font-semibold">
                Cantidad de unidades (opcional)
              </Label>
              <Input
                id="igv-units-input"
                type="text"
                inputMode="decimal"
                value={unitsStr}
                onChange={e => setUnitsStr(e.target.value)}
                placeholder="Ej. 5"
                className="h-11 tabular-nums"
              />
            </div>

            <fieldset className="space-y-1.5">
              <legend className="text-sm font-semibold text-foreground">Decimales visibles</legend>
              <div className="grid grid-cols-4 gap-1.5">
                {['2', '4', '6', '8'].map(d => (
                  <Button
                    key={d}
                    type="button"
                    variant={decimals === d ? 'default' : 'outline'}
                    size="sm"
                    className="h-11 tabular-nums"
                    aria-pressed={decimals === d}
                    onClick={() => setDecimals(d)}
                  >
                    {d}
                  </Button>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" className="h-10 gap-1.5" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              Ejemplo S/ 118
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Panel de resultados (inmediatamente visible junto al formulario) */}
      <Card className="lg:col-span-5 border-primary/30 bg-card lg:sticky lg:top-20">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Resultado del cálculo</CardTitle>
          <CardDescription>Cifras tabulares en soles (es-PE).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3" aria-live="polite">
          <ResultLine
            label="Base imponible"
            formatted={`S/ ${fmt(result.base)}`}
            rawCopy={result.base.toFixed(dec)}
            copied={copiedKey === 'base'}
            onCopy={() => handleCopy(result.base.toFixed(dec), 'Base imponible', 'base')}
          />
          <ResultLine
            label={`IGV (${result.ratePct}%)`}
            formatted={`S/ ${fmt(result.igv)}`}
            rawCopy={result.igv.toFixed(dec)}
            copied={copiedKey === 'igv'}
            onCopy={() => handleCopy(result.igv.toFixed(dec), 'IGV', 'igv')}
          />
          <ResultLine
            label="Total con IGV"
            formatted={`S/ ${fmt(result.total)}`}
            rawCopy={result.total.toFixed(dec)}
            copied={copiedKey === 'total'}
            highlight
            onCopy={() => handleCopy(result.total.toFixed(dec), 'Total con IGV', 'total')}
          />

          {result.units > 0 ? (
            <div className="border-t pt-3 space-y-2.5">
              <ResultLine
                label="Valor unitario (sin IGV)"
                formatted={`S/ ${fmt(result.unitBasePrice)}`}
                rawCopy={result.unitBasePrice.toFixed(dec)}
                copied={copiedKey === 'ubase'}
                onCopy={() => handleCopy(result.unitBasePrice.toFixed(dec), 'Valor unitario sin IGV', 'ubase')}
              />
              <ResultLine
                label="Precio unitario (con IGV)"
                formatted={`S/ ${fmt(result.unitTotalPrice)}`}
                rawCopy={result.unitTotalPrice.toFixed(dec)}
                copied={copiedKey === 'utotal'}
                onCopy={() => handleCopy(result.unitTotalPrice.toFixed(dec), 'Precio unitario con IGV', 'utotal')}
              />
            </div>
          ) : null}

          <div className="pt-2">
            <Button type="button" className="w-full h-11 gap-2 font-semibold" onClick={handleCopyAll}>
              {copiedKey === 'all' ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copiedKey === 'all' ? 'Resumen copiado' : 'Copiar resumen completo'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ResultLine({
  label,
  formatted,
  copied,
  highlight = false,
  onCopy,
}: {
  label: string;
  formatted: string;
  rawCopy: string;
  copied: boolean;
  highlight?: boolean;
  onCopy: () => void;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-lg border p-3 ${
        highlight ? 'border-primary/40 bg-primary/5' : 'bg-muted/30'
      }`}
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p
          className={`tabular-nums font-bold whitespace-nowrap overflow-x-auto scrollbar-hide ${
            highlight ? 'text-xl text-primary' : 'text-lg text-foreground'
          }`}
        >
          {formatted}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Copiar ${label}`}
        onClick={onCopy}
        className="h-10 w-10 shrink-0"
      >
        {copied ? <Check className="h-4 w-4 text-accent-accessible" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      </Button>
    </div>
  );
}
