"use client";

import React, { useMemo } from 'react';
import { Plane } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { LABOR_REGIME_FACTORS, type LaborRegimen } from '@/lib/calculators';
import { getAsignacionFamiliarForDate } from '@/lib/peruTaxData';
import { formatPEN, parseLocalizedNumber } from '@/lib/format';

export function VacacionesCalculator() {
  const [sueldoStr, setSueldoStr] = useLocalStorage('vac-sueldo-v2', '1800');
  const [hasAf, setHasAf] = useLocalStorage<boolean>('vac-af-v2', false);
  const [regimen, setRegimen] = useLocalStorage<LaborRegimen>('vac-regimen-v2', 'general');
  const [mesesStr, setMesesStr] = useLocalStorage('vac-meses-v2', '6');
  const [diasStr, setDiasStr] = useLocalStorage('vac-dias-v2', '0');
  const [descPctStr, setDescPctStr] = useLocalStorage('vac-desc-v2', '13');
  const [refDate, setRefDate] = useLocalStorage('vac-date-v2', '2026-12-22');

  const result = useMemo(() => {
    const base = Math.max(0, Number.isFinite(parseLocalizedNumber(sueldoStr)) ? parseLocalizedNumber(sueldoStr) : 0);
    const afInfo = getAsignacionFamiliarForDate(refDate);
    const af = hasAf ? afInfo.amount : 0;
    const computable = base + af;
    const factor = LABOR_REGIME_FACTORS[regimen].vacFactor;
    const meses = Math.max(0, Number.parseInt(mesesStr, 10) || 0);
    const dias = Math.max(0, Number.parseInt(diasStr, 10) || 0);
    const bruto = ((computable / 12) * meses + (computable / 360) * dias) * factor;
    const descPct = Math.max(0, Math.min(30, Number.isFinite(parseLocalizedNumber(descPctStr)) ? parseLocalizedNumber(descPctStr) : 0));
    const descuento = bruto * (descPct / 100);
    return { af, computable, factor, bruto, descPct, descuento, neto: bruto - descuento, rmv: afInfo.rmv };
  }, [sueldoStr, hasAf, regimen, mesesStr, diasStr, descPctStr, refDate]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plane className="h-5 w-5 text-primary" aria-hidden />
            Datos de vacaciones truncas
          </CardTitle>
          <CardDescription>
            Régimen General: 30 días/año (100%). Pequeña y Microempresa: 15 días/año (50%).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="vac-regimen">Régimen laboral</Label>
              <Select value={regimen} onValueChange={v => setRegimen(v as LaborRegimen)}>
                <SelectTrigger id="vac-regimen" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">Régimen General (30 días)</SelectItem>
                  <SelectItem value="pequena">Pequeña Empresa (15 días)</SelectItem>
                  <SelectItem value="micro">Microempresa (15 días)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vac-date">Fecha de cese / cálculo</Label>
              <Input id="vac-date" type="date" value={refDate} onChange={e => setRefDate(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="vac-sueldo">Sueldo básico mensual (S/)</Label>
              <Input id="vac-sueldo" inputMode="decimal" value={sueldoStr} onChange={e => setSueldoStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vac-desc">Descuento ONP/AFP (% referencial)</Label>
              <Input id="vac-desc" inputMode="decimal" value={descPctStr} onChange={e => setDescPctStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="vac-meses">Meses truncos</Label>
              <Input id="vac-meses" inputMode="numeric" value={mesesStr} onChange={e => setMesesStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vac-dias">Días truncos</Label>
              <Input id="vac-dias" inputMode="numeric" value={diasStr} onChange={e => setDiasStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border p-3">
            <Switch id="vac-af" checked={hasAf} onCheckedChange={setHasAf} />
            <Label htmlFor="vac-af" className="text-sm cursor-pointer">
              Asignación familiar vigente ({formatPEN(result.rmv.amount * 0.1)})
            </Label>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5 border-primary/30 lg:sticky lg:top-20">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Resultado vacaciones</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5" aria-live="polite">
          <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
            <span className="text-muted-foreground">Remuneración computable</span>
            <span className="font-semibold tabular-nums">{formatPEN(result.computable)}</span>
          </div>
          <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
            <span className="text-muted-foreground">Vacaciones truncas brutas</span>
            <span className="font-bold tabular-nums">{formatPEN(result.bruto)}</span>
          </div>
          <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
            <span className="text-muted-foreground">Descuento previsional ({result.descPct}%)</span>
            <span className="font-semibold tabular-nums text-destructive">− {formatPEN(result.descuento)}</span>
          </div>
          <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 flex justify-between items-center mt-2">
            <span className="text-sm font-bold text-primary">Neto estimado</span>
            <span className="text-2xl font-bold tabular-nums text-primary">{formatPEN(result.neto)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
