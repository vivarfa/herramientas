// Motor puro de análisis SIRE (RCE Compras y RVIE Ventas) + preliquidación PDT 621.
// Sin recomendaciones de generar gastos artificiales; incluye conciliación completa de filas
// (leídas, procesadas, rechazadas, duplicadas) y exportación Excel sanitizada contra fórmulas.

import { sanitizeExcelCell, sanitizeSheetName } from './security';

export type SireModule = 'compras' | 'ventas';
export type RateBucket = '18%' | '10%' | '10.5%' | 'otro' | 'sin_tasa';

export const DOC_TYPE_MAP: Record<string, string> = {
  '1': '01 – Factura',
  '2': '02 – Recibo por Honorarios',
  '3': '03 – Boleta de Venta',
  '4': '04 – Liquidación de Compra',
  '7': '07 – Nota de Crédito',
  '8': '08 – Nota de Débito',
  '12': '12 – Ticket o cinta',
  '13': '13 – Doc. bancos/financieras',
  '14': '14 – Recibo servicios públicos',
  '50': '50 – DUA / DAM',
  '52': '52 – Despacho Simplificado',
  '53': '53 – Declaración Courier',
  '54': '54 – Liquidación Cobranza',
};

const FIELD_ALIASES: Record<SireModule, Record<string, string[]>> = {
  compras: {
    empresa_ruc: ['RUC'],
    empresa_nombre: ['APELLIDOS Y NOMBRES O RAZON SOCIAL', 'RAZON SOCIAL'],
    periodo: ['PERIODO'],
    car_sunat: ['CAR SUNAT'],
    fecha_emision: ['FECHA DE EMISION', 'FECHA EMISION'],
    tipo_cp_doc: ['TIPO CP/DOC', 'TIPO CP/DOC.', 'TIPO CP', 'TIPO DOC'],
    serie_cdp: ['SERIE DEL CDP', 'SERIE'],
    nro_cp: ['NRO CP O DOC. NRO INICIAL', 'NRO CP O DOC. NRO INICIAL (RANGO)', 'NRO CP O DOC NRO INICIAL', 'NUMERO', 'NRO CP'],
    nro_doc_identidad: ['NRO DOC IDENTIDAD', 'NRO DOC. IDENTIDAD', 'NRO DOC', 'NUM DOC'],
    tercero_nombre: ['APELLIDOS NOMBRES/ RAZON SOCIAL', 'APELLIDOS NOMBRES/RAZON SOCIAL', 'PROVEEDOR', 'RAZON SOCIAL PROVEEDOR'],
    bi_gravado_dg: ['BI GRAVADO DG'],
    igv_dg: ['IGV / IPM DG', 'IGV/IPM DG'],
    bi_gravado_dgng: ['BI GRAVADO DGNG'],
    igv_dgng: ['IGV / IPM DGNG', 'IGV/IPM DGNG'],
    bi_gravado_dng: ['BI GRAVADO DNG'],
    igv_dng: ['IGV / IPM DNG', 'IGV/IPM DNG'],
    valor_adq_ng: ['VALOR ADQ. NG', 'VALOR ADQ NG'],
    isc: ['ISC'],
    icbper: ['ICBPER'],
    otros_trib_cargos: ['OTROS TRIB/ CARGOS', 'OTROS TRIB/CARGOS', 'OTROS TRIBUTOS'],
    total_cp: ['TOTAL CP', 'TOTAL'],
    moneda: ['MONEDA'],
    tipo_cambio: ['TIPO DE CAMBIO', 'TIPO CAMBIO'],
    est_comp: ['EST. COMP', 'EST COMP'],
  },
  ventas: {
    empresa_ruc: ['RUC'],
    empresa_nombre: ['RAZON SOCIAL', 'APELLIDOS Y NOMBRES O RAZON SOCIAL'],
    periodo: ['PERIODO', 'DES. PER'],
    car_sunat: ['CAR SUNAT'],
    fecha_emision: ['FECHA DE EMISION', 'FECHA EMISION'],
    tipo_cp_doc: ['TIPO CP/DOC', 'TIPO CP/DOC.', 'TIPO CP', 'TIPO DOC'],
    serie_cdp: ['SERIE DEL CDP', 'SERIE'],
    nro_cp: ['NRO CP O DOC. NRO INICIAL (RANGO)', 'NRO CP O DOC NRO INICIAL (RANGO)', 'NRO CP O DOC. NRO INICIAL', 'NUMERO', 'NRO CP'],
    nro_doc_identidad: ['NRO DOC IDENTIDAD', 'NRO DOC. IDENTIDAD', 'NRO DOC.', 'NRO DOC'],
    tercero_nombre: ['APELLIDOS NOMBRES/ RAZON SOCIAL', 'APELLIDOS NOMBRES/RAZON SOCIAL', 'ADQUIRIENTE', 'CLIENTE'],
    valor_facturado_exportacion: ['VALOR FACTURADO EXPORTACION'],
    bi_gravada: ['BI GRAVADA', 'BI GRAVADO', 'BASE IMPONIBLE'],
    dscto_bi: ['DSCTO BI', 'DESCUENTO BI'],
    igv: ['IGV / IPM', 'IGV/IPM'],
    dscto_igv: ['DSCTO IGV / IPM', 'DSCTO IGV', 'DESCUENTO IGV'],
    mto_exonerado: ['MTO EXONERADO', 'MONTO EXONERADO'],
    mto_inafecto: ['MTO INAFECTO', 'MONTO INAFECTO'],
    isc: ['ISC'],
    bi_grav_ivap: ['BI GRAV IVAP', 'BASE IMPONIBLE IVAP'],
    ivap: ['IVAP'],
    icbper: ['ICBPER'],
    otros_tributos: ['OTROS TRIBUTOS', 'OTROS TRIB/ CARGOS'],
    total_cp: ['TOTAL CP', 'IMPORTE TOTAL', 'TOTAL'],
    moneda: ['MONEDA'],
    tipo_cambio: ['TIPO CAMBIO', 'TIPO DE CAMBIO'],
    est_comp: ['EST. COMP', 'EST COMP', 'DESC. COMP'],
  },
};

