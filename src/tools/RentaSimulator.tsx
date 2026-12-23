"use client";

import React, { useMemo } from 'react';
import { AreaChart } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { UIT_HISTORY, getUitByYear } from '@/lib/peruTaxData';
import { formatPEN, parseLocalizedNumber } from '@/lib/format';

function calcProgressiveTax(rentaNeta: number, uit: number) {
  const brackets = [
    { limit: 5 * uit, rate: 0.08, label: 'Hasta 5 UIT (8%)' },
    { limit: 20 * uit, rate: 0.14, label: '5 a 20 UIT (14%)' },
    { limit: 35 * uit, rate: 0.17, label: '20 a 35 UIT (17%)' },
    { limit: 45 * uit, rate: 0.2, label: '35 a 45 UIT (20%)' },
    { limit: Number.POSITIVE_INFINITY, rate: 0.3, label: 'Más de 45 UIT (30%)' },
  ];
  let remaining = Math.max(0, rentaNeta);
  let prev = 0;
  let total = 0;
  const details: Array<{ label: string; base: number; tax: number }> = [];

  for (const b of brackets) {
    if (remaining <= 0) break;
    const span = b.limit - prev;
    const slice = Math.min(remaining, span);
    const tax = slice * b.rate;
    details.push({ label: b.label, base: slice, tax });
    total += tax;
    remaining -= slice;
    prev = b.limit;
  }
  return { total, details };
}

