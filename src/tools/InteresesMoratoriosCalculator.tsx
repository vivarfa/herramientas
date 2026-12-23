"use client";

import React, { useMemo } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { calculateTim, isLeapYear } from '@/lib/calculators';
import { formatPEN, parseLocalizedNumber } from '@/lib/format';
import { TIM_HISTORY } from '@/lib/peruTaxData';

export function InteresesMoratoriosCalculator() {
  const [montoStr, setMontoStr] = useLocalStorage('tim-monto-v2', '1000');
  const [vencStr, setVencStr] = useLocalStorage('tim-vencimiento-v2', '2026-10-16');
  const [pagoStr, setPagoStr] = useLocalStorage('tim-pago-v2', '2026-11-15');

  const result = useMemo(
    () =>
      calculateTim({
        monto: parseLocalizedNumber(montoStr),
        fechaVencimiento: vencStr,
        fechaPago: pagoStr,
      }),
    [montoStr, vencStr, pagoStr]
  );

  const touchesLeap = useMemo(() => {
    const y1 = Number.parseInt(vencStr.slice(0, 4), 10);
    const y2 = Number.parseInt(pagoStr.slice(0, 4), 10);
    if (!Number.isFinite(y1) || !Number.isFinite(y2)) return false;
    for (let y = y1; y <= y2; y += 1) {
      if (isLeapYear(y)) return true;
    }
    return false;
  }, [vencStr, pagoStr]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5 text-primary" aria-hidden />
              Datos de la deuda tributaria
            </CardTitle>
            <CardDescription>
              Aplica tramos históricos verificados de la TIM (desde julio 2001) con días calendario exactos (incluye 29 de febrero en años bisiestos).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tim-monto">Tributo o multa insoluta (S/)</Label>
              <Input id="tim-monto" inputMode="decimal" value={montoStr} onChange={e => setMontoStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tim-venc">Fecha de vencimiento</Label>
                <Input id="tim-venc" type="date" value={vencStr} onChange={e => setVencStr(e.target.value)} className="h-11 tabular-nums" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tim-pago">Fecha proyectada de pago</Label>
                <Input id="tim-pago" type="date" value={pagoStr} onChange={e => setPagoStr(e.target.value)} className="h-11 tabular-nums" />
              </div>
            </div>
            {touchesLeap ? (
              <p className="text-xs text-muted-foreground">
                El rango seleccionado incluye año bisiesto; los días se cuentan por calendario UTC exacto.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6 border-primary/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Resultado moratorio</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3" aria-live="polite">
            {!result.ok ? (
              <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm flex gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" aria-hidden />
                <span>{result.error}</span>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">Días mora</p>
                    <p className="text-xl font-bold tabular-nums">{result.diasMora}</p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">Intereses TIM</p>
                    <p className="text-lg font-bold tabular-nums text-foreground">{formatPEN(result.intereses)}</p>
                  </div>
                  <div className="rounded-lg border border-primary/40 bg-primary/5 p-3">
                    <p className="text-xs font-semibold text-primary">Total</p>
                    <p className="text-lg font-bold tabular-nums text-primary">{formatPEN(result.total)}</p>
                  </div>
                </div>

                {result.tramos.length > 0 ? (
                  <div className="table-scroll-container">
                    <table className="w-full text-xs border-collapse min-w-[440px]">
                      <thead>
                        <tr className="bg-secondary text-left border-b">
                          <th className="p-2">Tramo</th>
                          <th className="p-2 text-right">Días</th>
                          <th className="p-2 text-right">TIM mens.</th>
                          <th className="p-2 text-right">Interés</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.tramos.map((t, i) => (
                          <tr key={i} className="border-b">
                            <td className="p-2 tabular-nums">{t.desde} al {t.hasta}</td>
                            <td className="p-2 text-right tabular-nums">{t.dias}</td>
                            <td className="p-2 text-right tabular-nums">{t.timMensualPct.toFixed(3)}%</td>
                            <td className="p-2 text-right tabular-nums font-semibold">{formatPEN(t.interes)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-accent-accessible font-medium">Sin días de mora (pago dentro del vencimiento).</p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold">Histórico oficial TIM (Moneda Nacional)</CardTitle>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 sm:pt-0">
          <div className="table-scroll-container">
            <table className="w-full text-xs border-collapse min-w-[400px]">
              <thead>
                <tr className="bg-muted text-left border-b">
                  <th className="p-2">Vigente desde</th>
                  <th className="p-2 text-right">TIM Mensual</th>
                  <th className="p-2 text-right">TIM Diaria</th>
                  <th className="p-2">Norma</th>
                </tr>
              </thead>
              <tbody>
                {[...TIM_HISTORY].reverse().map(row => (
                  <tr key={row.effectiveFrom} className="border-b">
                    <td className="p-2 tabular-nums">{row.effectiveFrom}</td>
                    <td className="p-2 text-right tabular-nums">{(row.monthlyRate * 100).toFixed(2)}%</td>
                    <td className="p-2 text-right tabular-nums">{((row.monthlyRate / 30) * 100).toFixed(4)}%</td>
                    <td className="p-2 text-muted-foreground">{row.norma}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
