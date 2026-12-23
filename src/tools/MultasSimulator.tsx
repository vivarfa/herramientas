"use client";

import React, { useMemo } from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { UIT_HISTORY, UIT_2027_NOTE } from '@/lib/peruTaxData';
import {
  calculateMulta,
  MULTAS_CONFIG,
  type MultaInfraccion,
  type MultaRegimen,
  type SubsanacionTipo,
} from '@/lib/calculators';
import { formatPEN, parseLocalizedNumber } from '@/lib/format';

export function MultasSimulator() {
  const [uitYear, setUitYear] = useLocalStorage('multas-uit-year-v2', '2026');
  const [regimen, setRegimen] = useLocalStorage<MultaRegimen>('multas-regimen-v2', 'General');
  const [infraccion, setInfraccion] = useLocalStorage<MultaInfraccion>('multas-infraccion-v2', '176_1');
  const [subsanacion, setSubsanacion] = useLocalStorage<SubsanacionTipo>('multas-subsanacion-v2', 'Voluntaria');
  const [conPago, setConPago] = useLocalStorage<boolean>('multas-conpago-v2', true);
  const [tributoStr, setTributoStr] = useLocalStorage('multas-tributo-v2', '1000');
  const [inaStr, setInaStr] = useLocalStorage('multas-ina-v2', '100000');

  const cfg = MULTAS_CONFIG[infraccion];
  const result = useMemo(
    () =>
      calculateMulta({
        uitYear,
        regimen,
        infraccion,
        subsanacion,
        conPago,
        tributoOmitido: Number.isFinite(parseLocalizedNumber(tributoStr)) ? parseLocalizedNumber(tributoStr) : 0,
        ingresosNetos: Number.isFinite(parseLocalizedNumber(inaStr)) ? parseLocalizedNumber(inaStr) : 0,
      }),
    [uitYear, regimen, infraccion, subsanacion, conPago, tributoStr, inaStr]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldAlert className="h-5 w-5 text-primary" aria-hidden />
            Parámetros de la infracción
          </CardTitle>
          <CardDescription>
            Vincula régimen, UIT verificada (2021–2026), gradualidad con/sin pago y mínimo legal del 5% UIT.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="multa-uit">Año UIT (oficial)</Label>
              <Select value={uitYear} onValueChange={setUitYear}>
                <SelectTrigger id="multa-uit" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(UIT_HISTORY).sort((a, b) => b.localeCompare(a)).map(y => (
                    <SelectItem key={y} value={y}>{y} — {formatPEN(UIT_HISTORY[y].value, 0)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="multa-regimen">Régimen tributario</Label>
              <Select value={regimen} onValueChange={v => setRegimen(v as MultaRegimen)}>
                <SelectTrigger id="multa-regimen" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="General">Régimen General</SelectItem>
                  <SelectItem value="MYPE">MYPE Tributario</SelectItem>
                  <SelectItem value="Especial (RER)">Régimen Especial (RER)</SelectItem>
                  <SelectItem value="Nuevo RUS (NRUS)">Nuevo RUS (NRUS)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="multa-inf">Infracción</Label>
            <Select value={infraccion} onValueChange={v => setInfraccion(v as MultaInfraccion)}>
              <SelectTrigger id="multa-inf" className="h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(MULTAS_CONFIG) as MultaInfraccion[]).map(k => (
                  <SelectItem key={k} value={k}>{MULTAS_CONFIG[k].titulo}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {cfg.tieneTributoOmitido && regimen !== 'Nuevo RUS (NRUS)' ? (
            <div className="space-y-1.5">
              <Label htmlFor="multa-tributo">Tributo omitido (S/)</Label>
              <Input id="multa-tributo" inputMode="decimal" value={tributoStr} onChange={e => setTributoStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
          ) : null}

          {cfg.requiereINA && (regimen === 'General' || regimen === 'MYPE') ? (
            <div className="space-y-1.5">
              <Label htmlFor="multa-ina">Ingresos netos anuales — IN (S/)</Label>
              <Input id="multa-ina" inputMode="decimal" value={inaStr} onChange={e => setInaStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="multa-sub">Subsanación</Label>
              <Select value={subsanacion} onValueChange={v => setSubsanacion(v as SubsanacionTipo)}>
                <SelectTrigger id="multa-sub" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Voluntaria">Voluntaria (antes de notificación)</SelectItem>
                  <SelectItem value="Inducida">Inducida (tras notificación)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3 rounded-lg border px-3 h-11 sm:mt-6">
              <Switch id="multa-conpago" checked={conPago} onCheckedChange={setConPago} />
              <Label htmlFor="multa-conpago" className="text-xs sm:text-sm cursor-pointer">
                {conPago ? 'Con pago' : 'Sin pago'}
              </Label>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">{UIT_2027_NOTE}</p>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5 border-primary/30 lg:sticky lg:top-20">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Resultado simulado</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3" aria-live="polite">
          <div className="rounded-lg border bg-muted/30 p-3 flex justify-between text-sm">
            <span className="text-muted-foreground">UIT {result.uitYear}</span>
            <span className="font-semibold tabular-nums">{formatPEN(result.uitValue)}</span>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3 flex justify-between text-sm gap-2">
            <span className="text-muted-foreground">Base ({result.baseLabel})</span>
            <span className="font-semibold tabular-nums">{formatPEN(result.multaOriginal)}</span>
          </div>
          {result.aplicaMinimoLegal ? (
            <p className="text-xs rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-foreground">
              Se aplicó el mínimo legal referencial del 5% de la UIT ({formatPEN(result.minimoLegal5PctUit)}).
            </p>
          ) : null}
          <div className="rounded-lg border bg-muted/30 p-3 flex justify-between text-sm">
            <span className="text-muted-foreground">Rebaja gradualidad ({result.porcentajeRebaja}%)</span>
            <span className="font-semibold tabular-nums text-accent-accessible">− {formatPEN(result.montoRebaja)}</span>
          </div>
          <div className="rounded-lg border border-primary/40 bg-primary/5 p-3.5 flex justify-between items-center">
            <span className="text-sm font-bold text-primary">Multa rebajada (sin TIM)</span>
            <span className="text-2xl font-bold tabular-nums text-primary">{formatPEN(result.multaFinal)}</span>
          </div>
          <div role="note" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs flex gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden />
            <span>{result.advertencia}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
