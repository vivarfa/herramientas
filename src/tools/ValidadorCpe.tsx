"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  FileCheck2,
  Upload,
  Play,
  Square,
  RotateCcw,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Download,
  MapPin,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { QuotaBanner } from '@/components/QuotaBanner';
import {
  fetchQuotaStatus,
  validateCpeItem,
  makeCpeKey,
  type QuotaBag,
  type CpeQueryItem,
  type CpeValidationResult,
} from '@/lib/biluzApi';
import { parseSunatCpeXml, parseSunatCpePdf } from '@/lib/pdfParsers';
import { sanitizeExcelCell, sanitizeSheetName, validateFile, FILE_LIMITS } from '@/lib/security';

const MAX_BATCH = 50;

const COMP_TYPES = [
  { code: '01', label: '01 — Factura' },
  { code: '03', label: '03 — Boleta de Venta' },
  { code: '07', label: '07 — Nota de Crédito' },
  { code: '08', label: '08 — Nota de Débito' },
  { code: 'R1', label: 'R1 — Recibo por Honorarios (RHE)' },
  { code: '04', label: '04 — Liquidación de Compra' },
];

export function ValidadorCpe() {
  const [quota, setQuota] = useState<QuotaBag | null>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [loadingQuota, setLoadingQuota] = useState(false);

  const [numRuc, setNumRuc] = useState('');
  const [codComp, setCodComp] = useState('01');
  const [numeroSerie, setNumeroSerie] = useState('');
  const [numero, setNumero] = useState('');
  const [fechaEmision, setFechaEmision] = useState('');
  const [monto, setMonto] = useState('');

  const [queue, setQueue] = useState<CpeQueryItem[]>([]);
  const [results, setResults] = useState<Record<string, CpeValidationResult>>({});
  const [extractInfo, setExtractInfo] = useState<string[]>([]);
  const [rawPreview, setRawPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [readingFile, setReadingFile] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const refreshQuota = useCallback(async (overrideKey?: string) => {
    setLoadingQuota(true);
    setQuotaError(null);
    const res = await fetchQuotaStatus({
      overrideKey: overrideKey === '' ? '' : overrideKey || undefined,
    });
    setLoadingQuota(false);
    if (res.ok) setQuota(res.quota);
    else setQuotaError(res.error);
  }, []);

  useEffect(() => {
    void refreshQuota();
  }, [refreshQuota]);

  const handleAddManual = () => {
    setErrorMsg(null);
    const rucClean = numRuc.replace(/\D/g, '');
    if (rucClean.length !== 11) {
      setErrorMsg('El RUC del emisor debe tener exactamente 11 dígitos.');
      return;
    }
    if (!numeroSerie.trim() || !numero.trim()) {
      setErrorMsg('Ingresa serie y número del comprobante.');
      return;
    }
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(fechaEmision.trim())) {
      setErrorMsg('Usa el formato DD/MM/AAAA para la fecha de emisión.');
      return;
    }
    const montoTrim = monto.trim();
    let montoNorm = '';
    if (montoTrim !== '') {
      const montoNum = Number.parseFloat(montoTrim.replace(',', '.'));
      if (!Number.isFinite(montoNum) || montoNum < 0) {
        setErrorMsg('Ingresa un importe total válido.');
        return;
      }
      montoNorm = montoNum.toFixed(2);
    }

    const codClean = /^\d+$/.test(codComp) ? codComp.padStart(2, '0') : codComp.toUpperCase();
    const numClean = numero.trim().replace(/^0+(?=\d)/, '');

    const item: CpeQueryItem = {
      key: '',
      numRuc: rucClean,
      codComp: codClean,
      numeroSerie: numeroSerie.trim().toUpperCase(),
      numero: numClean,
      fechaEmision: fechaEmision.trim(),
      monto: montoNorm,
    };
    item.key = makeCpeKey(item);

    setQueue(prev => {
      if (prev.some(x => x.key === item.key)) {
        setErrorMsg('Este comprobante ya está en la cola (deduplicado por documento completo).');
        return prev;
      }
      if (prev.length >= MAX_BATCH) {
        setErrorMsg(`El límite por lote es de ${MAX_BATCH} comprobantes.`);
        return prev;
      }
      return [...prev, item];
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setErrorMsg(null);
    setExtractInfo([]);
    setRawPreview('');
    setReadingFile(true);

    const notes: string[] = [];
    const added: CpeQueryItem[] = [];

    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.xml')) {
        const valid = validateFile(file, ['.xml'], FILE_LIMITS.maxXmlBytes);
        if (!valid.ok) {
          notes.push(`${file.name}: ${valid.error}`);
          continue;
        }
        const text = await file.text();
        const parsed = parseSunatCpeXml(text);
        if (files.length === 1) {
          setNumRuc(parsed.numRuc ?? '');
          setCodComp(parsed.codComp ?? '01');
          setNumeroSerie(parsed.numeroSerie ?? '');
          setNumero(parsed.numero ?? '');
          setFechaEmision(parsed.fechaEmision ?? '');
          setMonto(parsed.monto ?? '');
        }
        if (parsed.uncertain) {
          notes.push(`${file.name}: ${parsed.warnings.join(' ')}`);
        } else if (
          parsed.numRuc &&
          parsed.codComp &&
          parsed.numeroSerie &&
          parsed.numero &&
          parsed.fechaEmision &&
          parsed.monto
        ) {
          const item: CpeQueryItem = {
            key: '',
            numRuc: parsed.numRuc,
            codComp: parsed.codComp,
            numeroSerie: parsed.numeroSerie,
            numero: parsed.numero,
            fechaEmision: parsed.fechaEmision,
            monto: parsed.monto,
          };
          item.key = makeCpeKey(item);
          added.push(item);
        }
      } else if (lower.endsWith('.pdf')) {
        const valid = validateFile(file, ['.pdf'], FILE_LIMITS.maxPdfBytes);
        if (!valid.ok) {
          notes.push(`${file.name}: ${valid.error}`);
          continue;
        }
        try {
          const parsed = await parseSunatCpePdf(file);
          setNumRuc(parsed.numRuc ?? '');
          setCodComp(parsed.codComp ?? '01');
          setNumeroSerie(parsed.numeroSerie ?? '');
          setNumero(parsed.numero ?? '');
          setFechaEmision(parsed.fechaEmision ?? '');
          setMonto(parsed.monto ?? '');
          setRawPreview(parsed.rawPreview ?? '');
          notes.push(`${file.name}: ${parsed.warnings.join(' ')}`);
        } catch {
          notes.push(`${file.name}: No se pudo leer el PDF. Ingresa los datos manualmente.`);
        }
      } else {
        notes.push(`${file.name}: Usa archivos .xml o .pdf.`);
      }
    }

    setReadingFile(false);
    if (added.length > 0) {
      setQueue(prev => {
        const seen = new Set(prev.map(x => x.key));
        const next = [...prev];
        let skippedDup = 0;
        let skippedLimit = 0;
        for (const it of added) {
          if (seen.has(it.key)) {
            skippedDup += 1;
            continue;
          }
          if (next.length >= MAX_BATCH) {
            skippedLimit += 1;
            continue;
          }
          seen.add(it.key);
          next.push(it);
        }
        if (skippedDup > 0) notes.push(`Se omitieron ${skippedDup} duplicado(s).`);
        if (skippedLimit > 0) notes.push(`Se alcanzó el tope de ${MAX_BATCH} registros; se omitieron ${skippedLimit}.`);
        return next;
      });
    }
    setExtractInfo(notes);
  };

  const runValidation = async (onlyErrors = false) => {
    const targets = onlyErrors
      ? queue.filter(q => {
          const r = results[q.key];
          return !r || r.status === 'pendiente' || r.status === 'error' || r.status === 'cuota_agotada';
        })
      : queue;

    if (targets.length === 0) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRunning(true);
    setErrorMsg(null);
    setProgress(0);

    for (let i = 0; i < targets.length; i += 1) {
      if (controller.signal.aborted) break;
      const item = targets[i];
      const res = await validateCpeItem(item, { signal: controller.signal });
      if (res.cuotaIp) setQuota(res.cuotaIp);
      setResults(prev => ({ ...prev, [item.key]: res }));
      setProgress(Math.round(((i + 1) / targets.length) * 100));
      if (res.status === 'cuota_agotada') {
        setErrorMsg('Cuota CPE mensual agotada. Los comprobantes restantes quedaron sin validar (no se marcan como válidos).');
        break;
      }
    }

    setRunning(false);
    void refreshQuota();
  };

  const handleExportExcel = async () => {
    if (queue.length === 0) return;
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    const rows: Array<Array<string | number>> = [
      [
        'RUC Emisor',
        'Razón Social Emisor',
        'Estado RUC Emisor',
        'Condición Domicilio',
        'Dirección Fiscal',
        'Ubigeo',
        'Tipo CP',
        'Serie',
        'Número',
        'Fecha Emisión',
        'Monto',
        'Cód. Estado CPE',
        'Estado Validación CPE',
        'Alerta SSCO',
        'Observaciones',
      ],
    ];
    for (const q of queue) {
      const r = results[q.key];
      const em = r?.emisor;
      rows.push([
        sanitizeExcelCell(q.numRuc),
        sanitizeExcelCell(em?.razonSocial ?? ''),
        sanitizeExcelCell(em?.estado ?? r?.estadoRucCp ?? ''),
        sanitizeExcelCell(em?.condicion ?? r?.condDomiRucCp ?? ''),
        sanitizeExcelCell(em?.direccion ?? ''),
        sanitizeExcelCell(em?.ubigeo ?? ''),
        sanitizeExcelCell(q.codComp),
        sanitizeExcelCell(q.numeroSerie),
        sanitizeExcelCell(q.numero),
        sanitizeExcelCell(q.fechaEmision),
        q.monto ? Number(q.monto) : '',
        sanitizeExcelCell(r?.rawEstadoCp ?? ''),
        sanitizeExcelCell(r ? r.estadoCpLabel : 'Pendiente de consulta'),
        r?.apiSsco ? (r.apiSsco.esSSCO ? 'ALERTA SSCO' : 'Libre de SSCO') : 'Sin verificar',
        sanitizeExcelCell(r ? r.observaciones.join(' | ') : ''),
      ]);
    }
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName('Validacion CPE'));
    XLSX.writeFile(wb, `BILUZ_CPE_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const pendingOrErrorCount = queue.filter(q => {
    const r = results[q.key];
    return !r || r.status === 'pendiente' || r.status === 'error' || r.status === 'cuota_agotada';
  }).length;

  return (
    <div className="space-y-5">
      <QuotaBanner
        bag="cpe"
        quota={quota}
        quotaError={quotaError}
        loadingQuota={loadingQuota}
        onRefreshQuota={k => void refreshQuota(k)}
        plannedCost={pendingOrErrorCount}
        fieldsDisclosed="RUC emisor, tipo de comprobante, serie, número, fecha de emisión e importe total. Los archivos XML y PDF se leen localmente."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileCheck2 className="h-5 w-5 text-primary" aria-hidden />
            Agregar comprobante (Manual, XML UBL o PDF)
          </CardTitle>
          <CardDescription>
            Revisa cada campo antes de agregarlo a la cola. Lote máximo: {MAX_BATCH} comprobantes deduplicados.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/10">
              <Upload className="h-4 w-4" aria-hidden />
              {readingFile ? 'Leyendo archivo...' : 'Importar XML UBL o PDF (vista previa)'}
              <input
                type="file"
                multiple
                accept=".xml,.pdf"
                className="sr-only"
                onChange={e => void handleImportFile(e)}
              />
            </label>
          </div>

          {extractInfo.length > 0 ? (
            <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-1 text-foreground">
              {extractInfo.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          ) : null}

          {rawPreview ? (
            <details className="rounded-md border bg-muted/30 p-3 text-xs">
              <summary className="cursor-pointer font-semibold text-foreground">
                Ver extracto de texto detectado en PDF
              </summary>
              <p className="mt-2 font-mono text-[11px] text-muted-foreground break-words">{rawPreview}</p>
            </details>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cpe-ruc">RUC Emisor (11 dígitos)</Label>
              <Input
                id="cpe-ruc"
                inputMode="numeric"
                maxLength={11}
                placeholder="20100000001"
                value={numRuc}
                onChange={e => setNumRuc(e.target.value.replace(/\D/g, ''))}
                className="h-11 tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cpe-tipo">Tipo de comprobante</Label>
              <Select value={codComp} onValueChange={setCodComp}>
                <SelectTrigger id="cpe-tipo" className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COMP_TYPES.map(t => (
                    <SelectItem key={t.code} value={t.code}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="cpe-serie">Serie</Label>
                <Input
                  id="cpe-serie"
                  placeholder="F001"
                  value={numeroSerie}
                  onChange={e => setNumeroSerie(e.target.value.toUpperCase())}
                  className="h-11 uppercase"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cpe-num">Número</Label>
                <Input
                  id="cpe-num"
                  inputMode="numeric"
                  placeholder="123"
                  value={numero}
                  onChange={e => setNumero(e.target.value.replace(/\D/g, ''))}
                  className="h-11 tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cpe-fecha">Fecha emisión (DD/MM/AAAA)</Label>
              <Input
                id="cpe-fecha"
                placeholder="22/12/2026"
                value={fechaEmision}
                onChange={e => setFechaEmision(e.target.value)}
                className="h-11 tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cpe-monto">Importe total (opcional en RHE)</Label>
              <Input
                id="cpe-monto"
                inputMode="decimal"
                placeholder="118.00"
                value={monto}
                onChange={e => setMonto(e.target.value)}
                className="h-11 tabular-nums"
              />
            </div>

            <div className="flex items-end">
              <Button type="button" onClick={handleAddManual} className="h-11 w-full">
                Agregar a cola ({queue.length}/{MAX_BATCH})
              </Button>
            </div>
          </div>

          {errorMsg ? (
            <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground flex gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" aria-hidden />
              <span>{errorMsg}</span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Cola y resultados */}
      {queue.length > 0 ? (
        <Card>
          <CardHeader className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Cola de validación ({queue.length})</CardTitle>
                <CardDescription>Pendientes o con error: {pendingOrErrorCount}</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                {running ? (
                  <Button type="button" variant="outline" className="h-10 gap-1.5" onClick={() => abortRef.current?.abort()}>
                    <Square className="h-4 w-4" aria-hidden />
                    Cancelar
                  </Button>
                ) : (
                  <>
                    <Button type="button" className="h-10 gap-1.5" onClick={() => void runValidation(false)}>
                      <Play className="h-4 w-4" aria-hidden />
                      Validar todos
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 gap-1.5"
                      disabled={pendingOrErrorCount === 0}
                      onClick={() => void runValidation(true)}
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden />
                      Reintentar errores ({pendingOrErrorCount})
                    </Button>
                  </>
                )}
                <Button type="button" variant="outline" className="h-10 gap-1.5" onClick={() => void handleExportExcel()}>
                  <Download className="h-4 w-4" aria-hidden />
                  Excel
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10 gap-1 text-destructive"
                  onClick={() => {
                    setQueue([]);
                    setResults({});
                    setProgress(0);
                  }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Vaciar
                </Button>
              </div>
            </div>
            {running || progress > 0 ? (
              <Progress value={progress} aria-label={`Progreso de validación: ${progress}%`} />
            ) : null}
          </CardHeader>
          <CardContent className="p-0 sm:p-6 sm:pt-0">
            <div className="table-scroll-container">
              <table className="table-sticky-head w-full text-xs sm:text-sm border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-secondary text-left border-b">
                    <th className="p-2.5 font-bold whitespace-nowrap">Comprobante</th>
                    <th className="p-2.5 font-bold">Emisor (Razón social / RUC / Dirección)</th>
                    <th className="p-2.5 font-bold whitespace-nowrap">Emisión</th>
                    <th className="p-2.5 font-bold text-right whitespace-nowrap">Importe</th>
                    <th className="p-2.5 font-bold">Estado CPE / Emisor</th>
                    <th className="p-2.5 font-bold whitespace-nowrap">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map(q => {
                    const r = results[q.key];
                    const em = r?.emisor;
                    return (
                      <tr key={q.key} className="border-b align-top hover:bg-muted/30">
                        <td className="p-2.5 font-mono font-semibold whitespace-nowrap">
                          {q.codComp} · {q.numeroSerie}-{q.numero}
                        </td>
                        <td className="p-2.5 space-y-0.5">
                          <p className="font-mono tabular-nums font-semibold text-foreground">{q.numRuc}</p>
                          {em?.razonSocial ? (
                            <p className="text-xs font-medium text-foreground">{em.razonSocial}</p>
                          ) : null}
                          {em?.direccion ? (
                            <p className="text-[11px] text-muted-foreground flex items-start gap-1">
                              <MapPin className="h-3 w-3 shrink-0 mt-0.5 text-primary/70" aria-hidden />
                              <span>
                                {em.direccion}
                                {em.ubicacionLabel ? ` · ${em.ubicacionLabel}` : ''}
                              </span>
                            </p>
                          ) : null}
                        </td>
                        <td className="p-2.5 tabular-nums whitespace-nowrap">{q.fechaEmision}</td>
                        <td className="p-2.5 text-right tabular-nums font-semibold whitespace-nowrap">
                          {q.monto ? `S/ ${q.monto}` : '—'}
                        </td>
                        <td className="p-2.5 space-y-1.5">
                          <div className="flex flex-wrap gap-1 items-center">
                            {!r ? (
                              <Badge variant="outline">Sin consultar</Badge>
                            ) : r.status === 'valido' ? (
                              <Badge className="bg-emerald-700 text-white gap-1">
                                <CheckCircle2 className="h-3 w-3" aria-hidden />
                                {r.estadoCpLabel}
                              </Badge>
                            ) : r.status === 'anulado' || r.status === 'no_existe' || r.status === 'cuota_agotada' ? (
                              <Badge variant="destructive">{r.estadoCpLabel}</Badge>
                            ) : (
                              <Badge variant="outline" className="text-amber-800 dark:text-amber-300">
                                {r.estadoCpLabel}
                              </Badge>
                            )}
                            {r?.rawEstadoCp !== undefined ? (
                              <Badge variant="outline" className="text-[10px] font-mono">
                                Cód. {r.rawEstadoCp}
                              </Badge>
                            ) : null}
                          </div>

                          {(em?.estado || em?.condicion) ? (
                            <div className="flex flex-wrap gap-1 text-[10px]">
                              {em.estado ? (
                                <Badge variant={em.estado === 'ACTIVO' ? 'secondary' : 'destructive'} className="text-[10px]">
                                  {em.estado}
                                </Badge>
                              ) : null}
                              {em.condicion ? (
                                <Badge variant={em.condicion === 'HABIDO' ? 'outline' : 'destructive'} className="text-[10px]">
                                  {em.condicion}
                                </Badge>
                              ) : null}
                              {r?.apiSsco ? (
                                r.apiSsco.esSSCO ? (
                                  <Badge variant="destructive" className="text-[10px]">ALERTA SSCO</Badge>
                                ) : (
                                  <Badge variant="outline" className="text-[10px] text-accent-accessible border-biluz-teal/50">
                                    Libre SSCO
                                  </Badge>
                                )
                              ) : null}
                            </div>
                          ) : null}

                          {r?.observaciones?.length ? (
                            <p className="text-[11px] text-muted-foreground">{r.observaciones.join(' | ')}</p>
                          ) : null}
                        </td>
                        <td className="p-2.5 whitespace-nowrap">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Quitar ${q.numeroSerie}-${q.numero}`}
                            onClick={() => setQueue(prev => prev.filter(x => x.key !== q.key))}
                            className="h-8 px-2 text-muted-foreground hover:text-destructive"
                          >
                            Quitar
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