export interface SireRecord {
  sourceRow: number;
  rawLine: string;
  module: SireModule;
  periodo: string;
  fechaEmision: string;
  tipoCpCode: string;
  tipoCpLabel: string;
  serie: string;
  numero: string;
  nroDocTercero: string;
  terceroNombre: string;
  moneda: string;
  tipoCambio: number;
  base: number;
  igv: number;
  noGravado: number;
  otros: number;
  total: number;
  rateBucket: RateBucket;
  tasaPct: number | null;
  isNotaCredito: boolean;
  isDuplicate: boolean;
  estadoComp: string;
}

export interface SireIssue {
  sourceRow: number;
  tipo: 'tasa' | 'cuadre' | 'correlativo' | 'duplicado' | 'desfase' | 'rechazada';
  detalle: string;
  base?: number;
  impuesto?: number;
  tasaDetectada?: number | null;
  rawLine?: string;
}

export interface SireRejectedRow {
  sourceRow: number;
  motivo: string;
  rawLine: string;
}

export interface SireReconciliation {
  filasLeidas: number;
  filasProcesadas: number;
  filasRechazadas: number;
  filasDuplicadas: number;
}

export interface SireAnalysisResult {
  module: SireModule;
  fileName: string;
  empresaRuc: string;
  empresaNombre: string;
  periodo: string;
  separator: string;
  reconciliation: SireReconciliation;
  totals: {
    base: number;
    igv: number;
    noGravado: number;
    otros: number;
    total: number;
    count: number;
  };
  rateTotals: Record<RateBucket, { count: number; base: number; igv: number; total: number }>;
  records: SireRecord[];
  issues: SireIssue[];
  rejected: SireRejectedRow[];
}

export interface PdtInputs {
  regimen: 'RMT' | 'RG' | 'RER';
  tasaRentaPct: number;
  saldoFavorAnterior: number;
  saldoPercepciones: number;
  saldoRetenciones: number;
  rounding: boolean;
}

export interface CombinedPreliquidation {
  debitoFiscal: number;
  creditoFiscal: number;
  igvBruto: number;
  saldoAnterior: number;
  saldoPercepciones: number;
  saldoRetenciones: number;
  igvNeto: number;
  tributoIgvPagar: number;
  saldoAFavorSiguiente: number;
  casilla301: number;
  casilla312: number;
  totalEstimadoPagar: number;
  rucCoincide: boolean | null;
  periodoCoincide: boolean | null;
  empresaRuc: string;
  empresaNombre: string;
  periodo: string;
  advertencias: string[];
}

