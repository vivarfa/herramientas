"use client";

import React, { useMemo } from 'react';
import { Landmark } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { calculateCts, type LaborRegimen } from '@/lib/calculators';
import { RMV_2027_NOTE } from '@/lib/peruTaxData';
import { formatPEN, parseLocalizedNumber } from '@/lib/format';

export function CtsCalculator() {
  const [sueldoStr, setSueldoStr] = useLocalStorage('cts-sueldo-v2', '2000');
  const [gratiStr, setGratiStr] = useLocalStorage('cts-grati-v2', '2000');
  const [comisStr, setComisStr] = useLocalStorage('cts-comis-v2', '0');
  const [hasAf, setHasAf] = useLocalStorage<boolean>('cts-af-v2', false);
  const [regimen, setRegimen] = useLocalStorage<LaborRegimen>('cts-regimen-v2', 'general');
  const [mesesStr, setMesesStr] = useLocalStorage('cts-meses-v2', '6');
  const [diasStr, setDiasStr] = useLocalStorage('cts-dias-v2', '0');
  const [refDate, setRefDate] = useLocalStorage('cts-refdate-v2', '2026-10-31');

  const result = useMemo(
    () =>
      calculateCts({
        sueldoBase: Number.isFinite(parseLocalizedNumber(sueldoStr)) ? parseLocalizedNumber(sueldoStr) : 0,
        ultimaGratificacion: Number.isFinite(parseLocalizedNumber(gratiStr)) ? parseLocalizedNumber(gratiStr) : 0,
        comisionesPromedio: Number.isFinite(parseLocalizedNumber(comisStr)) ? parseLocalizedNumber(comisStr) : 0,
        hasAsignacionFamiliar: hasAf,
        regimen,
        meses: Math.max(0, Number.parseInt(mesesStr, 10) || 0),
        dias: Math.max(0, Number.parseInt(diasStr, 10) || 0),
        refDateIso: refDate,
      }),
    [sueldoStr, gratiStr, comisStr, hasAf, regimen, mesesStr, diasStr, refDate]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Landmark className="h-5 w-5 text-primary" aria-hidden />
            Datos para depósito CTS
          </CardTitle>
          <CardDescription>
            Aplica RMV histórica según la fecha de cierre del semestre (desde 01/10/2026: S/ 1,230 → A.F. S/ 123.00).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cts-regimen">Régimen laboral</Label>
              <Select value={regimen} onValueChange={v => setRegimen(v as LaborRegimen)}>
                <SelectTrigger id="cts-regimen" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">Régimen General (100%)</SelectItem>
                  <SelectItem value="pequena">Pequeña Empresa (50%)</SelectItem>
                  <SelectItem value="micro">Microempresa (0% — no aplica)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cts-refdate">Fecha cierre de semestre</Label>
              <Input id="cts-refdate" type="date" value={refDate} onChange={e => setRefDate(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cts-sueldo">Sueldo básico mensual (S/)</Label>
              <Input id="cts-sueldo" inputMode="decimal" value={sueldoStr} onChange={e => setSueldoStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cts-grati">Última gratificación percibida (S/)</Label>
              <Input id="cts-grati" inputMode="decimal" value={gratiStr} onChange={e => setGratiStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cts-comis">Prom. comisiones/horas extra</Label>
              <Input id="cts-comis" inputMode="decimal" value={comisStr} onChange={e => setComisStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cts-meses">Meses computables</Label>
              <Input id="cts-meses" inputMode="numeric" value={mesesStr} onChange={e => setMesesStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cts-dias">Días adicionales</Label>
              <Input id="cts-dias" inputMode="numeric" value={diasStr} onChange={e => setDiasStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border p-3">
            <Switch id="cts-af" checked={hasAf} onCheckedChange={setHasAf} />
            <Label htmlFor="cts-af" className="text-sm cursor-pointer">
              Incluye Asignación Familiar (10% de RMV vigente {formatPEN(result.rmvUsada.amount, 0)} = {formatPEN(result.rmvUsada.amount * 0.1)})
            </Label>
          </div>
          <p className="text-xs text-muted-foreground">{RMV_2027_NOTE}</p>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5 border-primary/30 lg:sticky lg:top-20">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Resultado CTS</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5" aria-live="polite">
          <Row label="Asignación familiar" value={formatPEN(result.asignacionFamiliar)} />
          <Row label="1/6 de gratificación" value={formatPEN(result.sextoGrati)} />
          <Row label="Remuneración computable" value={formatPEN(result.remuneracionComputable)} />
          <Row label={`Por ${mesesStr || 0} mes(es)`} value={formatPEN(result.porMeses)} />
          <Row label={`Por ${diasStr || 0} día(s)`} value={formatPEN(result.porDias)} />
          <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 flex justify-between items-center mt-2">
            <span className="text-sm font-bold text-primary">Depósito CTS estimado</span>
            <span className="text-2xl font-bold tabular-nums text-primary">{formatPEN(result.total)}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Base RMV aplicada: {formatPEN(result.rmvUsada.amount)} ({result.rmvUsada.norma}).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  );
}
