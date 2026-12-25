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
  MapPin,
  Copy,
  Check,
  Building2,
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
  queryRucSingle,
  queryRucBatch,
  type QuotaBag,
  type RucRecord,
  RUC_CACHE_STORAGE,
} from '@/lib/biluzApi';
import { resolveUbicacionFromUbigeo } from '@/lib/peruTaxData';
import { sanitizeExcelCell, sanitizeSheetName, validateFile, FILE_LIMITS } from '@/lib/security';
import { formatPEN } from '@/lib/format';
import { copyToClipboard } from '@/lib/utils';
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

function getTipoContribuyenteLabel(ruc: string, apiTipo?: string): string {
  if (apiTipo) return apiTipo;
  if (ruc.startsWith('10')) return 'Persona Natural';
  if (ruc.startsWith('20')) return 'Persona Jurídica';
  if (ruc.startsWith('15') || ruc.startsWith('16') || ruc.startsWith('17')) return 'Sucesión / Otros';
  return 'Contribuyente';
}

function mergeSscoStatus(
  rec: RucRecord,
  sscoMatch: SscoMatch | undefined,
  sscoPadronOk: boolean
): { status: 'ssco' | 'sin_coincidencias' | 'sin_verificar'; ssco?: SscoMatch } {
  if (sscoMatch) {
    return { status: 'ssco', ssco: sscoMatch };
  }
  if (rec.apiSsco?.esSSCO) {
    const det = rec.apiSsco.detalles;
    return {
      status: 'ssco',
      ssco: {
        ruc: rec.ruc,
        razonSocial: det?.razonSocial ?? rec.razonSocial ?? '',
        resolucion: det?.resolucion ?? 'No especificado',
        fechaEmision: det?.fechaEmision ?? '',
        fechaFirme: det?.fechaFirme ?? '',
        fechaPublicacion: det?.fechaPublicacion ?? '',
      },
    };
  }
  if (sscoPadronOk) {
    return { status: 'sin_coincidencias' };
  }
  if (rec.apiSsco && !rec.apiSsco.esSSCO) {
    return { status: 'sin_coincidencias' };
  }
  return { status: 'sin_verificar' };
}