function q2(v: number): number {
  return Number.isFinite(v) ? Math.round((v + Number.EPSILON) * 100) / 100 : 0;
}

function normHdr(v: unknown): string {
  return String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/"/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseMoney(raw: unknown): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? q2(raw) : 0;
  let text = String(raw ?? '').trim().replace(/"/g, '');
  if (!text) return 0;
  let neg = false;
  if (text.startsWith('(') && text.endsWith(')')) {
    neg = true;
    text = text.slice(1, -1).trim();
  }
  text = text.replace(/\s+/g, '');
  // Descartar RUCs / CARs largos sin separador decimal
  if (/^\d{9,}$/.test(text)) return 0;
  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(text)) {
    text = text.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d+,\d+$/.test(text)) {
    text = text.replace(',', '.');
  } else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) {
    text = text.replace(/,/g, '');
  }
  if (!/^-?\d+(\.\d+)?$/.test(text)) return 0;
  const n = Number.parseFloat(text);
  return Number.isFinite(n) ? q2(neg ? -Math.abs(n) : n) : 0;
}

function normCpCode(raw: unknown): string {
  const digits = String(raw ?? '').replace(/\.0$/, '').replace(/\D/g, '');
  if (!digits) return '';
  return String(Number.parseInt(digits, 10));
}

function detectSeparator(lines: string[]): string {
  const sample = lines.slice(0, 8).join('\n');
  const candidates = ['|', ';', '\t', ','];
  let best = '|';
  let bestScore = -1;
  for (const sep of candidates) {
    const score = sample.split(sep).length - 1;
    if (score > bestScore) {
      bestScore = score;
      best = sep;
    }
  }
  return best;
}

