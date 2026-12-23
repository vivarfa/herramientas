"use client";

import React, { useMemo, useState } from 'react';
import { Briefcase, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { getUitByYear } from '@/lib/peruTaxData';
import { formatPEN, parseLocalizedNumber, roundTo } from '@/lib/format';

export function RegimenesSimulator() {
  // Control explícito por campo de origen (mensual vs anual) para evitar ciclos de redondeo.
  const [origin, setOrigin] = useState<'mensual' | 'anual'>('mensual');
  const [ingMensualStr, setIngMensualStr] = useState('10000');
  const [ingAnualStr, setIngAnualStr] = useState('120000');
  const [comMensualStr, setComMensualStr] = useState('5000');
  const [comAnualStr, setComAnualStr] = useState('60000');

  const uit = getUitByYear('2026').value; // 5500

  const handleIngMensual = (val: string) => {
    setOrigin('mensual');
    setIngMensualStr(val);
    const n = parseLocalizedNumber(val);
    if (Number.isFinite(n) && n >= 0) setIngAnualStr(String(roundTo(n * 12, 2)));
  };
  const handleIngAnual = (val: string) => {
    setOrigin('anual');
    setIngAnualStr(val);
    const n = parseLocalizedNumber(val);
    if (Number.isFinite(n) && n >= 0) setIngMensualStr(String(roundTo(n / 12, 2)));
  };
  const handleComMensual = (val: string) => {
    setOrigin('mensual');
    setComMensualStr(val);
    const n = parseLocalizedNumber(val);
    if (Number.isFinite(n) && n >= 0) setComAnualStr(String(roundTo(n * 12, 2)));
  };
  const handleComAnual = (val: string) => {
    setOrigin('anual');
    setComAnualStr(val);
    const n = parseLocalizedNumber(val);
    if (Number.isFinite(n) && n >= 0) setComMensualStr(String(roundTo(n / 12, 2)));
  };

  const ingAnual = useMemo(() => {
    const m = parseLocalizedNumber(ingMensualStr);
    const a = parseLocalizedNumber(ingAnualStr);
    return origin === 'mensual' ? (Number.isFinite(m) ? Math.max(0, m * 12) : 0) : (Number.isFinite(a) ? Math.max(0, a) : 0);
  }, [origin, ingMensualStr, ingAnualStr]);

  const comAnual = useMemo(() => {
    const m = parseLocalizedNumber(comMensualStr);
    const a = parseLocalizedNumber(comAnualStr);
    return origin === 'mensual' ? (Number.isFinite(m) ? Math.max(0, m * 12) : 0) : (Number.isFinite(a) ? Math.max(0, a) : 0);
  }, [origin, comMensualStr, comAnualStr]);

  const ingMensual = ingAnual / 12;
  const comMensual = comAnual / 12;
  const utilidadAnual = Math.max(0, ingAnual - comAnual);
  const igvAnual = Math.max(0, (ingAnual - comAnual) * 0.18);

  const cards = useMemo(() => {
    const nrusOk = ingMensual <= 8000 && comMensual <= 8000;
    const nrusCuota = ingMensual <= 5000 && comMensual <= 5000 ? 20 : 50;

    const rerOk = ingAnual <= 525000 && comAnual <= 525000;
    const rerRentaAnual = ingAnual * 0.015;

    const rmtOk = ingAnual <= 1700 * uit;
    const tramo15Uit = Math.min(utilidadAnual, 15 * uit);
    const exceso15Uit = Math.max(0, utilidadAnual - 15 * uit);
    const rmtRentaAnual = tramo15Uit * 0.1 + exceso15Uit * 0.295;

    const rgRentaAnual = utilidadAnual * 0.295;

    return [
      {
        name: 'Nuevo RUS (NRUS)',
        ok: nrusOk,
        limitLabel: 'Tope S/ 8,000/mes (solo boletas)',
        rentaAnual: nrusOk ? nrusCuota * 12 : null,
        igvAnual: nrusOk ? 0 : null,
        totalAnual: nrusOk ? nrusCuota * 12 : null,
        note: nrusOk ? `Cuota fija mensual: ${formatPEN(nrusCuota, 0)}` : 'Supera tope mensual de S/ 8,000.',
      },
      {
        name: 'Régimen Especial (RER)',
        ok: rerOk,
        limitLabel: 'Tope S/ 525,000/año (ingresos o compras)',
        rentaAnual: rerOk ? rerRentaAnual : null,
        igvAnual: rerOk ? igvAnual : null,
        totalAnual: rerOk ? rerRentaAnual + igvAnual : null,
        note: rerOk ? '1.5% cancelatorio mensual (no presenta DDJJ anual).' : 'Supera tope anual de S/ 525,000.',
      },
      {
        name: 'MYPE Tributario (RMT)',
        ok: rmtOk,
        limitLabel: `Tope 1,700 UIT (${formatPEN(1700 * uit, 0)})`,
        rentaAnual: rmtOk ? rmtRentaAnual : null,
        igvAnual: rmtOk ? igvAnual : null,
        totalAnual: rmtOk ? rmtRentaAnual + igvAnual : null,
        note: rmtOk ? '10% hasta 15 UIT de utilidad y 29.5% sobre el exceso.' : 'Supera las 1,700 UIT anuales.',
      },
      {
        name: 'Régimen General (RG)',
        ok: true,
        limitLabel: 'Sin límite de ingresos',
        rentaAnual: rgRentaAnual,
        igvAnual,
        totalAnual: rgRentaAnual + igvAnual,
        note: '29.5% anual sobre la renta neta imponible.',
      },
    ];
  }, [ingMensual, comMensual, ingAnual, comAnual, utilidadAnual, igvAnual, uit]);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Briefcase className="h-5 w-5 text-primary" aria-hidden />
            Ingresa tus ingresos y compras estimados
          </CardTitle>
          <CardDescription>
            Edita el campo mensual o el anual; el valor complementario se calcula según tu edición sin ciclos de redondeo. UIT 2026: {formatPEN(uit, 0)}.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="reg-ing-m">Ventas / ingresos (mensual)</Label>
            <Input id="reg-ing-m" inputMode="decimal" value={ingMensualStr} onChange={e => handleIngMensual(e.target.value)} className="h-11 tabular-nums" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-ing-a">Ventas / ingresos (anual)</Label>
            <Input id="reg-ing-a" inputMode="decimal" value={ingAnualStr} onChange={e => handleIngAnual(e.target.value)} className="h-11 tabular-nums" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-com-m">Compras / gastos (mensual)</Label>
            <Input id="reg-com-m" inputMode="decimal" value={comMensualStr} onChange={e => handleComMensual(e.target.value)} className="h-11 tabular-nums" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-com-a">Compras / gastos (anual)</Label>
            <Input id="reg-com-a" inputMode="decimal" value={comAnualStr} onChange={e => handleComAnual(e.target.value)} className="h-11 tabular-nums" />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map(c => (
          <Card key={c.name} className={c.ok ? 'border-border' : 'border-amber-500/40 bg-amber-500/5'}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{c.name}</CardTitle>
                <Badge variant={c.ok ? 'secondary' : 'outline'} className="gap-1 shrink-0">
                  {c.ok ? <CheckCircle2 className="h-3.5 w-3.5 text-accent-accessible" aria-hidden /> : <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden />}
                  {c.ok ? 'Elegible' : 'Excede tope'}
                </Badge>
              </div>
              <CardDescription className="text-xs">{c.limitLabel}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {c.ok && c.totalAnual !== null ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Impuesto a la Renta anual</span>
                    <span className="font-semibold tabular-nums">{formatPEN(c.rentaAnual ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">IGV estimado anual (18%)</span>
                    <span className="font-semibold tabular-nums">{formatPEN(c.igvAnual ?? 0)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="font-bold text-primary">Carga tributaria total est.</span>
                    <span className="font-bold tabular-nums text-primary">{formatPEN(c.totalAnual)}</span>
                  </div>
                </>
              ) : null}
              <p className="text-xs text-muted-foreground pt-1">{c.note}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
