"use client";

import React, { useMemo } from 'react';
import { Calculator, Info } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { calculateLiquidacion, type LaborRegimen } from '@/lib/calculators';
import { formatPEN, parseLocalizedNumber } from '@/lib/format';

export function LiquidacionBeneficiosCalculator() {
  const [sueldoStr, setSueldoStr] = useLocalStorage('liq-sueldo-v2', '2500');
  const [hasAf, setHasAf] = useLocalStorage<boolean>('liq-af-v2', false);
  const [hasEps, setHasEps] = useLocalStorage<boolean>('liq-eps-v2', false);
  const [regimen, setRegimen] = useLocalStorage<LaborRegimen>('liq-regimen-v2', 'general');
  const [fechaIngreso, setFechaIngreso] = useLocalStorage('liq-ingreso-v2', '2025-01-01');
  const [fechaCese, setFechaCese] = useLocalStorage('liq-cese-v2', '2026-10-31');
  const [vacPendDiasStr, setVacPendDiasStr] = useLocalStorage('liq-vacpend-v2', '0');

  // Remuneración pendiente explícitamente separada para evitar doble suma automática
  const [incluirRemPend, setIncluirRemPend] = useLocalStorage<boolean>('liq-inc-rempend-v2', false);
  const [remPendStr, setRemPendStr] = useLocalStorage('liq-rempend-v2', '0');

  const result = useMemo(
    () =>
      calculateLiquidacion({
        sueldoBase: Number.isFinite(parseLocalizedNumber(sueldoStr)) ? parseLocalizedNumber(sueldoStr) : 0,
        hasAsignacionFamiliar: hasAf,
        hasEps,
        regimen,
        fechaIngreso,
        fechaCese,
        diasVacacionesPendientes: Math.max(0, Number.parseInt(vacPendDiasStr, 10) || 0),
        incluirRemuneracionPendiente: incluirRemPend,
        remuneracionPendienteImpaga: Number.isFinite(parseLocalizedNumber(remPendStr)) ? parseLocalizedNumber(remPendStr) : 0,
      }),
    [sueldoStr, hasAf, hasEps, regimen, fechaIngreso, fechaCese, vacPendDiasStr, incluirRemPend, remPendStr]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calculator className="h-5 w-5 text-primary" aria-hidden />
            Datos del vínculo laboral
          </CardTitle>
          <CardDescription>
            Usa la RMV oficial según la fecha de cese. La remuneración pendiente solo se suma si confirmas que sigue impaga y no fue incluida aparte.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="liq-ingreso">Fecha de ingreso</Label>
              <Input id="liq-ingreso" type="date" value={fechaIngreso} onChange={e => setFechaIngreso(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="liq-cese">Fecha de cese</Label>
              <Input id="liq-cese" type="date" value={fechaCese} onChange={e => setFechaCese(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="liq-sueldo">Sueldo básico mensual (S/)</Label>
              <Input id="liq-sueldo" inputMode="decimal" value={sueldoStr} onChange={e => setSueldoStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="liq-regimen">Régimen laboral</Label>
              <Select value={regimen} onValueChange={v => setRegimen(v as LaborRegimen)}>
                <SelectTrigger id="liq-regimen" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">Régimen General</SelectItem>
                  <SelectItem value="pequena">Pequeña Empresa</SelectItem>
                  <SelectItem value="micro">Microempresa</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Switch id="liq-af" checked={hasAf} onCheckedChange={setHasAf} />
              <Label htmlFor="liq-af" className="text-sm cursor-pointer">
                Asignación familiar (integra la base)
              </Label>
            </div>
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Switch id="liq-eps" checked={hasEps} onCheckedChange={setHasEps} />
              <Label htmlFor="liq-eps" className="text-sm cursor-pointer">
                Afiliado a EPS (6.75%)
              </Label>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="liq-vacpend">Días de vacaciones vencidas/pendientes (opcional)</Label>
            <Input id="liq-vacpend" inputMode="numeric" value={vacPendDiasStr} onChange={e => setVacPendDiasStr(e.target.value)} className="h-11 tabular-nums" />
          </div>

          <div className="rounded-lg border border-primary/25 bg-primary/5 p-3.5 space-y-3">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden />
              <div className="text-xs text-muted-foreground">
                <strong className="text-foreground">Remuneración pendiente del mes (pago adicional opcional):</strong> inclúyela únicamente si corresponde, sigue impaga y no fue liquidada en otra boleta.
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-2">
                <Switch id="liq-inc-rem" checked={incluirRemPend} onCheckedChange={setIncluirRemPend} />
                <Label htmlFor="liq-inc-rem" className="text-sm font-medium cursor-pointer">
                  Sumar remuneración impaga
                </Label>
              </div>
              {incluirRemPend ? (
                <Input
                  aria-label="Monto de remuneración pendiente impaga"
                  inputMode="decimal"
                  value={remPendStr}
                  onChange={e => setRemPendStr(e.target.value)}
                  placeholder="Ej. 800.00"
                  className="h-10 sm:w-44 tabular-nums bg-background"
                />
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5 border-primary/30 lg:sticky lg:top-20">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Resumen de liquidación</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5" aria-live="polite">
          {!result ? (
            <p role="alert" className="text-sm text-destructive">
              Verifica que la fecha de cese sea igual o posterior a la fecha de ingreso.
            </p>
          ) : (
            <>
              <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-xs sm:text-sm">
                <span className="text-muted-foreground">Base computable (inc. A.F. {formatPEN(result.asignacionFamiliarEnBase)})</span>
                <span className="font-semibold tabular-nums">{formatPEN(result.remuneracionComputableBase)}</span>
              </div>
              <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
                <span className="text-muted-foreground">CTS trunca</span>
                <span className="font-semibold tabular-nums">{formatPEN(result.ctsTrunca)}</span>
              </div>
              <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
                <span className="text-muted-foreground">Gratificación trunca ({result.gratiMeses} m.)</span>
                <span className="font-semibold tabular-nums">{formatPEN(result.gratiTrunca)}</span>
              </div>
              <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
                <span className="text-muted-foreground">Bonificación extraordinaria</span>
                <span className="font-semibold tabular-nums">{formatPEN(result.bonoGrati)}</span>
              </div>
              <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
                <span className="text-muted-foreground">Vacaciones truncas ({result.vacPeriodoLabel})</span>
                <span className="font-semibold tabular-nums">{formatPEN(result.vacacionesTruncas)}</span>
              </div>
              {result.vacacionesPendientes > 0 ? (
                <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
                  <span className="text-muted-foreground">Vacaciones pendientes</span>
                  <span className="font-semibold tabular-nums">{formatPEN(result.vacacionesPendientes)}</span>
                </div>
              ) : null}
              {result.remuneracionPendienteAplicada > 0 ? (
                <div className="rounded-lg border bg-muted/30 p-2.5 flex justify-between text-sm">
                  <span className="text-muted-foreground">Remuneración pendiente impaga</span>
                  <span className="font-semibold tabular-nums">{formatPEN(result.remuneracionPendienteAplicada)}</span>
                </div>
              ) : null}
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 flex justify-between items-center mt-2">
                <span className="text-sm font-bold text-primary">Total bruto referencial</span>
                <span className="text-2xl font-bold tabular-nums text-primary">{formatPEN(result.totalBruto)}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                RMV aplicada al cese: {formatPEN(result.rmvUsada.amount)} ({result.rmvUsada.norma}). Antes de descuentos AFP/ONP/Renta 5ta.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
