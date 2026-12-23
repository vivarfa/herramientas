"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  SearchCheck,
  Upload,
  Download,
  AlertTriangle,
  ShieldCheck,
  Square,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { QuotaBanner } from '@/components/QuotaBanner';
import {
  fetchQuotaStatus,
  queryRucBatch,
  type QuotaBag,
  type RucRecord,
  RUC_CACHE_STORAGE,
} from '@/lib/biluzApi';
import { resolveDepartamentoFromUbigeo } from '@/lib/peruTaxData';
import { sanitizeExcelCell, sanitizeSheetName, validateFile, FILE_LIMITS } from '@/lib/security';
import { formatPEN } from '@/lib/format';
import { analyzeSireText, type SireModule } from '@/lib/sireEngine';

interface SscoMatch {
  ruc: string;
  razonSocial: string;
  resolucion: string;
  fechaEmision: string;
  fechaFirme: string;
  fechaPublicacion: string;
}

interface SscoMeta {
  verified: boolean;
  totalRegistros?: number;
  lastModified?: string;
  fechaPublicacionMax?: string;
  error?: string;
}

interface EnrichedRow extends RucRecord {
  sscoStatus: 'ssco' | 'sin_coincidencias' | 'sin_verificar';
  ssco?: SscoMatch;
  docCount?: number;
  totalAmount?: number;
  roleLabel?: string;
}

function extractRucsFromText(text: string): string[] {
  const matches = String(text ?? '').match(/\b(10|15|17|20)\d{9}\b/g) ?? [];
  return Array.from(new Set(matches));
}

