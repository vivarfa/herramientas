// Lectura dinámica de PDF (pdfjs-dist con worker local en /pdf.worker.min.mjs)
// y parser XML UBL para CPE SUNAT. Nunca convierte valores vacíos en cero.

export interface Pdt621Extracted {
  ruc: string | null;
  periodo: string | null;
  saldoFavorAnterior: number | null;
  saldoPercepciones: number | null;
  saldoRetenciones: number | null;
  casilla301: number | null;
  casilla312: number | null;
  rawTextPreview: string;
  uncertain: boolean;
  warnings: string[];
}

export interface CpeExtracted {
  numRuc: string | null;
  codComp: string | null;
  numeroSerie: string | null;
  numero: string | null;
  fechaEmision: string | null; // DD/MM/YYYY
  monto: string | null;
  source: 'xml' | 'pdf';
  uncertain: boolean;
  warnings: string[];
  rawPreview?: string;
}

async function extractTextFromPdfFile(file: File): Promise<{ text: string; pages: number }> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const doc = await loadingTask.promise;

  const chunks: string[] = [];
  const maxPages = Math.min(doc.numPages, 6);
  for (let p = 1; p <= maxPages; p += 1) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const lines: string[] = [];
    for (const item of content.items) {
      if ('str' in item && typeof item.str === 'string') {
        lines.push(item.str);
      }
    }
    chunks.push(lines.join(' '));
  }
  await doc.destroy();
  return { text: chunks.join('\n'), pages: doc.numPages };
}

function parseNullableAmount(token?: string | null): number | null {
  if (!token) return null;
  const clean = token.replace(/\s+/g, '').replace(/,/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(clean)) return null;
  const n = Number.parseFloat(clean);
  return Number.isFinite(n) ? n : null;
}

function findCasilla(text: string, code: string): number | null {
  const re = new RegExp(`\\b${code}\\b[^\\d-]{0,20}(-?\\d{1,3}(?:,\\d{3})*(?:\\.\\d{1,2})|-?\\d+)`, 'i');
  const m = text.match(re);
  return m ? parseNullableAmount(m[1]) : null;
}

export async function parsePdt621Pdf(file: File): Promise<Pdt621Extracted> {
  const warnings: string[] = [];
  const { text } = await extractTextFromPdfFile(file);
  const compact = text.replace(/\s+/g, ' ').trim();

  if (compact.length < 40) {
    return {
      ruc: null,
      periodo: null,
      saldoFavorAnterior: null,
      saldoPercepciones: null,
      saldoRetenciones: null,
      casilla301: null,
      casilla312: null,
      rawTextPreview: compact.slice(0, 400),
      uncertain: true,
      warnings: [
        'El PDF parece escaneado o no contiene texto seleccionable. Ingresa cada casilla manualmente.',
      ],
    };
  }

  const rucMatch = compact.match(/\b(10|15|17|20)\d{9}\b/);
  const perMatch = compact.match(/\b(20\d{2})(0[1-9]|1[0-2])\b/) || compact.match(/\b(0[1-9]|1[0-2])\/(20\d{2})\b/);
  let periodo: string | null = null;
  if (perMatch) {
    periodo = perMatch[1].length === 4 ? `${perMatch[1]}${perMatch[2]}` : `${perMatch[2]}${perMatch[1]}`;
  }

  const saldoFavorAnterior = findCasilla(compact, '145') ?? findCasilla(compact, '140');
  const saldoPercepciones = findCasilla(compact, '168') ?? findCasilla(compact, '171');
  const saldoRetenciones = findCasilla(compact, '176') ?? findCasilla(compact, '179');
  const casilla301 = findCasilla(compact, '301');
  const casilla312 = findCasilla(compact, '312');

  const extractedCount = [saldoFavorAnterior, saldoPercepciones, saldoRetenciones, casilla301, casilla312].filter(
    v => v !== null
  ).length;
  const uncertain = extractedCount === 0 || !rucMatch;

  if (uncertain) {
    warnings.push('No se identificaron con certeza todas las casillas. Confirma manualmente cada campo antes de aplicar.');
  } else {
    warnings.push('Revisa y confirma cada saldo extraído; los campos vacíos permanecen sin asignar (no se convierten en 0).');
  }

  return {
    ruc: rucMatch ? rucMatch[0] : null,
    periodo,
    saldoFavorAnterior,
    saldoPercepciones,
    saldoRetenciones,
    casilla301,
    casilla312,
    rawTextPreview: compact.slice(0, 600),
    uncertain,
    warnings,
  };
}

/**
 * Parser XML UBL 2.0 / 2.1 (Factura, Boleta, Nota de Crédito, Nota de Débito).
 */