export function ConsultaRucSsco() {
  const [quota, setQuota] = useState<QuotaBag | null>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [loadingQuota, setLoadingQuota] = useState(false);

  const [singleRuc, setSingleRuc] = useState('');
  const [batchText, setBatchText] = useState('');
  const [sireSummary, setSireSummary] = useState<Map<string, { count: number; total: number; role: string }>>(new Map());
  const [sireFileInfo, setSireFileInfo] = useState<string | null>(null);

  const [individualResult, setIndividualResult] = useState<EnrichedRow | null>(null);
  const [results, setResults] = useState<EnrichedRow[]>([]);
  const [sscoMeta, setSscoMeta] = useState<SscoMeta>({ verified: false });
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterAlert, setFilterAlert] = useState<'todos' | 'ssco' | 'observados' | 'ok'>('todos');
  const [persistOptIn, setPersistOptIn] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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
        individualResult,
        results,
      };
      window.localStorage.setItem(RUC_CACHE_STORAGE, JSON.stringify(payload));
    } catch {
      // ignorar
    }
  }, [persistOptIn, individualResult, results]);

  const handleCopy = (text: string, key: string) => {
    void copyToClipboard(text, () => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 1500);
    });
  };

  const handleLoadOptionalCache = () => {
    try {
      const raw = window.localStorage.getItem(RUC_CACHE_STORAGE);
      if (!raw) {
        setStatusMsg('No hay caché opcional guardado en este navegador.');
        return;
      }
      const parsed = JSON.parse(raw) as { savedAt?: string; individualResult?: EnrichedRow | null; results?: EnrichedRow[] };
      const ageMs = parsed.savedAt ? Date.now() - new Date(parsed.savedAt).getTime() : 0;
      if (ageMs > 24 * 60 * 60 * 1000) {
        window.localStorage.removeItem(RUC_CACHE_STORAGE);
        setStatusMsg('El caché anterior expiró (más de 24 h) y fue eliminado.');
        return;
      }
      if (parsed.individualResult) setIndividualResult(parsed.individualResult);
      if (Array.isArray(parsed.results)) setResults(parsed.results);
      setStatusMsg(`Se restauraron ${(parsed.results ?? []).length} resultado(s) de caché local.`);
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
    setIndividualResult(null);
    setResults([]);
    setStatusMsg('Resultados en memoria y caché opcional eliminados.');
  };

  const checkSscoPadron = async (rucs: string[], signal: AbortSignal): Promise<{ ok: boolean; map: Map<string, SscoMatch> }> => {
    const map = new Map<string, SscoMatch>();
    try {
      const sscoRes = await fetch('/api/ssco-padron', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rucs }),
        signal,
      });
      const sscoJson = await sscoRes.json().catch(() => null);
      if (sscoRes.ok && sscoJson?.verified) {
        setSscoMeta({
          verified: true,
          totalRegistros: sscoJson.totalRegistros,
          lastModified: sscoJson.lastModified,
          fechaPublicacionMax: sscoJson.fechaPublicacionMax,
        });
        for (const m of (sscoJson.matches ?? []) as SscoMatch[]) {
          map.set(m.ruc, m);
        }
        return { ok: true, map };
      }
      setSscoMeta({
        verified: false,
        error: sscoJson?.error ?? 'No se pudo verificar el padrón oficial SSCO.',
      });
      return { ok: false, map };
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') throw err;
      setSscoMeta({ verified: false, error: 'Error de red al verificar padrón SSCO.' });
      return { ok: false, map };
    }
  };

  const enrichRecord = (
    rec: RucRecord,
    sscoMap: Map<string, SscoMatch>,
    sscoOk: boolean,
    sire?: { count: number; total: number; role: string }
  ): EnrichedRow => {
    const sscoInfo = mergeSscoStatus(rec, sscoMap.get(rec.ruc), sscoOk);
    const ubi = resolveUbicacionFromUbigeo(rec.ubigeo, {
      departamento: rec.departamento,
      provincia: rec.provincia,
      distrito: rec.distrito,
    });
    return {
      ...rec,
      razonSocial: rec.razonSocial || sscoInfo.ssco?.razonSocial || undefined,
      direccion: rec.direccion || undefined,
      ubigeo: ubi.ubigeo || rec.ubigeo,
      departamento: ubi.departamento || rec.departamento,
      provincia: ubi.provincia || rec.provincia,
      distrito: ubi.distrito || rec.distrito,
      ubicacionLabel: ubi.label || rec.ubicacionLabel,
      sscoStatus: sscoInfo.status,
      ssco: sscoInfo.ssco,
      docCount: sire?.count,
      totalAmount: sire?.total,
      roleLabel: sire?.role,
    };
  };

  const executeIndividual = async (rawRuc: string) => {
    const ruc = rawRuc.replace(/\D/g, '');
    if (ruc.length !== 11) {
      setErrorMsg('Ingresa un RUC válido de exactamente 11 dígitos.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(`Consultando ficha SUNAT y padrón SSCO para ${ruc}...`);

    let sscoResult = { ok: false, map: new Map<string, SscoMatch>() };
    try {
      sscoResult = await checkSscoPadron([ruc], controller.signal);
    } catch {
      setLoading(false);
      setStatusMsg('Consulta cancelada.');
      return;
    }

    const apiRes = await queryRucSingle(ruc, { signal: controller.signal });
    setLoading(false);

    if (!apiRes.ok) {
      if (apiRes.cuotaIp) setQuota(apiRes.cuotaIp);
      setErrorMsg(apiRes.error);
      const fallback: RucRecord = {
        ruc,
        encontrado: false,
        status: apiRes.quotaExhausted ? 'cuota_agotada' : 'sin_respuesta',
        error: apiRes.error,
      };
      const row = enrichRecord(fallback, sscoResult.map, sscoResult.ok);
      setIndividualResult(row);
      setResults([row]);
      setStatusMsg(
        sscoResult.ok
          ? 'Padrón SSCO verificado, pero la ficha SUNAT no devolvió datos.'
          : 'No se pudo completar la consulta RUC ni verificar el padrón SSCO.'
      );
      void refreshQuota();
      return;
    }

    if (apiRes.cuotaIp) setQuota(apiRes.cuotaIp);
    const enriched = enrichRecord(apiRes.record, sscoResult.map, sscoResult.ok);
    setIndividualResult(enriched);
    setResults([enriched]);
    setStatusMsg(
      enriched.status === 'ok'
        ? `Ficha obtenida para ${enriched.ruc}${enriched.sscoStatus === 'ssco' ? ' · ¡ALERTA SSCO!' : ''}.`
        : (enriched.error ?? 'Consulta finalizada sin ficha completa.')
    );
    void refreshQuota();
  };

  const executeBatch = async (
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

    let sscoResult = { ok: false, map: new Map<string, SscoMatch>() };
    try {
      sscoResult = await checkSscoPadron(clean, controller.signal);
    } catch {
      setLoading(false);
      setStatusMsg('Consulta cancelada.');
      return;
    }

    const apiRes = await queryRucBatch(clean, { signal: controller.signal });
    setLoading(false);

    if (!apiRes.ok) {
      if (apiRes.cuotaIp) setQuota(apiRes.cuotaIp);
      setErrorMsg(apiRes.error);
      const partialRows: EnrichedRow[] = clean.map(ruc =>
        enrichRecord(
          {
            ruc,
            encontrado: false,
            status: apiRes.quotaExhausted ? 'cuota_agotada' : 'sin_respuesta',
            error: apiRes.error,
          },
          sscoResult.map,
          sscoResult.ok,
          sireMeta?.get(ruc)
        )
      );
      setResults(partialRows);
      setStatusMsg(
        sscoResult.ok
          ? `Padrón SSCO verificado (${sscoResult.map.size} alerta/s), pero la ficha RUC no devolvió datos.`
          : 'No se pudo completar la ficha RUC ni verificar el padrón SSCO.'
      );
      void refreshQuota();
      return;
    }

    if (apiRes.cuotaIp) setQuota(apiRes.cuotaIp);
    const enriched = apiRes.records.map(rec => enrichRecord(rec, sscoResult.map, sscoResult.ok, sireMeta?.get(rec.ruc)));
    setResults(enriched);
    const alertCount = enriched.filter(r => r.sscoStatus === 'ssco').length;
    setStatusMsg(`Consulta finalizada: ${enriched.length} RUC(s) revisados. Alertas SSCO: ${alertCount}.`);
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
      ['RUC', 'Tipo Contribuyente', 'Razón Social', 'Estado', 'Condición', 'Ubigeo', 'Departamento', 'Provincia', 'Distrito', 'Dirección Fiscal Completa', 'Alerta SSCO', 'Resolución SSCO', 'Fecha Pub. SSCO', 'Rol SIRE', 'Comprobantes', 'Importe Total', 'Observación'],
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
        sanitizeExcelCell(getTipoContribuyenteLabel(r.ruc, r.tipo)),
        sanitizeExcelCell(r.razonSocial ?? ''),
        sanitizeExcelCell(r.estado ?? ''),
        sanitizeExcelCell(r.condicion ?? ''),
        sanitizeExcelCell(r.ubigeo ?? ''),
        sanitizeExcelCell(r.departamento ?? ''),
        sanitizeExcelCell(r.provincia ?? ''),
        sanitizeExcelCell(r.distrito ?? ''),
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
      ['Activos y Habidos', results.filter(r => r.estado === 'ACTIVO' && r.condicion === 'HABIDO').length],
      ['Alertas SSCO detectadas', results.filter(r => r.sscoStatus === 'ssco').length],
      ['Baja / No Habidos / No Hallados', results.filter(r => r.status === 'ok' && (r.estado !== 'ACTIVO' || r.condicion !== 'HABIDO')).length],
      ['Padrón SSCO verificado', sscoMeta.verified ? 'SÍ' : 'NO (Sin verificar)'],
      ['Fecha máx. publicación SSCO', sanitizeExcelCell(sscoMeta.fechaPublicacionMax ?? 'Desconocida')],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summary);
    XLSX.utils.book_append_sheet(wb, wsSummary, sanitizeSheetName('Resumen'));
    XLSX.writeFile(wb, `BILUZ_RUC_SSCO_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const batchRucs = extractRucsFromText(batchText);
  const filteredResults = results.filter(r => {
    const isOk = r.estado === 'ACTIVO' && r.condicion === 'HABIDO' && r.sscoStatus !== 'ssco';
    const isObs = r.status === 'ok' && (r.estado !== 'ACTIVO' || r.condicion !== 'HABIDO');
    if (filterAlert === 'ssco') return r.sscoStatus === 'ssco';
    if (filterAlert === 'observados') return isObs;
    if (filterAlert === 'ok') return isOk;
    return true;
  });
  const countAlerts = results.filter(r => r.sscoStatus === 'ssco').length;
  const countActivoHabido = results.filter(r => r.estado === 'ACTIVO' && r.condicion === 'HABIDO').length;
  const countObs = results.filter(r => r.status === 'ok' && (r.estado !== 'ACTIVO' || r.condicion !== 'HABIDO')).length;

  return (
    <div className="space-y-5">
      <QuotaBanner
        bag="ruc"
        quota={quota}
        quotaError={quotaError}
        loadingQuota={loadingQuota}
        onRefreshQuota={k => void refreshQuota(k)}
        plannedCost={Math.max(batchRucs.length, singleRuc.replace(/\D/g, '').length === 11 ? 1 : 0)}
        fieldsDisclosed="Únicamente el/los número(s) de RUC (11 dígitos) para ficha SUNAT y cruce con el padrón SSCO oficial."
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg border bg-card p-3 text-center">
            <p className="text-xs text-muted-foreground font-semibold">RUCs únicos</p>
            <p className="text-2xl font-bold tabular-nums text-foreground">{results.length}</p>
          </div>
          <div className="rounded-lg border bg-card p-3 text-center">
            <p className="text-xs text-muted-foreground font-semibold">Activos / Habidos</p>
            <p className="text-2xl font-bold tabular-nums text-accent-accessible">{countActivoHabido}</p>
          </div>
          <div className="rounded-lg border bg-card p-3 text-center">
            <p className="text-xs text-muted-foreground font-semibold">Baja / No Habidos</p>
            <p className="text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300">{countObs}</p>
          </div>
          <div className="rounded-lg border bg-card p-3 text-center">
            <p className="text-xs text-muted-foreground font-semibold">Alertas SSCO</p>
            <p className={`text-2xl font-bold tabular-nums ${countAlerts > 0 ? 'text-destructive' : 'text-accent-accessible'}`}>
              {sscoMeta.verified || countAlerts > 0 ? countAlerts : '—'}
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
            Consulta individual (ficha completa), masiva (pegado o Excel/CSV/TXT) o auditoría de RUCs únicos desde archivos SIRE. No se deduce DNI automáticamente de RUC 10.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="individual" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3 h-auto">
              <TabsTrigger value="individual" className="min-h-[42px]">Individual</TabsTrigger>
              <TabsTrigger value="masiva" className="min-h-[42px]">Masiva / Excel</TabsTrigger>
              <TabsTrigger value="sire" className="min-h-[42px]">Auditoría SIRE</TabsTrigger>
            </TabsList>

            <TabsContent value="individual" className="space-y-4">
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
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !loading) {
                        e.preventDefault();
                        void executeIndividual(singleRuc);
                      }
                    }}
                    className="h-11 tabular-nums"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button
                    type="button"
                    className="h-11 w-full sm:w-auto"
                    disabled={loading}
                    onClick={() => void executeIndividual(singleRuc)}
                  >
                    {loading ? 'Consultando...' : 'Consultar RUC + SSCO'}
                  </Button>
                </div>
              </div>

              {/* Ficha RUC detallada individual */}
              {individualResult ? (
                <div
                  role="region"
                  aria-label="Ficha RUC obtenida"
                  className="rounded-xl border border-primary/25 bg-card p-4 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="h-5 w-5" aria-hidden />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-base sm:text-lg font-bold text-foreground break-words">
                          {individualResult.razonSocial || 'Sin razón social reportada'}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-foreground tabular-nums">
                            RUC {individualResult.ruc}
                          </span>
                          <Badge variant="secondary" className="text-[11px]">
                            {getTipoContribuyenteLabel(individualResult.ruc, individualResult.tipo)}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 shrink-0">
                      {individualResult.razonSocial ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-9 gap-1.5 text-xs"
                          onClick={() => handleCopy(individualResult.razonSocial ?? '', 'ind-razon')}
                        >
                          {copiedKey === 'ind-razon' ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
                          Copiar razón
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 gap-1.5 text-xs"
                        onClick={() =>
                          handleCopy(
                            [
                              `RUC: ${individualResult.ruc}`,
                              `Razón Social: ${individualResult.razonSocial || '—'}`,
                              `Estado: ${individualResult.estado || 'Sin dato'} | Condición: ${individualResult.condicion || 'Sin dato'}`,
                              `Dirección Fiscal: ${individualResult.direccion || 'No registrada'}`,
                              `Ubicación: ${individualResult.ubicacionLabel || '—'}${individualResult.ubigeo ? ` (Ubigeo: ${individualResult.ubigeo})` : ''}`,
                              individualResult.sscoStatus === 'ssco'
                                ? `ALERTA SSCO: Res. ${individualResult.ssco?.resolucion || ''}`
                                : individualResult.sscoStatus === 'sin_coincidencias'
                                ? 'SSCO: Sin coincidencias'
                                : 'SSCO: Sin verificar',
                            ].join('\n'),
                            'ind-all'
                          )
                        }
                      >
                        {copiedKey === 'ind-all' ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
                        Copiar ficha
                      </Button>
                    </div>
                  </div>

                  {/* Estado y Condición destacados */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      className={`rounded-lg border p-3 ${
                        individualResult.estado === 'ACTIVO'
                          ? 'border-biluz-teal/50 bg-biluz-teal/10'
                          : 'border-destructive/40 bg-destructive/10'
                      }`}
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Estado del contribuyente
                      </p>
                      <p className="mt-1 text-base font-bold text-foreground">
                        {individualResult.estado || 'Sin respuesta'}
                      </p>
                    </div>
                    <div
                      className={`rounded-lg border p-3 ${
                        individualResult.condicion === 'HABIDO'
                          ? 'border-biluz-teal/50 bg-biluz-teal/10'
                          : 'border-destructive/40 bg-destructive/10'
                      }`}
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Condición del domicilio
                      </p>
                      <p className="mt-1 text-base font-bold text-foreground">
                        {individualResult.condicion || 'Sin respuesta'}
                      </p>
                    </div>
                  </div>

                  {/* Dirección Fiscal y Ubigeo */}
                  <div className="rounded-lg border bg-muted/30 p-3.5 space-y-2 text-sm">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden />
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Dirección fiscal
                        </p>
                        <p className="text-foreground font-medium">
                          {individualResult.direccion || 'No registrada en la respuesta de SUNAT'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground pl-6">
                      <span>
                        <strong className="text-foreground">Ubicación:</strong>{' '}
                        {individualResult.ubicacionLabel || '—'}
                      </span>
                      {individualResult.ubigeo ? (
                        <Badge variant="outline" className="font-mono text-[11px]">
                          Ubigeo: {individualResult.ubigeo}
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  {/* Bloque SSCO */}
                  {individualResult.sscoStatus === 'ssco' ? (
                    <div role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 p-3.5 text-sm space-y-1">
                      <p className="font-bold text-destructive flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
                        ALERTA SSCO — Sujeto Sin Capacidad Operativa
                      </p>
                      <p className="text-xs text-foreground">
                        Resolución: <strong>{individualResult.ssco?.resolucion || 'No especificado'}</strong>
                        {individualResult.ssco?.fechaEmision ? ` · Emisión: ${individualResult.ssco.fechaEmision}` : ''}
                        {individualResult.ssco?.fechaFirme ? ` · Firme: ${individualResult.ssco.fechaFirme}` : ''}
                        {individualResult.ssco?.fechaPublicacion ? ` · Publicación: ${individualResult.ssco.fechaPublicacion}` : ''}
                      </p>
                    </div>
                  ) : individualResult.sscoStatus === 'sin_coincidencias' ? (
                    <div className="rounded-lg border border-biluz-teal/50 bg-biluz-teal/10 p-3 text-xs sm:text-sm font-medium text-accent-accessible flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                      Libre de alerta en el padrón SSCO oficial verificado.
                    </div>
                  ) : (
                    <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-foreground">
                      Padrón SSCO: <strong>Sin verificar</strong> (no se pudo confirmar el padrón oficial en este intento).
                    </div>
                  )}

                  {individualResult.error ? (
                    <p className="text-xs text-amber-800 dark:text-amber-300">{individualResult.error}</p>
                  ) : null}
                </div>
              ) : null}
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
                  onClick={() => void executeBatch(batchRucs)}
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
                    onClick={() => void executeBatch(Array.from(sireSummary.keys()), sireSummary)}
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
                variant={filterAlert === 'ok' ? 'default' : 'outline'}
                size="sm"
                className="h-9"
                onClick={() => setFilterAlert('ok')}
              >
                Óptimos ({results.filter(r => r.estado === 'ACTIVO' && r.condicion === 'HABIDO' && r.sscoStatus !== 'ssco').length})
              </Button>
              <Button
                type="button"
                variant={filterAlert === 'observados' ? 'default' : 'outline'}
                size="sm"
                className="h-9"
                onClick={() => setFilterAlert('observados')}
              >
                Baja / N.H. ({countObs})
              </Button>
              <Button
                type="button"
                variant={filterAlert === 'ssco' ? 'destructive' : 'outline'}
                size="sm"
                className="h-9"
                onClick={() => setFilterAlert('ssco')}
              >
                SSCO ({countAlerts})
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
                    <th className="p-2.5 font-bold whitespace-nowrap">RUC</th>
                    <th className="p-2.5 font-bold">Razón social y Dirección fiscal</th>
                    <th className="p-2.5 font-bold whitespace-nowrap">Estado / Condición</th>
                    <th className="p-2.5 font-bold">Ubicación / Ubigeo</th>
                    <th className="p-2.5 font-bold whitespace-nowrap">Padrón SSCO</th>
                    {sireSummary.size > 0 ? <th className="p-2.5 font-bold text-right whitespace-nowrap">SIRE (Doc / Total)</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {filteredResults.map(r => (
                    <tr key={r.ruc} className="border-b hover:bg-muted/30 align-top">
                      <td className="p-2.5 font-mono tabular-nums font-semibold whitespace-nowrap">{r.ruc}</td>
                      <td className="p-2.5">
                        <p className="font-semibold text-foreground">{r.razonSocial || '—'}</p>
                        {r.direccion ? (
                          <p className="text-xs text-muted-foreground mt-0.5 flex items-start gap-1">
                            <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/70" aria-hidden />
                            <span>{r.direccion}</span>
                          </p>
                        ) : null}
                        {r.error ? <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">{r.error}</p> : null}
                      </td>
                      <td className="p-2.5 space-y-1 whitespace-nowrap">
                        {r.estado ? (
                          <Badge
                            className={
                              r.estado === 'ACTIVO'
                                ? 'bg-emerald-700 text-white text-[11px]'
                                : 'bg-destructive text-destructive-foreground text-[11px]'
                            }
                          >
                            {r.estado}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">Sin respuesta</span>
                        )}
                        {r.condicion ? (
                          <div>
                            <Badge
                              variant={r.condicion === 'HABIDO' ? 'outline' : 'destructive'}
                              className={
                                r.condicion === 'HABIDO'
                                  ? 'text-[11px] border-biluz-teal/50 text-accent-accessible'
                                  : 'text-[11px]'
                              }
                            >
                              {r.condicion}
                            </Badge>
                          </div>
                        ) : null}
                      </td>
                      <td className="p-2.5 text-xs">
                        <p className="text-foreground">{r.ubicacionLabel || r.departamento || '—'}</p>
                        {r.ubigeo ? <span className="block font-mono text-muted-foreground">Ubigeo: {r.ubigeo}</span> : null}
                      </td>
                      <td className="p-2.5 whitespace-nowrap">
                        {r.sscoStatus === 'ssco' ? (
                          <div className="space-y-0.5">
                            <Badge variant="destructive" className="gap-1">
                              <AlertTriangle className="h-3 w-3" aria-hidden />
                              ALERTA SSCO
                            </Badge>
                            <p className="text-[11px] text-muted-foreground whitespace-normal">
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
                        <td className="p-2.5 text-right tabular-nums whitespace-nowrap">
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