function splitDelimitedLine(line: string, sep: string): string[] {
  if (sep !== ',' && sep !== ';') {
    return line.split(sep).map(c => c.trim().replace(/^"|"$/g, ''));
  }
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === sep && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function detectModule(headerCells: string[], fileName: string): SireModule {
  const joined = headerCells.map(normHdr).join(' ');
  const fn = fileName.toUpperCase();
  if (joined.includes('BI GRAVADO DG') || joined.includes('VALOR ADQ')) return 'compras';
  if (joined.includes('BI GRAVADA') || joined.includes('VALOR FACTURADO EXPORTACION') || joined.includes('MTO EXONERADO')) return 'ventas';
  if (fn.includes('RCE') || fn.includes('COMPRA') || fn.includes('LE') && fn.includes('080400')) return 'compras';
  if (fn.includes('RVIE') || fn.includes('VENTA') || fn.includes('LE') && fn.includes('140400')) return 'ventas';
  return 'compras';
}

function mapColumns(headerCells: string[], mod: SireModule): Record<string, number> {
  const norm = headerCells.map(normHdr);
  const aliases = FIELD_ALIASES[mod];
  const map: Record<string, number> = {};
  for (const [field, names] of Object.entries(aliases)) {
    const idx = norm.findIndex(h => names.includes(h));
    if (idx >= 0) map[field] = idx;
  }
  // Fallback por coincidencia parcial en campos clave
  if (map.total_cp === undefined) {
    const idx = norm.findIndex(h => h.includes('TOTAL CP') || h === 'TOTAL');
    if (idx >= 0) map.total_cp = idx;
  }
  if (map.fecha_emision === undefined) {
    const idx = norm.findIndex(h => h.includes('EMISION'));
    if (idx >= 0) map.fecha_emision = idx;
  }
  return map;
}

function classifyRate(base: number, igv: number): { bucket: RateBucket; pct: number | null } {
  const absB = Math.abs(base);
  const absI = Math.abs(igv);
  if (absB === 0 && absI === 0) return { bucket: 'sin_tasa', pct: null };
  if (absB === 0 && absI > 0) return { bucket: 'otro', pct: null };
  const pct = q2((absI / absB) * 100);
  if (Math.abs(pct - 18) <= 0.35) return { bucket: '18%', pct };
  if (Math.abs(pct - 10.5) <= 0.35) return { bucket: '10.5%', pct };
  if (Math.abs(pct - 10) <= 0.35) return { bucket: '10%', pct };
  if (absI === 0) return { bucket: 'sin_tasa', pct: 0 };
  return { bucket: 'otro', pct };
}

function isDateToken(v: string): boolean {
  return /^\d{2}\/\d{2}\/\d{4}$/.test(v.trim()) || /^\d{4}-\d{2}-\d{2}$/.test(v.trim());
}

/**
 * Reconstruye o detecta una fila desplazada (ej. razón social con separador sin comillas)
 * desplazando únicamente si la columna de fecha no coincide pero una adyacente sí.
 */
function alignRowIfShifted(cells: string[], expectedHeaderLen: number, fechaIdx: number): {
  cells: string[];
  shifted: boolean;
} {
  if (cells.length === expectedHeaderLen || fechaIdx < 0) {
    return { cells, shifted: false };
  }
  if (fechaIdx < cells.length && isDateToken(cells[fechaIdx])) {
    return { cells, shifted: false };
  }
  // Intenta encontrar la fecha en +/- 2 posiciones
  for (let delta = -2; delta <= 2; delta += 1) {
    if (delta === 0) continue;
    const candidate = fechaIdx + delta;
    if (candidate >= 0 && candidate < cells.length && isDateToken(cells[candidate])) {
      if (delta > 0) {
        return { cells: cells.slice(delta), shifted: true };
      }
      return { cells: [...new Array(Math.abs(delta)).fill(''), ...cells], shifted: true };
    }
  }
  return { cells, shifted: false };
}

export function analyzeSireText(
  rawText: string,
  fileName: string,
  forcedModule?: SireModule
): SireAnalysisResult {
  const cleanedText = rawText.replace(/^\uFEFF/, '');
  const allLines = cleanedText.split(/\r?\n/);
  const nonEmpty: Array<{ lineNum: number; text: string }> = [];
  for (let i = 0; i < allLines.length; i += 1) {
    if (allLines[i].trim().length > 0) {
      nonEmpty.push({ lineNum: i + 1, text: allLines[i] });
    }
  }

  const sep = detectSeparator(nonEmpty.map(l => l.text));
  const headerEntry = nonEmpty[0];
  const headerCells = headerEntry ? splitDelimitedLine(headerEntry.text, sep) : [];
  const hasHeader =
    headerCells.some(c => {
      const h = normHdr(c);
      return h.includes('RUC') || h.includes('FECHA') || h.includes('TOTAL') || h.includes('BI GRAV');
    });

  const mod: SireModule = forcedModule ?? detectModule(headerCells, fileName);
  const colMap = hasHeader ? mapColumns(headerCells, mod) : {};
  const dataEntries = hasHeader ? nonEmpty.slice(1) : nonEmpty;

  const records: SireRecord[] = [];
  const issues: SireIssue[] = [];
  const rejected: SireRejectedRow[] = [];
  const seenKeys = new Map<string, number>();
  const seriesNumbers = new Map<string, number[]>();

  let empresaRuc = '';
  let empresaNombre = '';
  let periodo = '';
  let duplicateCount = 0;

  const rateTotals: Record<RateBucket, { count: number; base: number; igv: number; total: number }> = {
    '18%': { count: 0, base: 0, igv: 0, total: 0 },
    '10%': { count: 0, base: 0, igv: 0, total: 0 },
    '10.5%': { count: 0, base: 0, igv: 0, total: 0 },
    otro: { count: 0, base: 0, igv: 0, total: 0 },
    sin_tasa: { count: 0, base: 0, igv: 0, total: 0 },
  };

  const get = (row: string[], field: string): string => {
    const idx = colMap[field];
    if (idx === undefined || idx < 0 || idx >= row.length) return '';
    return row[idx] ?? '';
  };

  for (const entry of dataEntries) {
    const rawCells = splitDelimitedLine(entry.text, sep);
    const minCols = Math.max(6, hasHeader ? Math.floor(headerCells.length * 0.45) : 6);
    if (rawCells.length < minCols) {
      const motivo = `Fila truncada: solo ${rawCells.length} columna(s) (se esperaban al menos ${minCols}).`;
      rejected.push({ sourceRow: entry.lineNum, motivo, rawLine: entry.text });
      issues.push({ sourceRow: entry.lineNum, tipo: 'rechazada', detalle: motivo, rawLine: entry.text });
      continue;
    }

    const { cells, shifted } = alignRowIfShifted(rawCells, headerCells.length, colMap.fecha_emision ?? -1);
    if (shifted) {
      issues.push({
        sourceRow: entry.lineNum,
        tipo: 'desfase',
        detalle: `Se detectó y realineó un posible desfase de columnas (${rawCells.length} vs ${headerCells.length}).`,
        rawLine: entry.text,
      });
    }

    const rowRuc = get(cells, 'empresa_ruc').replace(/\D/g, '');
    if (!empresaRuc && rowRuc.length === 11) empresaRuc = rowRuc;
    if (!empresaNombre) {
      const nm = get(cells, 'empresa_nombre').trim();
      if (nm) empresaNombre = nm;
    }
    const rowPeriodo = get(cells, 'periodo').replace(/\D/g, '').slice(0, 6);
    if (!periodo && rowPeriodo.length === 6) periodo = rowPeriodo;

    const tipoCpCode = normCpCode(get(cells, 'tipo_cp_doc')) || '0';
    const serie = get(cells, 'serie_cdp').trim().toUpperCase();
    const numero = get(cells, 'nro_cp').trim();
    const fechaEmision = get(cells, 'fecha_emision').trim();
    const nroDocTercero = get(cells, 'nro_doc_identidad').replace(/\s+/g, '');
    const terceroNombre = get(cells, 'tercero_nombre').trim();
    const moneda = (get(cells, 'moneda').trim() || 'PEN').toUpperCase();
    const tc = parseMoney(get(cells, 'tipo_cambio')) || 1;
    const estadoComp = get(cells, 'est_comp').trim();

    if (!serie && !numero && !fechaEmision) {
      const motivo = 'Fila sin fecha ni identificación de comprobante (serie/número vacíos).';
      rejected.push({ sourceRow: entry.lineNum, motivo, rawLine: entry.text });
      issues.push({ sourceRow: entry.lineNum, tipo: 'rechazada', detalle: motivo, rawLine: entry.text });
      continue;
    }

    let base = 0;
    let igv = 0;
    let noGravado = 0;
    let otros = 0;
    let total = 0;

    if (mod === 'compras') {
      const biDg = parseMoney(get(cells, 'bi_gravado_dg'));
      const igvDg = parseMoney(get(cells, 'igv_dg'));
      const biDgng = parseMoney(get(cells, 'bi_gravado_dgng'));
      const igvDgng = parseMoney(get(cells, 'igv_dgng'));
      const biDng = parseMoney(get(cells, 'bi_gravado_dng'));
      const igvDng = parseMoney(get(cells, 'igv_dng'));
      base = q2(biDg + biDgng + biDng);
      igv = q2(igvDg + igvDgng + igvDng);
      noGravado = parseMoney(get(cells, 'valor_adq_ng'));
      otros = q2(
        parseMoney(get(cells, 'isc')) +
        parseMoney(get(cells, 'icbper')) +
        parseMoney(get(cells, 'otros_trib_cargos'))
      );
      total = parseMoney(get(cells, 'total_cp'));
    } else {
      const biG = parseMoney(get(cells, 'bi_gravada'));
      const dsctoBi = parseMoney(get(cells, 'dscto_bi'));
      const igvG = parseMoney(get(cells, 'igv'));
      const dsctoIgv = parseMoney(get(cells, 'dscto_igv'));
      base = q2(biG + dsctoBi);
      igv = q2(igvG + dsctoIgv);
      noGravado = q2(
        parseMoney(get(cells, 'valor_facturado_exportacion')) +
        parseMoney(get(cells, 'mto_exonerado')) +
        parseMoney(get(cells, 'mto_inafecto'))
      );
      otros = q2(
        parseMoney(get(cells, 'isc')) +
        parseMoney(get(cells, 'ivap')) +
        parseMoney(get(cells, 'icbper')) +
        parseMoney(get(cells, 'otros_tributos'))
      );
      total = parseMoney(get(cells, 'total_cp'));
    }

    const { bucket, pct } = classifyRate(base, igv);
    const isNotaCredito = tipoCpCode === '7';

    // Control de duplicados por clave compuesta
    const dupKey = `${mod}|${nroDocTercero}|${tipoCpCode}|${serie}|${numero}|${fechaEmision}|${total.toFixed(2)}`;
    const prevRow = seenKeys.get(dupKey);
    let isDuplicate = false;
    if (prevRow !== undefined) {
      isDuplicate = true;
      duplicateCount += 1;
      issues.push({
        sourceRow: entry.lineNum,
        tipo: 'duplicado',
        detalle: `Comprobante duplicado (coincide con la fila ${prevRow}): ${serie}-${numero} (${nroDocTercero || 'sin doc'}).`,
        base,
        impuesto: igv,
        rawLine: entry.text,
      });
    } else {
      seenKeys.set(dupKey, entry.lineNum);
    }

    // Validación de tasa IGV
    if (bucket === 'otro') {
      issues.push({
        sourceRow: entry.lineNum,
        tipo: 'tasa',
        detalle: `Tasa IGV observada (${pct !== null ? `${pct.toFixed(2)}%` : 'sin base'}) en ${serie}-${numero}.`,
        base,
        impuesto: igv,
        tasaDetectada: pct,
      });
    }

    // Validación de cuadre aritmético (tolerancia S/ 0.15 por redondeo)
    const computedSum = q2(base + igv + noGravado + otros);
    if (Math.abs(total) > 0 && Math.abs(computedSum - total) > 0.15) {
      issues.push({
        sourceRow: entry.lineNum,
        tipo: 'cuadre',
        detalle: `Descuadre en ${serie}-${numero}: suma ${computedSum.toFixed(2)} vs Total ${total.toFixed(2)} (dif. ${(total - computedSum).toFixed(2)}).`,
        base,
        impuesto: igv,
      });
    }

    // Registrar correlativos en ventas por serie
    if (mod === 'ventas' && serie && /^\d+$/.test(numero)) {
      const k = `${tipoCpCode}|${serie}`;
      const list = seriesNumbers.get(k) ?? [];
      list.push(Number.parseInt(numero, 10));
      seriesNumbers.set(k, list);
    }

    const rec: SireRecord = {
      sourceRow: entry.lineNum,
      rawLine: entry.text,
      module: mod,
      periodo: rowPeriodo || periodo,
      fechaEmision,
      tipoCpCode,
      tipoCpLabel: DOC_TYPE_MAP[tipoCpCode] ?? `Cód. ${tipoCpCode}`,
      serie,
      numero,
      nroDocTercero,
      terceroNombre,
      moneda,
      tipoCambio: tc,
      base,
      igv,
      noGravado,
      otros,
      total,
      rateBucket: bucket,
      tasaPct: pct,
      isNotaCredito,
      isDuplicate,
      estadoComp,
    };

    records.push(rec);
    rateTotals[bucket].count += 1;
    rateTotals[bucket].base = q2(rateTotals[bucket].base + base);
    rateTotals[bucket].igv = q2(rateTotals[bucket].igv + igv);
    rateTotals[bucket].total = q2(rateTotals[bucket].total + total);
  }

  // Detectar saltos de correlativo en ventas
  if (mod === 'ventas') {
    for (const [k, nums] of seriesNumbers.entries()) {
      const uniq = Array.from(new Set(nums)).sort((a, b) => a - b);
      for (let i = 1; i < uniq.length; i += 1) {
        const gap = uniq[i] - uniq[i - 1];
        if (gap > 1 && gap <= 500) {
          const [tipo, ser] = k.split('|');
          const faltantes = gap === 2 ? `${uniq[i - 1] + 1}` : `${uniq[i - 1] + 1}–${uniq[i] - 1}`;
          issues.push({
            sourceRow: 0,
            tipo: 'correlativo',
            detalle: `Salto de correlativo en ${DOC_TYPE_MAP[tipo] ?? tipo} serie ${ser}: falta(n) ${faltantes}.`,
          });
        }
      }
    }
  }

  const totals = records.reduce(
    (acc, r) => ({
      base: q2(acc.base + r.base),
      igv: q2(acc.igv + r.igv),
      noGravado: q2(acc.noGravado + r.noGravado),
      otros: q2(acc.otros + r.otros),
      total: q2(acc.total + r.total),
      count: acc.count + 1,
    }),
    { base: 0, igv: 0, noGravado: 0, otros: 0, total: 0, count: 0 }
  );

  return {
    module: mod,
    fileName,
    empresaRuc,
    empresaNombre,
    periodo,
    separator: sep,
    reconciliation: {
      filasLeidas: dataEntries.length,
      filasProcesadas: records.length,
      filasRechazadas: rejected.length,
      filasDuplicadas: duplicateCount,
    },
    totals,
    rateTotals,
    records,
    issues,
    rejected,
  };
}

export function buildCombinedPreliquidation(
  compras: SireAnalysisResult | null,
  ventas: SireAnalysisResult | null,
  pdt: PdtInputs
): CombinedPreliquidation {
  const advertencias: string[] = [];
  let rucCoincide: boolean | null = null;
  let periodoCoincide: boolean | null = null;

  if (compras?.empresaRuc && ventas?.empresaRuc) {
    rucCoincide = compras.empresaRuc === ventas.empresaRuc;
    if (!rucCoincide) {
      advertencias.push(`Los RUCs no coinciden: Compras (${compras.empresaRuc}) vs Ventas (${ventas.empresaRuc}).`);
    }
  }
  if (compras?.periodo && ventas?.periodo) {
    periodoCoincide = compras.periodo === ventas.periodo;
    if (!periodoCoincide) {
      advertencias.push(`Los periodos no coinciden: Compras (${compras.periodo}) vs Ventas (${ventas.periodo}).`);
    }
  }

  const roundFn = (n: number) => (pdt.rounding ? Math.round(n) : q2(n));

  const debitoFiscal = roundFn(ventas?.totals.igv ?? 0);
  const creditoFiscal = roundFn(compras?.totals.igv ?? 0);
  const igvBruto = q2(debitoFiscal - creditoFiscal);
  const saldoAnterior = roundFn(Math.max(0, pdt.saldoFavorAnterior));
  const saldoPercepciones = roundFn(Math.max(0, pdt.saldoPercepciones));
  const saldoRetenciones = roundFn(Math.max(0, pdt.saldoRetenciones));

  const igvNeto = q2(igvBruto - saldoAnterior - saldoPercepciones - saldoRetenciones);
  const tributoIgvPagar = igvNeto > 0 ? roundFn(igvNeto) : 0;
  const saldoAFavorSiguiente = igvNeto < 0 ? roundFn(Math.abs(igvNeto)) : 0;

  const casilla301 = roundFn(Math.max(0, ventas?.totals.base ?? 0));
  const rateRenta = pdt.regimen === 'RER' ? 1.5 : Math.max(0, pdt.tasaRentaPct);
  const casilla312 = roundFn(casilla301 * (rateRenta / 100));
  const totalEstimadoPagar = roundFn(tributoIgvPagar + casilla312);

  if (compras?.reconciliation.filasRechazadas) {
    advertencias.push(`Compras tiene ${compras.reconciliation.filasRechazadas} fila(s) rechazada(s); revisa la hoja de alertas.`);
  }
  if (ventas?.reconciliation.filasRechazadas) {
    advertencias.push(`Ventas tiene ${ventas.reconciliation.filasRechazadas} fila(s) rechazada(s); revisa la hoja de alertas.`);
  }

  return {
    debitoFiscal,
    creditoFiscal,
    igvBruto,
    saldoAnterior,
    saldoPercepciones,
    saldoRetenciones,
    igvNeto,
    tributoIgvPagar,
    saldoAFavorSiguiente,
    casilla301,
    casilla312,
    totalEstimadoPagar,
    rucCoincide,
    periodoCoincide,
    empresaRuc: ventas?.empresaRuc || compras?.empresaRuc || '',
    empresaNombre: ventas?.empresaNombre || compras?.empresaNombre || '',
    periodo: ventas?.periodo || compras?.periodo || '',
    advertencias,
  };
}

/**
 * Exportación Excel multi-hoja cargada bajo demanda (dynamic import('xlsx')).
 * Todas las celdas de texto se neutralizan contra inyección de fórmulas.
 */
export async function exportSireToExcel(
  compras: SireAnalysisResult | null,
  ventas: SireAnalysisResult | null,
  combined: CombinedPreliquidation | null
): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  // 1. Hoja Resumen
  const summaryRows: Array<Array<string | number>> = [
    ['BILUZ — Reporte SIRE y Preliquidación PDT 621'],
    ['Procesamiento 100% en navegador. Verifique casillas oficiales antes de declarar.'],
    [],
  ];

  if (combined) {
    summaryRows.push(['RESUMEN COMBINADO PDT 621', 'Importe (S/)']);
    summaryRows.push(['RUC', sanitizeExcelCell(combined.empresaRuc)]);
    summaryRows.push(['Razón Social', sanitizeExcelCell(combined.empresaNombre)]);
    summaryRows.push(['Periodo', sanitizeExcelCell(combined.periodo)]);
    summaryRows.push(['Débito Fiscal (IGV Ventas)', combined.debitoFiscal]);
    summaryRows.push(['Crédito Fiscal (IGV Compras)', combined.creditoFiscal]);
    summaryRows.push(['Saldo a Favor Anterior', combined.saldoAnterior]);
    summaryRows.push(['Percepciones', combined.saldoPercepciones]);
    summaryRows.push(['Retenciones', combined.saldoRetenciones]);
    summaryRows.push(['IGV a Pagar Estimado', combined.tributoIgvPagar]);
    summaryRows.push(['Saldo a Favor Siguiente', combined.saldoAFavorSiguiente]);
    summaryRows.push(['Casilla 301 (Ingresos Netos)', combined.casilla301]);
    summaryRows.push(['Casilla 312 (Pago a Cuenta Renta)', combined.casilla312]);
    summaryRows.push(['Total Estimado a Pagar', combined.totalEstimadoPagar]);
    summaryRows.push([]);
  }

  for (const [label, res] of [['Compras', compras], ['Ventas', ventas]] as const) {
    if (!res) continue;
    summaryRows.push([`${label} — Conciliación de Filas`, 'Cantidad']);
    summaryRows.push(['Filas leídas', res.reconciliation.filasLeidas]);
    summaryRows.push(['Filas procesadas', res.reconciliation.filasProcesadas]);
    summaryRows.push(['Filas rechazadas', res.reconciliation.filasRechazadas]);
    summaryRows.push(['Filas duplicadas', res.reconciliation.filasDuplicadas]);
    summaryRows.push([]);
  }

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 36 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, sanitizeSheetName('Resumen'));

  // 2. Hojas Compras / Ventas
  for (const [label, res] of [['Compras', compras], ['Ventas', ventas]] as const) {
    if (!res) continue;
    const rows: Array<Array<string | number>> = [
      ['Fila', 'Fecha', 'Tipo CP', 'Serie', 'Número', 'Doc. Tercero', 'Razón Social', 'Moneda', 'T.C.', 'Base', 'IGV', 'No Gravado', 'Otros', 'Total', 'Tasa', 'Duplicado'],
    ];
    for (const r of res.records) {
      rows.push([
        r.sourceRow,
        sanitizeExcelCell(r.fechaEmision),
        sanitizeExcelCell(r.tipoCpLabel),
        sanitizeExcelCell(r.serie),
        sanitizeExcelCell(r.numero),
        sanitizeExcelCell(r.nroDocTercero),
        sanitizeExcelCell(r.terceroNombre),
        sanitizeExcelCell(r.moneda),
        r.tipoCambio,
        r.base,
        r.igv,
        r.noGravado,
        r.otros,
        r.total,
        sanitizeExcelCell(r.rateBucket),
        r.isDuplicate ? 'SÍ' : 'NO',
      ]);
    }
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 7 }, { wch: 12 }, { wch: 22 }, { wch: 8 }, { wch: 12 },
      { wch: 14 }, { wch: 34 }, { wch: 8 }, { wch: 8 }, { wch: 13 },
      { wch: 13 }, { wch: 13 }, { wch: 11 }, { wch: 13 }, { wch: 10 }, { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(label));
  }

  // 3. Hoja Alertas
  const alertRows: Array<Array<string | number>> = [
    ['Módulo', 'Fila', 'Tipo', 'Detalle', 'Base', 'Impuesto', 'Fila Original'],
  ];
  for (const [label, res] of [['Compras', compras], ['Ventas', ventas]] as const) {
    if (!res) continue;
    for (const it of res.issues) {
      alertRows.push([
        label,
        it.sourceRow,
        sanitizeExcelCell(it.tipo),
        sanitizeExcelCell(it.detalle),
        it.base ?? '',
        it.impuesto ?? '',
        sanitizeExcelCell((it.rawLine ?? '').slice(0, 500)),
      ]);
    }
  }
  const wsAlerts = XLSX.utils.aoa_to_sheet(alertRows);
  wsAlerts['!cols'] = [
    { wch: 10 }, { wch: 7 }, { wch: 14 }, { wch: 48 }, { wch: 12 }, { wch: 12 }, { wch: 60 },
  ];
  XLSX.utils.book_append_sheet(wb, wsAlerts, sanitizeSheetName('Alertas'));

  const periodSuffix = combined?.periodo || compras?.periodo || ventas?.periodo || 'sire';
  XLSX.writeFile(wb, `BILUZ_SIRE_${periodSuffix}.xlsx`);
}