export function parseSunatCpeXml(xmlText: string): CpeExtracted {
  const warnings: string[] = [];
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    return {
      numRuc: null,
      codComp: null,
      numeroSerie: null,
      numero: null,
      fechaEmision: null,
      monto: null,
      source: 'xml',
      uncertain: true,
      warnings: ['El XML no tiene estructura válida o está mal formado.'],
    };
  }

  const getTagText = (localName: string, scope: Document | Element = doc): string | null => {
    const els = scope.getElementsByTagNameNS('*', localName);
    if (els.length > 0 && els[0].textContent) {
      return els[0].textContent.trim();
    }
    return null;
  };

  const rootName = doc.documentElement.localName;
  let codComp = getTagText('InvoiceTypeCode');
  if (!codComp) {
    if (rootName === 'CreditNote') codComp = '07';
    else if (rootName === 'DebitNote') codComp = '08';
    else if (rootName === 'Invoice') codComp = '01';
  }

  // Serie y número (cbc:ID hijo directo del root)
  let rawId: string | null = null;
  for (let i = 0; i < doc.documentElement.children.length; i += 1) {
    const child = doc.documentElement.children[i];
    if (child.localName === 'ID' && child.textContent?.trim()) {
      rawId = child.textContent.trim();
      break;
    }
  }
  let numeroSerie: string | null = null;
  let numero: string | null = null;
  if (rawId && rawId.includes('-')) {
    const [s, n] = rawId.split('-');
    numeroSerie = s.trim().toUpperCase();
    numero = n.trim().replace(/^0+(?=\d)/, '');
  }

  // RUC Emisor dentro de AccountingSupplierParty
  let numRuc: string | null = null;
  const suppliers = doc.getElementsByTagNameNS('*', 'AccountingSupplierParty');
  if (suppliers.length > 0) {
    numRuc = getTagText('ID', suppliers[0]);
    if (numRuc && !/^\d{11}$/.test(numRuc)) {
      const m = suppliers[0].textContent?.match(/\b(10|15|17|20)\d{9}\b/);
      numRuc = m ? m[0] : null;
    }
  }

  const rawDate = getTagText('IssueDate');
  let fechaEmision: string | null = null;
  if (rawDate && /^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
    const [y, m, d] = rawDate.slice(0, 10).split('-');
    fechaEmision = `${d}/${m}/${y}`;
  }

  const montoRaw =
    getTagText('PayableAmount') ??
    getTagText('TaxInclusiveAmount') ??
    getTagText('LegalMonetaryTotal');
  const montoNum = montoRaw ? Number.parseFloat(montoRaw.replace(/[^\d.-]/g, '')) : NaN;
  const monto = Number.isFinite(montoNum) ? montoNum.toFixed(2) : null;

  const missing: string[] = [];
  if (!numRuc) missing.push('RUC emisor');
  if (!codComp) missing.push('tipo de comprobante');
  if (!numeroSerie || !numero) missing.push('serie/número');
  if (!fechaEmision) missing.push('fecha de emisión');
  if (!monto) missing.push('importe total');

  if (missing.length > 0) {
    warnings.push(`Faltan campos en el XML: ${missing.join(', ')}. Complétalos manualmente antes de validar.`);
  }

  return {
    numRuc,
    codComp: codComp ? codComp.padStart(2, '0') : null,
    numeroSerie,
    numero,
    fechaEmision,
    monto,
    source: 'xml',
    uncertain: missing.length > 0,
    warnings,
  };
}

/**
 * Extrae datos referenciales de un PDF de comprobante usando pdfjs-dist local.
 * Marca uncertain=true si faltan campos o hay poco texto (escaneado).
 */
export async function parseSunatCpePdf(file: File): Promise<CpeExtracted> {
  const warnings: string[] = [];
  const { text } = await extractTextFromPdfFile(file);
  const compact = text.replace(/\s+/g, ' ').trim();

  if (compact.length < 30) {
    return {
      numRuc: null,
      codComp: null,
      numeroSerie: null,
      numero: null,
      fechaEmision: null,
      monto: null,
      source: 'pdf',
      uncertain: true,
      warnings: ['PDF escaneado o sin texto legible. Captura los campos manualmente.'],
      rawPreview: '',
    };
  }

  const rucMatch = compact.match(/R\.?\s*U\.?\s*C\.?\s*(?:N[º°o.]?)?\s*[:#-]?\s*((?:10|15|17|20)\d{9})/i)
    ?? compact.match(/\b((?:10|15|17|20)\d{9})\b/);
  const numRuc = rucMatch ? rucMatch[1] : null;

  let codComp: string | null = null;
  if (/NOTA\s+DE\s+CR[EÉ]DITO/i.test(compact)) codComp = '07';
  else if (/NOTA\s+DE\s+D[EÉ]BITO/i.test(compact)) codComp = '08';
  else if (/BOLETA\s+DE\s+VENTA/i.test(compact)) codComp = '03';
  else if (/FACTURA\s+ELECTR[OÓ]NICA|FACTURA/i.test(compact)) codComp = '01';

  const serieNumMatch = compact.match(/\b([FBE][A-Z0-9]{3})\s*[-–]\s*0*(\d{1,8})\b/i);
  const numeroSerie = serieNumMatch ? serieNumMatch[1].toUpperCase() : null;
  const numero = serieNumMatch ? serieNumMatch[2] : null;

  const dateMatch = compact.match(/\b(\d{2})\/(\d{2})\/(20\d{2})\b/)
    ?? compact.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  let fechaEmision: string | null = null;
  if (dateMatch) {
    fechaEmision = dateMatch[1].length === 4
      ? `${dateMatch[3]}/${dateMatch[2]}/${dateMatch[1]}`
      : `${dateMatch[1]}/${dateMatch[2]}/${dateMatch[3]}`;
  }

  const totalMatch = compact.match(/(?:IMPORTE\s+TOTAL|TOTAL\s+A\s+PAGAR|TOTAL)\s*[:.]?\s*(?:S\/|US\$|USD|PEN)?\s*(\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2})/i);
  const monto = totalMatch ? totalMatch[1].replace(/,/g, '') : null;

  const uncertain = !numRuc || !codComp || !numeroSerie || !numero || !fechaEmision || !monto;
  if (uncertain) {
    warnings.push('Extracción parcial desde PDF. Revisa y corrige cada campo en la vista previa antes de enviar.');
  } else {
    warnings.push('Verifica visualmente los datos extraídos del PDF antes de consumir tu cuota CPE.');
  }

  return {
    numRuc,
    codComp,
    numeroSerie,
    numero,
    fechaEmision,
    monto,
    source: 'pdf',
    uncertain,
    warnings,
    rawPreview: compact.slice(0, 500),
  };
}
