"use client";

import React, { useMemo, useState } from 'react';
import {
  Upload,
  Download,
  AlertTriangle,
  Copy,
  Trash2,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { copyToClipboard } from '@/lib/utils';
import { formatPEN, parseLocalizedNumber } from '@/lib/format';
import { validateFile, FILE_LIMITS } from '@/lib/security';
import {
  analyzeSireText,
  buildCombinedPreliquidation,
  exportSireToExcel,
  type SireAnalysisResult,
  type RateBucket,
} from '@/lib/sireEngine';
import { parsePdt621Pdf } from '@/lib/pdfParsers';

const OPTIN_STORAGE_KEY = 'biluz_sire_optin_v2';

export function SireAnalyzer() {
  const { toast } = useToast();

  const [compras, setCompras] = useState<SireAnalysisResult | null>(null);
  const [ventas, setVentas] = useState<SireAnalysisResult | null>(null);
  const [activeModule, setActiveModule] = useState<'compras' | 'ventas'>('compras');
  const [rateFilter, setRateFilter] = useState<'todos' | RateBucket>('todos');
  const [searchFilter, setSearchFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 50;

  // PDT 621
  const [regimen, setRegimen] = useState<'RMT' | 'RG' | 'RER'>('RMT');
  const [tasaRentaStr, setTasaRentaStr] = useState('1');
  const [saldoAntStr, setSaldoAntStr] = useState('');
  const [percepStr, setPercepStr] = useState('');
  const [retenStr, setRetenStr] = useState('');
  const [rounding, setRounding] = useState(true);
  const [pdtNotices, setPdtNotices] = useState<string[]>([]);
  const [readingPdf, setReadingPdf] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [persistOptIn, setPersistOptIn] = useState(false);

  const handleLoadSireFile = async (e: React.ChangeEvent<HTMLInputElement>, mod: 'compras' | 'ventas') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const valid = validateFile(file, ['.txt', '.csv'], FILE_LIMITS.maxSireBytes);
    if (!valid.ok) {
      setErrorMsg(valid.error);
      return;
    }

    setErrorMsg(null);
    try {
      const text = await file.text();
      const analyzed = analyzeSireText(text, file.name, mod);
      if (mod === 'compras') {
        setCompras(analyzed);
        if (persistOptIn) saveOptionalSession('compras', analyzed);
      } else {
        setVentas(analyzed);
        if (persistOptIn) saveOptionalSession('ventas', analyzed);
      }
      setActiveModule(mod);
      setPage(1);
      toast({
        title: `${mod === 'compras' ? 'RCE Compras' : 'RVIE Ventas'} procesado`,
        description: `${analyzed.reconciliation.filasProcesadas} filas procesadas, ${analyzed.reconciliation.filasRechazadas} rechazadas.`,
      });
    } catch {
      setErrorMsg('No se pudo leer el archivo. Verifica que sea TXT o CSV en UTF-8 o Latin-1.');
    }
  };

  const saveOptionalSession = (mod: 'compras' | 'ventas', data: SireAnalysisResult) => {
    try {
      const existing = JSON.parse(window.localStorage.getItem(OPTIN_STORAGE_KEY) ?? '{}');
      existing[mod] = {
        savedAt: new Date().toISOString(),
        fileName: data.fileName,
        empresaRuc: data.empresaRuc,
        periodo: data.periodo,
        totals: data.totals,
        reconciliation: data.reconciliation,
      };
      window.localStorage.setItem(OPTIN_STORAGE_KEY, JSON.stringify(existing));
    } catch {
      // ignorar
    }
  };

  const handleClearAll = () => {
    setCompras(null);
    setVentas(null);
    setRateFilter('todos');
    setSearchFilter('');
    setPage(1);
    setPdtNotices([]);
    setErrorMsg(null);
    try {
      window.localStorage.removeItem(OPTIN_STORAGE_KEY);
    } catch {
      // ignorar
    }
  };

  const handleImportPdtPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const valid = validateFile(file, ['.pdf'], FILE_LIMITS.maxPdfBytes);
    if (!valid.ok) {
      setErrorMsg(valid.error);
      return;
    }
    setReadingPdf(true);
    setPdtNotices([]);
    setErrorMsg(null);
    try {
      const extracted = await parsePdt621Pdf(file);
      const msgs = [...extracted.warnings];
      if (extracted.ruc) msgs.push(`RUC detectado en PDF: ${extracted.ruc}`);
      if (extracted.periodo) msgs.push(`Periodo detectado en PDF: ${extracted.periodo}`);
      // Solo rellenar campos encontrados (nunca convertir vacío a 0)
      if (extracted.saldoFavorAnterior !== null) setSaldoAntStr(String(extracted.saldoFavorAnterior));
      if (extracted.saldoPercepciones !== null) setPercepStr(String(extracted.saldoPercepciones));
      if (extracted.saldoRetenciones !== null) setRetenStr(String(extracted.saldoRetenciones));
      setPdtNotices(msgs);
    } catch {
      setErrorMsg('No se pudo analizar el PDF de PDT 621. Ingresa los saldos manualmente.');
    } finally {
      setReadingPdf(false);
    }
  };

  const combined = useMemo(() => {
    if (!compras && !ventas) return null;
    return buildCombinedPreliquidation(compras, ventas, {
      regimen,
      tasaRentaPct: Number.isFinite(parseLocalizedNumber(tasaRentaStr)) ? parseLocalizedNumber(tasaRentaStr) : 1,
      saldoFavorAnterior: Number.isFinite(parseLocalizedNumber(saldoAntStr)) ? parseLocalizedNumber(saldoAntStr) : 0,
      saldoPercepciones: Number.isFinite(parseLocalizedNumber(percepStr)) ? parseLocalizedNumber(percepStr) : 0,
      saldoRetenciones: Number.isFinite(parseLocalizedNumber(retenStr)) ? parseLocalizedNumber(retenStr) : 0,
      rounding,
    });
  }, [compras, ventas, regimen, tasaRentaStr, saldoAntStr, percepStr, retenStr, rounding]);

  const currentResult = activeModule === 'compras' ? compras : ventas;

  const filteredRecords = useMemo(() => {
    if (!currentResult) return [];
    const q = searchFilter.trim().toLowerCase();
    return currentResult.records.filter(r => {
      if (rateFilter !== 'todos' && r.rateBucket !== rateFilter) return false;
      if (!q) return true;
      return (
        r.terceroNombre.toLowerCase().includes(q) ||
        r.nroDocTercero.toLowerCase().includes(q) ||
        `${r.serie}-${r.numero}`.toLowerCase().includes(q)
      );
    });
  }, [currentResult, rateFilter, searchFilter]);

  const filteredTotals = useMemo(() => {
    return filteredRecords.reduce(
      (acc, r) => ({
        base: acc.base + r.base,
        igv: acc.igv + r.igv,
        total: acc.total + r.total,
      }),
      { base: 0, igv: 0, total: 0 }
    );
  }, [filteredRecords]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const pagedRecords = filteredRecords.slice((page - 1) * pageSize, page * pageSize);

  const handleExport = async () => {
    if (!compras && !ventas) return;
    setExporting(true);
    try {
      await exportSireToExcel(compras, ventas, combined);
      toast({ title: 'Excel exportado', description: 'Se generó el libro con hojas Resumen, Compras/Ventas y Alertas.' });
    } catch {
      setErrorMsg('No se pudo exportar el Excel.');
    } finally {
      setExporting(false);
    }
  };

  const handleCopyCasillas = () => {
    if (!combined) return;
    const text = [
      `Periodo: ${combined.periodo || '—'} | RUC: ${combined.empresaRuc || '—'}`,
      `Débito Fiscal (IGV Ventas): S/ ${combined.debitoFiscal.toFixed(2)}`,
      `Crédito Fiscal (IGV Compras): S/ ${combined.creditoFiscal.toFixed(2)}`,
      `IGV a Pagar Estimado: S/ ${combined.tributoIgvPagar.toFixed(2)}`,
      `Saldo a Favor Siguiente: S/ ${combined.saldoAFavorSiguiente.toFixed(2)}`,
      `Casilla 301 (Ingresos Netos): S/ ${combined.casilla301.toFixed(2)}`,
      `Casilla 312 (Pago a Cuenta Renta): S/ ${combined.casilla312.toFixed(2)}`,
      `Total Estimado a Pagar: S/ ${combined.totalEstimadoPagar.toFixed(2)}`,
    ].join('\n');
    void copyToClipboard(text, () => {
      toast({ title: 'Casillas copiadas', description: 'Resumen listo para contraste con tu Declaración Fácil 621.' });
    });
  };

  return (
    <div className="space-y-5">
      {/* Zona de carga */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileSpreadsheet className="h-5 w-5 text-primary" aria-hidden />
            Cargar propuestas SIRE (TXT / CSV)
          </CardTitle>
          <CardDescription>
            Todo el análisis ocurre localmente en tu navegador (ningún archivo se envía a servidores). Por defecto los resultados permanecen solo en memoria.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 p-4 text-center hover:bg-primary/10">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-primary">
                <Upload className="h-4 w-4" aria-hidden />
                {compras ? `Cambiar Compras (RCE): ${compras.fileName}` : 'Subir RCE Compras (TXT / CSV)'}
              </span>
              {compras ? (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {compras.reconciliation.filasProcesadas} procesadas · {compras.reconciliation.filasRechazadas} rechazadas
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">Separa automáticamente | ; TAB ,</span>
              )}
              <input type="file" accept=".txt,.csv" className="sr-only" onChange={e => void handleLoadSireFile(e, 'compras')} />
            </label>

            <label className="flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-biluz-teal/50 bg-biluz-teal/5 p-4 text-center hover:bg-biluz-teal/15">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-foreground">
                <Upload className="h-4 w-4 text-accent-accessible" aria-hidden />
                {ventas ? `Cambiar Ventas (RVIE): ${ventas.fileName}` : 'Subir RVIE Ventas (TXT / CSV)'}
              </span>
              {ventas ? (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {ventas.reconciliation.filasProcesadas} procesadas · {ventas.reconciliation.filasRechazadas} rechazadas
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">Detecta correlativos faltantes y duplicados</span>
              )}
              <input type="file" accept=".txt,.csv" className="sr-only" onChange={e => void handleLoadSireFile(e, 'ventas')} />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <Switch id="sire-optin" checked={persistOptIn} onCheckedChange={setPersistOptIn} />
              <Label htmlFor="sire-optin" className="text-xs text-muted-foreground cursor-pointer">
                Guardar resumen opcionalmente en este navegador
              </Label>
            </div>

            {(compras || ventas) ? (
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" className="h-10 gap-1.5" disabled={exporting} onClick={() => void handleExport()}>
                  <Download className="h-4 w-4" aria-hidden />
                  {exporting ? 'Generando...' : 'Exportar Excel multi-hoja'}
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-10 gap-1.5 text-destructive" onClick={handleClearAll}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Limpiar memoria
                </Button>
              </div>
            ) : null}
          </div>

          {errorMsg ? (
            <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground flex gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" aria-hidden />
              <span>{errorMsg}</span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* KPIs globales cuando hay datos */}
      {(compras || ventas) ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border bg-card p-3.5">
            <p className="text-xs font-semibold text-muted-foreground">IGV Ventas (Débito)</p>
            <p className="text-xl font-bold tabular-nums text-foreground">{formatPEN(ventas?.totals.igv ?? 0)}</p>
          </div>
          <div className="rounded-xl border bg-card p-3.5">
            <p className="text-xs font-semibold text-muted-foreground">IGV Compras (Crédito)</p>
            <p className="text-xl font-bold tabular-nums text-foreground">{formatPEN(compras?.totals.igv ?? 0)}</p>
          </div>
          <div className="rounded-xl border bg-card p-3.5">
            <p className="text-xs font-semibold text-muted-foreground">Diferencia IGV Bruta</p>
            <p className="text-xl font-bold tabular-nums text-primary">{formatPEN(combined?.igvBruto ?? 0)}</p>
          </div>
          <div className="rounded-xl border bg-card p-3.5">
            <p className="text-xs font-semibold text-muted-foreground">Alertas / Rechazadas</p>
            <p className="text-xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
              {(compras?.issues.length ?? 0) + (ventas?.issues.length ?? 0)} / {(compras?.reconciliation.filasRechazadas ?? 0) + (ventas?.reconciliation.filasRechazadas ?? 0)}
            </p>
          </div>
        </div>
      ) : null}

      {/* Preliquidación PDT 621 */}
      {combined ? (
        <Card className="border-primary/30">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle className="text-lg">Preliquidación PDT 621 (referencial)</CardTitle>
              <CardDescription>
                Cruza mismo RUC y periodo. Las diferencias se explican únicamente por operaciones reales sustentadas.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border bg-secondary px-3 py-1.5 text-xs font-semibold hover:bg-muted">
                <FileText className="h-3.5 w-3.5" aria-hidden />
                {readingPdf ? 'Leyendo PDF...' : 'Importar PDF PDT anterior'}
                <input type="file" accept=".pdf" className="sr-only" onChange={e => void handleImportPdtPdf(e)} />
              </label>
              <Button type="button" variant="outline" size="sm" className="h-10 gap-1.5" onClick={handleCopyCasillas}>
                <Copy className="h-4 w-4" aria-hidden />
                Copiar casillas
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {combined.advertencias.length > 0 ? (
              <div role="alert" className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-xs sm:text-sm space-y-1">
                {combined.advertencias.map((adv, idx) => (
                  <p key={idx} className="font-medium text-foreground">• {adv}</p>
                ))}
              </div>
            ) : null}
            {pdtNotices.length > 0 ? (
              <div role="status" className="rounded-lg border bg-muted/40 p-3 text-xs space-y-1">
                {pdtNotices.map((n, i) => <p key={i}>{n}</p>)}
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <div className="space-y-1">
                <Label htmlFor="pdt-regimen">Régimen</Label>
                <Select value={regimen} onValueChange={v => setRegimen(v as 'RMT' | 'RG' | 'RER')}>
                  <SelectTrigger id="pdt-regimen" className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="RMT">MYPE Tributario</SelectItem>
                    <SelectItem value="RG">Régimen General</SelectItem>
                    <SelectItem value="RER">Especial (RER 1.5%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="pdt-tasa">% Renta</Label>
                <Input
                  id="pdt-tasa"
                  inputMode="decimal"
                  disabled={regimen === 'RER'}
                  value={regimen === 'RER' ? '1.5' : tasaRentaStr}
                  onChange={e => setTasaRentaStr(e.target.value)}
                  className="h-10 tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pdt-saldo">Saldo favor ant.</Label>
                <Input id="pdt-saldo" inputMode="decimal" placeholder="0.00" value={saldoAntStr} onChange={e => setSaldoAntStr(e.target.value)} className="h-10 tabular-nums" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pdt-percep">Percepciones</Label>
                <Input id="pdt-percep" inputMode="decimal" placeholder="0.00" value={percepStr} onChange={e => setPercepStr(e.target.value)} className="h-10 tabular-nums" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pdt-reten">Retenciones</Label>
                <Input id="pdt-reten" inputMode="decimal" placeholder="0.00" value={retenStr} onChange={e => setRetenStr(e.target.value)} className="h-10 tabular-nums" />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch id="pdt-round" checked={rounding} onCheckedChange={setRounding} />
              <Label htmlFor="pdt-round" className="text-xs text-muted-foreground cursor-pointer">
                Redondeo a soles enteros (como Formulario Virtual 621)
              </Label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">IGV a pagar estimado</p>
                <p className="text-lg font-bold tabular-nums">{formatPEN(combined.tributoIgvPagar)}</p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Saldo a favor siguiente</p>
                <p className="text-lg font-bold tabular-nums text-accent-accessible">{formatPEN(combined.saldoAFavorSiguiente)}</p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Casilla 301 / 312 (Renta)</p>
                <p className="text-sm font-bold tabular-nums">{formatPEN(combined.casilla301)} → {formatPEN(combined.casilla312)}</p>
              </div>
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-3">
                <p className="text-xs font-semibold text-primary">Total estimado a pagar</p>
                <p className="text-xl font-bold tabular-nums text-primary">{formatPEN(combined.totalEstimadoPagar)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Detalle y alertas por módulo */}
      {currentResult ? (
        <Card>
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                {compras ? (
                  <Button type="button" variant={activeModule === 'compras' ? 'default' : 'outline'} size="sm" className="h-10" onClick={() => { setActiveModule('compras'); setPage(1); }}>
                    Compras ({compras.reconciliation.filasProcesadas})
                  </Button>
                ) : null}
                {ventas ? (
                  <Button type="button" variant={activeModule === 'ventas' ? 'default' : 'outline'} size="sm" className="h-10" onClick={() => { setActiveModule('ventas'); setPage(1); }}>
                    Ventas ({ventas.reconciliation.filasProcesadas})
                  </Button>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground tabular-nums">
                <span>Leídas: <strong>{currentResult.reconciliation.filasLeidas}</strong></span>
                <span>Procesadas: <strong>{currentResult.reconciliation.filasProcesadas}</strong></span>
                <span>Rechazadas: <strong>{currentResult.reconciliation.filasRechazadas}</strong></span>
                <span>Duplicadas: <strong>{currentResult.reconciliation.filasDuplicadas}</strong></span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                type="search"
                placeholder="Filtrar por proveedor/cliente, RUC o serie-número..."
                value={searchFilter}
                onChange={e => { setSearchFilter(e.target.value); setPage(1); }}
                className="h-10 sm:max-w-sm"
                aria-label="Filtrar comprobantes"
              />
              <div className="flex flex-wrap gap-1.5">
                {(['todos', '18%', '10.5%', '10%', 'otro', 'sin_tasa'] as const).map(b => (
                  <Button
                    key={b}
                    type="button"
                    variant={rateFilter === b ? 'default' : 'outline'}
                    size="sm"
                    className="h-9 text-xs"
                    onClick={() => { setRateFilter(b); setPage(1); }}
                  >
                    {b === 'todos' ? 'Todas' : b}
                  </Button>
                ))}
              </div>
            </div>

            {/* Totales generales vs filtrados */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs rounded-lg border bg-muted/30 p-3 tabular-nums">
              <div>
                <span className="font-bold text-foreground">Total general ({currentResult.totals.count} filas): </span>
                Base {formatPEN(currentResult.totals.base)} · IGV {formatPEN(currentResult.totals.igv)} · Total {formatPEN(currentResult.totals.total)}
              </div>
              <div>
                <span className="font-bold text-primary">Total filtrado ({filteredRecords.length} filas): </span>
                Base {formatPEN(filteredTotals.base)} · IGV {formatPEN(filteredTotals.igv)} · Total {formatPEN(filteredTotals.total)}
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <Tabs defaultValue="detalle">
              <TabsList className="mb-3">
                <TabsTrigger value="detalle" className="min-h-[40px]">Detalle ({filteredRecords.length})</TabsTrigger>
                <TabsTrigger value="alertas" className="min-h-[40px]">
                  Alertas ({currentResult.issues.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="detalle" className="space-y-3">
                <div className="table-scroll-container max-h-[520px]">
                  <table className="table-sticky-head w-full text-xs border-collapse min-w-[720px]">
                    <thead>
                      <tr className="bg-secondary text-left border-b">
                        <th className="px-1.5 py-2 font-bold whitespace-nowrap">Fila</th>
                        <th className="px-1.5 py-2 font-bold whitespace-nowrap">Emisión</th>
                        <th className="px-1.5 py-2 font-bold whitespace-nowrap">Tipo</th>
                        <th className="px-1.5 py-2 font-bold whitespace-nowrap">Serie-Núm</th>
                        <th className="px-1.5 py-2 font-bold">Doc / Razón Social</th>
                        <th className="px-1.5 py-2 font-bold text-right whitespace-nowrap">Base</th>
                        <th className="px-1.5 py-2 font-bold text-right whitespace-nowrap">IGV</th>
                        <th className="px-1.5 py-2 font-bold text-right whitespace-nowrap">Total</th>
                        <th className="px-1.5 py-2 font-bold whitespace-nowrap">Tasa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedRecords.map(r => (
                        <tr key={`${r.sourceRow}-${r.serie}-${r.numero}`} className={`border-b hover:bg-muted/30 ${r.isDuplicate ? 'bg-amber-500/10' : ''}`}>
                          <td className="px-1.5 py-2 tabular-nums text-muted-foreground whitespace-nowrap">{r.sourceRow}</td>
                          <td className="px-1.5 py-2 tabular-nums whitespace-nowrap">{r.fechaEmision}</td>
                          <td className="px-1.5 py-2 whitespace-nowrap">{r.tipoCpCode}</td>
                          <td className="px-1.5 py-2 font-mono whitespace-nowrap">{r.serie}-{r.numero}</td>
                          <td className="px-1.5 py-2 max-w-[160px] truncate" title={`${r.nroDocTercero} ${r.terceroNombre}`}>
                            <span className="font-mono text-muted-foreground mr-1">{r.nroDocTercero}</span>
                            {r.terceroNombre}
                          </td>
                          <td className="px-1.5 py-2 text-right tabular-nums whitespace-nowrap">{formatPEN(r.base)}</td>
                          <td className="px-1.5 py-2 text-right tabular-nums whitespace-nowrap">{formatPEN(r.igv)}</td>
                          <td className="px-1.5 py-2 text-right tabular-nums font-semibold whitespace-nowrap">{formatPEN(r.total)}</td>
                          <td className="px-1.5 py-2 whitespace-nowrap">
                            <Badge variant={r.rateBucket === 'otro' ? 'destructive' : 'secondary'} className="text-[10px]">
                              {r.rateBucket}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 ? (
                  <div className="flex items-center justify-between text-xs pt-1">
                    <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
                      Anterior
                    </Button>
                    <span className="tabular-nums text-muted-foreground">Página {page} de {totalPages}</span>
                    <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
                      Siguiente
                    </Button>
                  </div>
                ) : null}
              </TabsContent>

              <TabsContent value="alertas" className="space-y-2">
                {currentResult.issues.length === 0 ? (
                  <div role="status" className="rounded-lg border border-biluz-teal/40 bg-biluz-teal/5 p-4 text-sm flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-accent-accessible shrink-0" aria-hidden />
                    Sin alertas de tasa, cuadre, correlativo ni duplicados en este archivo.
                  </div>
                ) : (
                  <div role="region" aria-label="Alertas detectadas en archivo SIRE" className="space-y-2 max-h-[420px] overflow-y-auto">
                    {currentResult.issues.map((it, idx) => (
                      <div key={idx} className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={it.tipo === 'rechazada' || it.tipo === 'duplicado' ? 'destructive' : 'outline'} className="text-[10px] uppercase">
                            {it.tipo}
                          </Badge>
                          {it.sourceRow > 0 ? <span className="font-mono text-muted-foreground">Fila {it.sourceRow}</span> : null}
                        </div>
                        <p className="font-medium text-foreground">{it.detalle}</p>
                        {it.rawLine ? (
                          <p className="font-mono text-[11px] text-muted-foreground truncate" title={it.rawLine}>
                            Original: {it.rawLine}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