export function ConsultaRucSsco() {
  const [quota, setQuota] = useState<QuotaBag | null>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [loadingQuota, setLoadingQuota] = useState(false);

  const [singleRuc, setSingleRuc] = useState('');
  const [batchText, setBatchText] = useState('');
  const [sireSummary, setSireSummary] = useState<Map<string, { count: number; total: number; role: string }>>(new Map());
  const [sireFileInfo, setSireFileInfo] = useState<string | null>(null);

  const [results, setResults] = useState<EnrichedRow[]>([]);
  const [sscoMeta, setSscoMeta] = useState<SscoMeta>({ verified: false });
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterAlert, setFilterAlert] = useState<'todos' | 'ssco' | 'no_habido'>('todos');
  const [persistOptIn, setPersistOptIn] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const refreshQuota = useCallback(async (overrideKey?: string) => {
    setLoadingQuota(true);
    setQuotaError(null);
    const res = await fetchQuotaStatus({
      overrideKey: overrideKey === '' ? '' : overrideKey || undefined,
    });
    setLoadingQuota(false);
    if (res.ok) {
      setQuota(res.quota);
    } else {
      setQuotaError(res.error);
    }
  }, []);

  useEffect(() => {
    void refreshQuota();
    // Cargar metadatos SSCO sin descargar padrón completo al navegador
    fetch('/api/ssco-padron')
      .then(r => r.json())
      .then((d: SscoMeta) => setSscoMeta(d))
      .catch(() => setSscoMeta({ verified: false, error: 'No se pudo consultar el padrón oficial SSCO.' }));
  }, [refreshQuota]);

  useEffect(() => {
    if (!persistOptIn) return;
    try {
      const payload = {
        savedAt: new Date().toISOString(),
        expiresInHours: 24,
        results,
      };
      window.localStorage.setItem(RUC_CACHE_STORAGE, JSON.stringify(payload));
    } catch {
      // ignorar
    }
  }, [persistOptIn, results]);

  const handleLoadOptionalCache = () => {
    try {
      const raw = window.localStorage.getItem(RUC_CACHE_STORAGE);
      if (!raw) {
        setStatusMsg('No hay caché opcional guardado en este navegador.');
        return;
      }
      const parsed = JSON.parse(raw) as { savedAt?: string; results?: EnrichedRow[] };
      if (!Array.isArray(parsed.results)) return;
      const ageMs = parsed.savedAt ? Date.now() - new Date(parsed.savedAt).getTime() : 0;
      if (ageMs > 24 * 60 * 60 * 1000) {
        window.localStorage.removeItem(RUC_CACHE_STORAGE);
        setStatusMsg('El caché anterior expiró (más de 24 h) y fue eliminado.');
        return;
      }
      setResults(parsed.results);
      setStatusMsg(`Se restauraron ${parsed.results.length} resultado(s) de caché local.`);
    } catch {
      setErrorMsg('No se pudo leer el caché local.');
    }
  };

  const handleClearCache = () => {
    try {
      window.localStorage.removeItem(RUC_CACHE_STORAGE);
    } catch {
      // ignorar
    }
    setPersistOptIn(false);
    setResults([]);
    setStatusMsg('Resultados en memoria y caché opcional eliminados.');
  };

  const executeConsulta = async (
    targetRucs: string[],
    sireMeta?: Map<string, { count: number; total: number; role: string }>
  ) => {
    const clean = Array.from(new Set(targetRucs.map(r => r.replace(/\D/g, '')).filter(r => r.length === 11)));
    if (clean.length === 0) {
      setErrorMsg('Ingresa al menos un RUC válido de 11 dígitos.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(`Verificando ${clean.length} RUC(s) contra padrón SSCO y servicio RUC...`);

    // 1. Verificación SSCO (gratuita vía ruta servidor BILUZ, sin consumir cuota API RUC)
    let sscoMap = new Map<string, SscoMatch>();
    let sscoOk = false;
    try {
      const sscoRes = await fetch('/api/ssco-padron', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rucs: clean }),
        signal: controller.signal,
      });
      const sscoJson = await sscoRes.json().catch(() => null);
      if (sscoRes.ok && sscoJson?.verified) {
        sscoOk = true;
        setSscoMeta({
          verified: true,
          totalRegistros: sscoJson.totalRegistros,
          lastModified: sscoJson.lastModified,
          fechaPublicacionMax: sscoJson.fechaPublicacionMax,
        });
        for (const m of (sscoJson.matches ?? []) as SscoMatch[]) {
          sscoMap.set(m.ruc, m);
        }
      } else {
        setSscoMeta({
          verified: false,
          error: sscoJson?.error ?? 'No se pudo verificar el padrón oficial SSCO.',
        });
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setLoading(false);
        setStatusMsg('Consulta cancelada.');
        return;
      }
      setSscoMeta({ verified: false, error: 'Error de red al verificar padrón SSCO.' });
    }

    // 2. Consulta RUC en lotes (consume cuota mensual del servicio externo)
    const apiRes = await queryRucBatch(clean, { signal: controller.signal });
    setLoading(false);

    if (!apiRes.ok) {
      setErrorMsg(apiRes.error);
      // Aun si falla la API de ficha RUC, mostramos honestamente el resultado SSCO si estuvo verificado
      const partialRows: EnrichedRow[] = clean.map(ruc => {
        const match = sscoMap.get(ruc);
        const sire = sireMeta?.get(ruc);
        return {
          ruc,
          status: apiRes.quotaExhausted ? 'cuota_agotada' : 'sin_respuesta',
          error: apiRes.error,
          sscoStatus: sscoOk ? (match ? 'ssco' : 'sin_coincidencias') : 'sin_verificar',
          ssco: match,
          docCount: sire?.count,
          totalAmount: sire?.total,
          roleLabel: sire?.role,
        };
      });
      setResults(partialRows);
      setStatusMsg(
        sscoOk
          ? `Padrón SSCO verificado (${sscoMap.size} alerta/s), pero la ficha RUC no devolvió datos.`
          : 'No se pudo completar la ficha RUC ni verificar el padrón SSCO.'
      );
      void refreshQuota();
      return;
    }

    const enriched: EnrichedRow[] = apiRes.records.map(rec => {
      const match = sscoMap.get(rec.ruc);
      const sire = sireMeta?.get(rec.ruc);
      const dept = rec.departamento || resolveDepartamentoFromUbigeo(rec.ubigeo);
      return {
        ...rec,
        departamento: dept || rec.departamento,
        sscoStatus: sscoOk ? (match ? 'ssco' : 'sin_coincidencias') : 'sin_verificar',
        ssco: match,
        docCount: sire?.count,
        totalAmount: sire?.total,
        roleLabel: sire?.role,
      };
    });

    setResults(enriched);
    setStatusMsg(`Consulta finalizada: ${enriched.length} RUC(s) revisados. Alertas SSCO: ${sscoMap.size}.`);
    void refreshQuota();
  };

  const handleBatchFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const valid = validateFile(file, ['.txt', '.csv', '.xls', '.xlsx'], FILE_LIMITS.maxExcelBytes);
    if (!valid.ok) {
      setErrorMsg(valid.error);
      return;
    }
    setErrorMsg(null);
    if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) {
      const XLSX = await import('xlsx');
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
      const first = wb.Sheets[wb.SheetNames[0]];
      const csv = XLSX.utils.sheet_to_csv(first);
      const rucs = extractRucsFromText(csv);
      setBatchText(rucs.join('\n'));
      setStatusMsg(`Se extrajeron ${rucs.length} RUC(s) únicos desde ${file.name}.`);
    } else {
      const text = await file.text();
      const rucs = extractRucsFromText(text);
      setBatchText(rucs.join('\n'));
      setStatusMsg(`Se extrajeron ${rucs.length} RUC(s) únicos desde ${file.name}.`);
    }
  };

  const handleSireFile = async (e: React.ChangeEvent<HTMLInputElement>, mod: SireModule) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const valid = validateFile(file, ['.txt', '.csv'], FILE_LIMITS.maxSireBytes);
    if (!valid.ok) {
      setErrorMsg(valid.error);
      return;
    }
    setErrorMsg(null);
    const text = await file.text();
    const analysis = analyzeSireText(text, file.name, mod);
    const map = new Map<string, { count: number; total: number; role: string }>();
    const roleLabel = mod === 'compras' ? 'Proveedor (emisor)' : 'Cliente (receptor)';

    for (const r of analysis.records) {
      const ruc = r.nroDocTercero.replace(/\D/g, '');
      if (ruc.length !== 11) continue;
      const cur = map.get(ruc) ?? { count: 0, total: 0, role: roleLabel };
      cur.count += 1;
      cur.total += r.total;
      map.set(ruc, cur);
    }

    setSireSummary(map);
    setSireFileInfo(
      `${file.name} (${mod === 'compras' ? 'RCE Compras' : 'RVIE Ventas'}): ${map.size} RUC(s) únicos de ${analysis.reconciliation.filasProcesadas} comprobantes.`
    );
  };

  const handleExportExcel = async () => {
    if (results.length === 0) return;
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    const detail: Array<Array<string | number>> = [
      ['RUC', 'Razón Social', 'Estado', 'Condición', 'Ubigeo', 'Departamento', 'Dirección', 'Alerta SSCO', 'Resolución SSCO', 'Fecha Pub. SSCO', 'Rol SIRE', 'Comprobantes', 'Importe Total', 'Observación'],
    ];
    for (const r of results) {
      const sscoLabel =
        r.sscoStatus === 'ssco'
          ? 'ALERTA SSCO'
          : r.sscoStatus === 'sin_coincidencias'
          ? 'Sin coincidencias'
          : 'Sin verificar';
      detail.push([
        sanitizeExcelCell(r.ruc),
        sanitizeExcelCell(r.razonSocial ?? ''),
        sanitizeExcelCell(r.estado ?? ''),
        sanitizeExcelCell(r.condicion ?? ''),
        sanitizeExcelCell(r.ubigeo ?? ''),
        sanitizeExcelCell(r.departamento ?? ''),
        sanitizeExcelCell(r.direccion ?? ''),
        sscoLabel,
        sanitizeExcelCell(r.ssco?.resolucion ?? ''),
        sanitizeExcelCell(r.ssco?.fechaPublicacion ?? ''),
        sanitizeExcelCell(r.roleLabel ?? ''),
        r.docCount ?? '',
        r.totalAmount !== undefined ? Number(r.totalAmount.toFixed(2)) : '',
        sanitizeExcelCell(r.error ?? ''),
      ]);
    }
    const wsDetail = XLSX.utils.aoa_to_sheet(detail);
    XLSX.utils.book_append_sheet(wb, wsDetail, sanitizeSheetName('Detalle RUC SSCO'));

    const summary: Array<Array<string | number>> = [
      ['Resumen Auditoría RUC y SSCO — BILUZ'],
      ['Total RUCs únicos consultados', results.length],
      ['Alertas SSCO detectadas', results.filter(r => r.sscoStatus === 'ssco').length],
      ['No Habidos / No Hallados', results.filter(r => /NO HABIDO|NO HALLADO/i.test(r.condicion ?? '')).length],
      ['Padrón SSCO verificado', sscoMeta.verified ? 'SÍ' : 'NO (Sin verificar)'],
      ['Fecha máx. publicación SSCO', sanitizeExcelCell(sscoMeta.fechaPublicacionMax ?? 'Desconocida')],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summary);
    XLSX.utils.book_append_sheet(wb, wsSummary, sanitizeSheetName('Resumen'));
    XLSX.writeFile(wb, `BILUZ_RUC_SSCO_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const batchRucs = extractRucsFromText(batchText);
  const filteredResults = results.filter(r => {
    if (filterAlert === 'ssco') return r.sscoStatus === 'ssco';
    if (filterAlert === 'no_habido') return /NO HABIDO|NO HALLADO/i.test(r.condicion ?? '');
    return true;
  });
  const countAlerts = results.filter(r => r.sscoStatus === 'ssco').length;
  const countReviewed = results.filter(r => r.status === 'ok' || r.status === 'no_encontrado').length;

  return (
    <div className="space-y-5">
      <QuotaBanner
        bag="ruc"
        quota={quota}
        quotaError={quotaError}
        loadingQuota={loadingQuota}
        onRefreshQuota={k => void refreshQuota(k)}
        plannedCost={Math.max(batchRucs.length, singleRuc.replace(/\D/g, '').length === 11 ? 1 : 0)}
        fieldsDisclosed="Únicamente el/los número(s) de RUC (11 dígitos) para ficha SUNAT y cruce local con el padrón SSCO oficial."
      />

      {/* Estado del padrón oficial SSCO */}
      <div className="rounded-lg border bg-card p-3.5 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-start gap-2">
          {sscoMeta.verified ? (
            <ShieldCheck className="h-5 w-5 text-accent-accessible shrink-0 mt-0.5" aria-hidden />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" aria-hidden />
          )}
          <div>
            <p className="font-semibold text-foreground">
              {sscoMeta.verified
                ? `Padrón SSCO oficial disponible (${sscoMeta.totalRegistros ?? 0} registros)`
                : 'Padrón SSCO: Sin verificar'}
            </p>
            <p className="text-xs text-muted-foreground">
              {sscoMeta.verified
                ? `Última publicación en archivo: ${sscoMeta.fechaPublicacionMax || 'No reportada'}${sscoMeta.lastModified ? ` · Modificado: ${sscoMeta.lastModified}` : ''}`
                : sscoMeta.error ?? 'Ante indisponibilidad de SUNAT, el resultado se marca como "Sin verificar" (nunca "Sin coincidencias").'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Label htmlFor="persist-ruc" className="text-xs text-muted-foreground cursor-pointer">
            Guardar en navegador (24 h)
          </Label>
          <Switch id="persist-ruc" checked={persistOptIn} onCheckedChange={setPersistOptIn} />
        </div>
      </div>

      {/* KPIs reales */}
      {results.length > 0 ? (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border bg-card p-3 text-center">
            <p className="text-xs text-muted-foreground font-semibold">RUCs únicos</p>
            <p className="text-2xl font-bold tabular-nums text-foreground">{results.length}</p>
          </div>
          <div className="rounded-lg border bg-card p-3 text-center">
            <p className="text-xs text-muted-foreground font-semibold">Ficha revisada</p>
            <p className="text-2xl font-bold tabular-nums text-primary">{countReviewed}</p>
          </div>
          <div className="rounded-lg border bg-card p-3 text-center">
            <p className="text-xs text-muted-foreground font-semibold">Alertas SSCO</p>
            <p className={`text-2xl font-bold tabular-nums ${countAlerts > 0 ? 'text-destructive' : 'text-accent-accessible'}`}>
              {sscoMeta.verified ? countAlerts : '—'}
            </p>
          </div>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <SearchCheck className="h-5 w-5 text-primary" aria-hidden />
            Seleccionar modalidad de consulta
          </CardTitle>
          <CardDescription>
            Consulta individual, masiva (pegado o Excel/CSV/TXT) o auditoría de RUCs únicos desde archivos SIRE. No se deduce DNI automáticamente de RUC 10.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="individual" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3 h-auto">
              <TabsTrigger value="individual" className="min-h-[42px]">Individual</TabsTrigger>
              <TabsTrigger value="masiva" className="min-h-[42px]">Masiva / Excel</TabsTrigger>
              <TabsTrigger value="sire" className="min-h-[42px]">Auditoría SIRE</TabsTrigger>
            </TabsList>

            <TabsContent value="individual" className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="single-ruc-input">Número de RUC (11 dígitos)</Label>
                  <Input
                    id="single-ruc-input"
                    inputMode="numeric"
                    maxLength={11}
                    placeholder="Ej. 20100000001"
                    value={singleRuc}
                    onChange={e => setSingleRuc(e.target.value.replace(/\D/g, ''))}
                    className="h-11 tabular-nums"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button
                    type="button"
                    className="h-11 w-full sm:w-auto"
                    disabled={loading}
                    onClick={() => void executeConsulta([singleRuc])}
                  >
                    {loading ? 'Consultando...' : 'Consultar RUC + SSCO'}
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="masiva" className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="batch-ruc-textarea">
                    Pega RUCs (detectados únicos: <strong className="tabular-nums">{batchRucs.length}</strong>)
                  </Label>
                  <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border bg-secondary px-3 py-1.5 text-xs font-semibold hover:bg-muted">
                    <Upload className="h-3.5 w-3.5" aria-hidden />
                    Cargar XLS/XLSX/CSV/TXT
                    <input
                      type="file"
                      accept=".txt,.csv,.xls,.xlsx"
                      className="sr-only"
                      onChange={e => void handleBatchFile(e)}
                    />
                  </label>
                </div>
                <Textarea
                  id="batch-ruc-textarea"
                  rows={5}
                  placeholder="20100000001&#10;20200000002"
                  value={batchText}
                  onChange={e => setBatchText(e.target.value)}
                  className="font-mono text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  className="h-11"
                  disabled={loading || batchRucs.length === 0}
                  onClick={() => void executeConsulta(batchRucs)}
                >
                  Consultar {batchRucs.length} RUC(s)
                </Button>
                <Button type="button" variant="outline" className="h-11" onClick={handleLoadOptionalCache}>
                  Restaurar caché (si existe)
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="sire" className="space-y-3">
              <p className="text-xs sm:text-sm text-muted-foreground">
                Sube tu propuesta TXT/CSV de SIRE para extraer RUCs únicos con conteo de comprobantes e importe total (distinguiendo emisor en Compras y receptor en Ventas). El archivo se lee localmente.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 px-4 py-3 text-sm font-semibold text-primary hover:bg-primary/10">
                  <Upload className="h-4 w-4" aria-hidden />
                  Cargar RCE Compras (Emisor)
                  <input type="file" accept=".txt,.csv" className="sr-only" onChange={e => void handleSireFile(e, 'compras')} />
                </label>
                <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-biluz-teal/60 bg-biluz-teal/5 px-4 py-3 text-sm font-semibold text-foreground hover:bg-biluz-teal/15">
                  <Upload className="h-4 w-4" aria-hidden />
                  Cargar RVIE Ventas (Receptor)
                  <input type="file" accept=".txt,.csv" className="sr-only" onChange={e => void handleSireFile(e, 'ventas')} />
                </label>
              </div>
              {sireFileInfo ? (
                <div className="rounded-lg border bg-muted/40 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm">
                  <span>{sireFileInfo}</span>
                  <Button
                    type="button"
                    className="h-10 shrink-0"
                    disabled={loading || sireSummary.size === 0}
                    onClick={() => void executeConsulta(Array.from(sireSummary.keys()), sireSummary)}
                  >
                    Auditar {sireSummary.size} RUC(s)
                  </Button>
                </div>
              ) : null}
            </TabsContent>
          </Tabs>

          {loading ? (
            <div className="mt-4 flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="h-10 gap-1.5" onClick={() => abortRef.current?.abort()}>
                <Square className="h-3.5 w-3.5" aria-hidden />
                Cancelar
              </Button>
            </div>
          ) : null}

          {errorMsg ? (
            <div role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground flex gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" aria-hidden />
              <span>{errorMsg}</span>
            </div>
          ) : null}
          {statusMsg ? (
            <p role="status" aria-live="polite" className="mt-3 text-xs sm:text-sm text-muted-foreground">
              {statusMsg}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Tabla de resultados */}
      {results.length > 0 ? (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-lg">Resultados ({filteredResults.length} de {results.length})</CardTitle>
              <CardDescription>Desliza horizontalmente en pantallas pequeñas para ver todas las columnas.</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={filterAlert === 'todos' ? 'default' : 'outline'}
                size="sm"
                className="h-9"
                onClick={() => setFilterAlert('todos')}
              >
                Todos
              </Button>
              <Button
                type="button"
                variant={filterAlert === 'ssco' ? 'destructive' : 'outline'}
                size="sm"
                className="h-9"
                onClick={() => setFilterAlert('ssco')}
              >
                Solo SSCO ({countAlerts})
              </Button>
              <Button
                type="button"
                variant={filterAlert === 'no_habido' ? 'default' : 'outline'}
                size="sm"
                className="h-9"
                onClick={() => setFilterAlert('no_habido')}
              >
                No Habido
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5" onClick={() => void handleExportExcel()}>
                <Download className="h-4 w-4" aria-hidden />
                Excel
              </Button>
              <Button type="button" variant="ghost" size="sm" className="h-9 gap-1 text-destructive" onClick={handleClearCache}>
                <Trash2 className="h-4 w-4" aria-hidden />
                Limpiar
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 sm:p-6 sm:pt-0">
            <div className="table-scroll-container max-h-[520px]">
              <table className="table-sticky-head w-full text-xs sm:text-sm border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-secondary text-left text-foreground border-b">
                    <th className="p-2.5 font-bold">RUC</th>
                    <th className="p-2.5 font-bold">Razón social</th>
                    <th className="p-2.5 font-bold">Estado / Condición</th>
                    <th className="p-2.5 font-bold">Ubigeo</th>
                    <th className="p-2.5 font-bold">Padrón SSCO</th>
                    {sireSummary.size > 0 ? <th className="p-2.5 font-bold text-right">SIRE (Doc / Total)</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {filteredResults.map(r => (
                    <tr key={r.ruc} className="border-b hover:bg-muted/30 align-top">
                      <td className="p-2.5 font-mono tabular-nums font-semibold">{r.ruc}</td>
                      <td className="p-2.5">
                        <p className="font-semibold text-foreground">{r.razonSocial || '—'}</p>
                        {r.direccion ? <p className="text-xs text-muted-foreground">{r.direccion}</p> : null}
                        {r.error ? <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">{r.error}</p> : null}
                      </td>
                      <td className="p-2.5 space-y-1">
                        {r.estado ? (
                          <Badge variant={/ACTIVO/i.test(r.estado) ? 'secondary' : 'destructive'} className="text-[11px]">
                            {r.estado}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">Sin respuesta</span>
                        )}
                        {r.condicion ? (
                          <div>
                            <Badge variant={/NO HABIDO|NO HALLADO/i.test(r.condicion) ? 'destructive' : 'outline'} className="text-[11px]">
                              {r.condicion}
                            </Badge>
                          </div>
                        ) : null}
                      </td>
                      <td className="p-2.5 text-xs">
                        {r.departamento || '—'}
                        {r.ubigeo ? <span className="block font-mono text-muted-foreground">{r.ubigeo}</span> : null}
                      </td>
                      <td className="p-2.5">
                        {r.sscoStatus === 'ssco' ? (
                          <div className="space-y-0.5">
                            <Badge variant="destructive" className="gap-1">
                              <AlertTriangle className="h-3 w-3" aria-hidden />
                              ALERTA SSCO
                            </Badge>
                            <p className="text-[11px] text-muted-foreground">
                              {r.ssco?.resolucion} {r.ssco?.fechaPublicacion ? `(${r.ssco.fechaPublicacion})` : ''}
                            </p>
                          </div>
                        ) : r.sscoStatus === 'sin_coincidencias' ? (
                          <Badge variant="outline" className="gap-1 text-accent-accessible border-biluz-teal/50">
                            <CheckCircle2 className="h-3 w-3" aria-hidden />
                            Sin coincidencias
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-800 dark:text-amber-300">
                            Sin verificar
                          </Badge>
                        )}
                      </td>
                      {sireSummary.size > 0 ? (
                        <td className="p-2.5 text-right tabular-nums">
                          {r.docCount !== undefined ? (
                            <>
                              <p className="font-semibold">{r.docCount} doc(s)</p>
                              <p className="text-xs text-muted-foreground">{formatPEN(r.totalAmount ?? 0)}</p>
                              {r.roleLabel ? <p className="text-[10px] text-muted-foreground">{r.roleLabel}</p> : null}
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