export function RentaSimulator() {
  // Controles totalmente controlados para restaurar preferencias desde localStorage sin sobrescribirlas.
  const [activeTab, setActiveTab] = useLocalStorage<'5ta' | '4ta'>('renta-tab-v2', '5ta');
  const [uitYear, setUitYear] = useLocalStorage('renta-uit-v2', '2026');
  const [sueldoMensualStr, setSueldoMensualStr] = useLocalStorage('renta-5ta-sueldo-v2', '4500');
  const [incluyeGrati, setIncluyeGrati] = useLocalStorage<boolean>('renta-5ta-grati-v2', true);
  const [gastosDedStr, setGastosDedStr] = useLocalStorage('renta-ded3uit-v2', '0');

  const [reciboStr, setReciboStr] = useLocalStorage('renta-4ta-recibo-v2', '2500');
  const [hasSuspension, setHasSuspension] = useLocalStorage<boolean>('renta-4ta-susp-v2', false);

  const uit = getUitByYear(uitYear).value;

  const res5ta = useMemo(() => {
    const sueldo = Math.max(0, Number.isFinite(parseLocalizedNumber(sueldoMensualStr)) ? parseLocalizedNumber(sueldoMensualStr) : 0);
    const ingresosAnuales = sueldo * (incluyeGrati ? 14 : 12);
    const ded7 = 7 * uit;
    const extraMax = 3 * uit;
    const ded3 = Math.min(extraMax, Math.max(0, Number.isFinite(parseLocalizedNumber(gastosDedStr)) ? parseLocalizedNumber(gastosDedStr) : 0));
    const rentaNeta = Math.max(0, ingresosAnuales - ded7 - ded3);
    const tax = calcProgressiveTax(rentaNeta, uit);
    return { ingresosAnuales, ded7, ded3, rentaNeta, impuestoAnual: tax.total, retencionMensual: tax.total / 12, tramos: tax.details };
  }, [sueldoMensualStr, incluyeGrati, gastosDedStr, uit]);

  const res4ta = useMemo(() => {
    const recibo = Math.max(0, Number.isFinite(parseLocalizedNumber(reciboStr)) ? parseLocalizedNumber(reciboStr) : 0);
    const aplicaRet = recibo > 1500 && !hasSuspension;
    const retencion = aplicaRet ? recibo * 0.08 : 0;
    return { recibo, aplicaRet, retencion, neto: recibo - retencion };
  }, [reciboStr, hasSuspension]);

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <AreaChart className="h-5 w-5 text-primary" aria-hidden />
            Simulador de Rentas de Trabajo
          </CardTitle>
          <CardDescription>
            UIT {uitYear}: {formatPEN(uit, 0)} ({getUitByYear(uitYear).norma}).
          </CardDescription>
        </div>
        <div className="w-full sm:w-44">
          <Label htmlFor="renta-uit" className="sr-only">Año UIT</Label>
          <Select value={uitYear} onValueChange={setUitYear}>
            <SelectTrigger id="renta-uit" className="h-10"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.keys(UIT_HISTORY).sort((a, b) => b.localeCompare(a)).map(y => (
                <SelectItem key={y} value={y}>UIT {y} ({formatPEN(UIT_HISTORY[y].value, 0)})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={v => setActiveTab(v as '5ta' | '4ta')} className="space-y-5">
          <TabsList className="grid w-full grid-cols-2 h-auto">
            <TabsTrigger value="5ta" className="min-h-[42px]">5ta Categoría (Planilla)</TabsTrigger>
            <TabsTrigger value="4ta" className="min-h-[42px]">4ta Categoría (Honorarios)</TabsTrigger>
          </TabsList>

          <TabsContent value="5ta" className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="renta-sueldo">Remuneración bruta mensual (S/)</Label>
                <Input id="renta-sueldo" inputMode="decimal" value={sueldoMensualStr} onChange={e => setSueldoMensualStr(e.target.value)} className="h-11 tabular-nums" />
              </div>
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <Switch id="renta-grati" checked={incluyeGrati} onCheckedChange={setIncluyeGrati} />
                <Label htmlFor="renta-grati" className="text-sm cursor-pointer">
                  Incluir 2 gratificaciones anuales (14 sueldos)
                </Label>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="renta-ded3">Gastos deducibles adicionales (máx. 3 UIT = {formatPEN(3 * uit, 0)})</Label>
                <Input id="renta-ded3" inputMode="decimal" value={gastosDedStr} onChange={e => setGastosDedStr(e.target.value)} className="h-11 tabular-nums" />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-2.5" aria-live="polite">
              <div className="rounded-lg border bg-muted/30 p-3 flex justify-between text-sm">
                <span className="text-muted-foreground">Renta bruta anual proyectada</span>
                <span className="font-semibold tabular-nums">{formatPEN(res5ta.ingresosAnuales)}</span>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3 flex justify-between text-sm">
                <span className="text-muted-foreground">Deducción fija (7 UIT) + 3 UIT</span>
                <span className="font-semibold tabular-nums">− {formatPEN(res5ta.ded7 + res5ta.ded3)}</span>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3 flex justify-between text-sm">
                <span className="text-muted-foreground">Renta neta imponible</span>
                <span className="font-bold tabular-nums">{formatPEN(res5ta.rentaNeta)}</span>
              </div>
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-3.5 flex justify-between items-center">
                <span className="text-sm font-bold text-primary">Impuesto anual / Retención mens.</span>
                <span className="text-right">
                  <span className="block text-xl font-bold tabular-nums text-primary">{formatPEN(res5ta.impuestoAnual)}</span>
                  <span className="block text-xs text-muted-foreground tabular-nums">≈ {formatPEN(res5ta.retencionMensual)} / mes</span>
                </span>
              </div>
              {res5ta.tramos.length > 0 ? (
                <div className="rounded-lg border p-3 text-xs space-y-1">
                  {res5ta.tramos.map((t, i) => (
                    <div key={i} className="flex justify-between">
                      <span className="text-muted-foreground">{t.label}</span>
                      <span className="tabular-nums font-medium">{formatPEN(t.tax)}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </TabsContent>

          <TabsContent value="4ta" className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="renta-recibo">Monto del Recibo por Honorarios (S/)</Label>
                <Input id="renta-recibo" inputMode="decimal" value={reciboStr} onChange={e => setReciboStr(e.target.value)} className="h-11 tabular-nums" />
              </div>
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <Switch id="renta-susp" checked={hasSuspension} onCheckedChange={setHasSuspension} />
                <Label htmlFor="renta-susp" className="text-sm cursor-pointer">
                  Cuenta con suspensión de retenciones (Form. 1609)
                </Label>
              </div>
            </div>
            <div className="lg:col-span-6 space-y-2.5" aria-live="polite">
              <div className="rounded-lg border bg-muted/30 p-3 flex justify-between text-sm">
                <span className="text-muted-foreground">Aplica retención 8% (&gt; S/ 1,500)</span>
                <span className="font-semibold">{res4ta.aplicaRet ? 'Sí' : 'No'}</span>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3 flex justify-between text-sm">
                <span className="text-muted-foreground">Retención (8%)</span>
                <span className="font-semibold tabular-nums text-destructive">− {formatPEN(res4ta.retencion)}</span>
              </div>
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 flex justify-between items-center">
                <span className="text-sm font-bold text-primary">Neto a cobrar</span>
                <span className="text-2xl font-bold tabular-nums text-primary">{formatPEN(res4ta.neto)}</span>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
