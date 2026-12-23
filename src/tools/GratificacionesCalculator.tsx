"use client";

import React, { useMemo } from 'react';
import { Gift } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { calculateGratificacion, type LaborRegimen } from '@/lib/calculators';
import { formatPEN, parseLocalizedNumber } from '@/lib/format';

export function GratificacionesCalculator() {
  const [sueldoStr, setSueldoStr] = useLocalStorage('grati-sueldo-v2', '2400');
  const [comisStr, setComisStr] = useLocalStorage('grati-comis-v2', '0');
  const [hasAf, setHasAf] = useLocalStorage<boolean>('grati-af-v2', false);
  const [hasEps, setHasEps] = useLocalStorage<boolean>('grati-eps-v2', false);
  const [regimen, setRegimen] = useLocalStorage<LaborRegimen>('grati-regimen-v2', 'general');
  const [startIso, setStartIso] = useLocalStorage('grati-start-v2', '2026-01-01');
  const [endIso, setEndIso] = useLocalStorage('grati-end-v2', '2026-06-30');
  const [faltasStr, setFaltasStr] = useLocalStorage('grati-faltas-v2', '0');

  const result = useMemo(
    () =>
      calculateGratificacion({
        sueldoBase: Number.isFinite(parseLocalizedNumber(sueldoStr)) ? parseLocalizedNumber(sueldoStr) : 0,
        comisionesPromedio: Number.isFinite(parseLocalizedNumber(comisStr)) ? parseLocalizedNumber(comisStr) : 0,
        hasAsignacionFamiliar: hasAf,
        hasEps,
        regimen,
        startIso,
        endIso,
        faltasDias: Math.max(0, Number.parseInt(faltasStr, 10) || 0),
      }),
    [sueldoStr, comisStr, hasAf, hasEps, regimen, startIso, endIso, faltasStr]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Gift className="h-5 w-5 text-primary" aria-hidden />
            Datos del semestre (julio o diciembre)
          </CardTitle>
          <CardDescription>
            Contabiliza meses calendario completos exactos (ej. 01/01 al 30/06 = 6 meses completos).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="grati-start">Inicio del cómputo</Label>
              <Input id="grati-start" type="date" value={startIso} onChange={e => setStartIso(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="grati-end">Fin del semestre / cese</Label>
              <Input id="grati-end" type="date" value={endIso} onChange={e => setEndIso(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="grati-sueldo">Sueldo básico (S/)</Label>
              <Input id="grati-sueldo" inputMode="decimal" value={sueldoStr} onChange={e => setSueldoStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="grati-comis">Prom. comisiones/variables</Label>
              <Input id="grati-comis" inputMode="decimal" value={comisStr} onChange={e => setComisStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="grati-regimen">Régimen laboral</Label>
              <Select value={regimen} onValueChange={v => setRegimen(v as LaborRegimen)}>
                <SelectTrigger id="grati-regimen" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">Régimen General (100%)</SelectItem>
                  <SelectItem value="pequena">Pequeña Empresa (50%)</SelectItem>
                  <SelectItem value="micro">Microempresa (0% — no aplica)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="grati-faltas">Faltas injustificadas (días)</Label>
              <Input id="grati-faltas" inputMode="numeric" value={faltasStr} onChange={e => setFaltasStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Switch id="grati-af" checked={hasAf} onCheckedChange={setHasAf} />
              <Label htmlFor="grati-af" className="text-sm cursor-pointer">
                Asignación familiar ({formatPEN(result.rmvUsada.amount * 0.1)})
              </Label>
            </div>
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Switch id="grati-eps" checked={hasEps} onCheckedChange={setHasEps} />
              <Label htmlFor="grati-eps" className="text-sm cursor-pointer">
                Afiliado a EPS (6.75% vs 9%)
              </Label>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5 border-primary/30 lg:sticky lg:top-20">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Resultado gratificación</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5" aria-live="polite">
          <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
            <span className="text-muted-foreground">Meses calendario completos</span>
            <span className="font-bold tabular-nums">{result.mesesCompletos} / 6</span>
          </div>
          <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
            <span className="text-muted-foreground">Remuneración computable</span>
            <span className="font-semibold tabular-nums">{formatPEN(result.remuneracionComputable)}</span>
          </div>
          {result.descuentoFaltas > 0 ? (
            <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
              <span className="text-muted-foreground">Descuento por faltas</span>
              <span className="font-semibold tabular-nums text-destructive">− {formatPEN(result.descuentoFaltas)}</span>
            </div>
          ) : null}
          <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
            <span className="text-muted-foreground">Gratificación neta</span>
            <span className="font-bold tabular-nums">{formatPEN(result.gratificacion)}</span>
          </div>
          <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
            <span className="text-muted-foreground">Bonif. extraordinaria ({result.bonoRatePct}%)</span>
            <span className="font-semibold tabular-nums text-accent-accessible">{formatPEN(result.bonificacion)}</span>
          </div>
          <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 flex justify-between items-center mt-2">
            <span className="text-sm font-bold text-primary">Total a recibir</span>
            <span className="text-2xl font-bold tabular-nums text-primary">{formatPEN(result.total)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
