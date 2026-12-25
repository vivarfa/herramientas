"use client";

import React, { useState } from 'react';
import { RefreshCw, KeyRound, ShieldCheck, Info, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  type QuotaBag,
  getSavedProKey,
  setSavedProKey,
  maskApiKey,
} from '@/lib/biluzApi';
import { formatTimeLima } from '@/lib/format';

interface QuotaBannerProps {
  bag: 'ruc' | 'cpe';
  quota: QuotaBag | null;
  quotaError: string | null;
  loadingQuota: boolean;
  onRefreshQuota: (overrideKey?: string) => void;
  plannedCost: number;
  fieldsDisclosed: string;
}

export function QuotaBanner({
  bag,
  quota,
  quotaError,
  loadingQuota,
  onRefreshQuota,
  plannedCost,
  fieldsDisclosed,
}: QuotaBannerProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [proInput, setProInput] = useState('');
  const [savedMasked, setSavedMasked] = useState(() => (typeof window !== 'undefined' ? maskApiKey(getSavedProKey()) : ''));

  const label = bag === 'ruc' ? 'Consultas RUC' : 'Validaciones CPE';
  const usadas = bag === 'ruc' ? quota?.rucUsadas : quota?.cpeUsadas;
  const restantes = bag === 'ruc' ? quota?.rucRestantes : quota?.cpeRestantes;
  const limite = bag === 'ruc' ? quota?.rucLimite : quota?.cpeLimite;
  const isExhausted = restantes !== null && restantes !== undefined && restantes <= 0;
  const willExceed = restantes !== null && restantes !== undefined && plannedCost > restantes;

  const handleSavePro = () => {
    const clean = proInput.trim();
    if (!clean) return;
    setSavedProKey(clean);
    setSavedMasked(maskApiKey(clean));
    setProInput('');
    onRefreshQuota(clean);
  };

  const handleClearPro = () => {
    setSavedProKey('');
    setSavedMasked('');
    setProInput('');
    onRefreshQuota('');
  };

  return (
    <section
      aria-label={`Estado de cuota mensual para ${label}`}
      className="rounded-lg border bg-card p-3 sm:p-4 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
              <ShieldCheck className="h-4 w-4 text-accent-accessible" aria-hidden />
              Cuota {label}
            </span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-foreground">
              {quota?.isPro ? `Plan ${quota.plan || 'PRO'}` : 'Gratis por IP'}
            </span>
            {quota?.mes ? (
              <span className="text-xs text-muted-foreground tabular-nums">
                Periodo {quota.mes}
              </span>
            ) : null}
          </div>

          {loadingQuota ? (
            <p className="text-xs text-muted-foreground">Consultando saldo real del servidor...</p>
          ) : quotaError ? (
            <p className="text-xs text-amber-800 dark:text-amber-300" role="status">
              Cuota desconocida: {quotaError}
            </p>
          ) : quota && (quota.isUnlimited || (restantes !== null && restantes !== undefined)) ? (
            <p className="text-xs sm:text-sm text-foreground tabular-nums">
              {quota.isPro && quota.cliente ? (
                <span className="font-semibold mr-1.5">{quota.cliente} ·</span>
              ) : null}
              {quota.isUnlimited ? (
                <strong className="text-accent-accessible">Consultas ilimitadas</strong>
              ) : (
                <>
                  Disponibles: <strong className={isExhausted ? 'text-destructive' : 'text-accent-accessible'}>{restantes}</strong>
                  {limite !== null ? ` de ${limite}` : ''}
                  {usadas !== null ? ` (usadas: ${usadas})` : ''}
                </>
              )}
              {plannedCost > 0 && !quota.isUnlimited ? (
                <span className={willExceed ? 'ml-2 font-semibold text-destructive' : 'ml-2 text-muted-foreground'}>
                  · Consumo previsto: {plannedCost}
                </span>
              ) : null}
              {quota.checkedAt ? (
                <span className="ml-2 text-muted-foreground">· Actualizado {formatTimeLima(quota.checkedAt)} (Lima)</span>
              ) : null}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Cuota desconocida aún. Pulsa &ldquo;Actualizar cuota&rdquo; para verificar tu saldo antes de enviar.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-10 gap-1.5"
            onClick={() => onRefreshQuota()}
            disabled={loadingQuota}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingQuota ? 'animate-spin' : ''}`} aria-hidden />
            Actualizar cuota
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-10 gap-1 text-xs text-muted-foreground"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(prev => !prev)}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden />
            {savedMasked ? 'Clave PRO activa' : 'Usar clave API'}
            {drawerOpen ? <ChevronUp className="h-3.5 w-3.5" aria-hidden /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden />}
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground flex items-start gap-1.5">
        <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" aria-hidden />
        <span>
          <strong>Datos enviados al servicio externo:</strong> {fieldsDisclosed} Las bolsas RUC (100/mes) y CPE (100/mes) son independientes por IP.
        </span>
      </p>

      {isExhausted ? (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-foreground">
          <strong>Cuota mensual agotada para {label}.</strong> Se reinicia al iniciar el próximo mes calendario (o puedes usar una clave API PRO opcional si ya cuentas con una). Los documentos sin respuesta no se marcan como válidos.
        </div>
      ) : null}

      {drawerOpen ? (
        <div className="rounded-md border bg-muted/30 p-3 space-y-2.5">
          <div className="text-xs text-muted-foreground">
            Opcional: ingresa tu clave API PRO si ya tienes una suscripción activa. Se guarda únicamente en este navegador y se envía directo al servidor de consultas de BILUZ.
          </div>
          {savedMasked ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                Clave activa: <code className="rounded bg-background px-1.5 py-0.5 font-mono">{savedMasked}</code>
              </span>
              <Button type="button" variant="outline" size="sm" className="h-9 gap-1 text-destructive" onClick={handleClearPro}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                Quitar clave
              </Button>
            </div>
          ) : null}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1">
              <Label htmlFor={`pro-key-${bag}`} className="sr-only">Clave API PRO</Label>
              <Input
                id={`pro-key-${bag}`}
                type="password"
                autoComplete="off"
                placeholder="Pega tu clave API PRO..."
                value={proInput}
                onChange={e => setProInput(e.target.value)}
                className="h-10"
              />
            </div>
            <Button type="button" size="sm" className="h-10" onClick={handleSavePro} disabled={!proInput.trim()}>
              Guardar y verificar
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
