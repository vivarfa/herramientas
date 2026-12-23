import { NextResponse } from 'next/server';

const SSCO_URL = 'https://www.sunat.gob.pe/padronesnotificaciones/ssco/sujesincapacidadOperativa.xlsx';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 horas

export interface SscoMatch {
  ruc: string;
  razonSocial: string;
  resolucion: string;
  fechaEmision: string;
  fechaFirme: string;
  fechaPublicacion: string;
}

interface SscoCache {
  map: Map<string, SscoMatch>;
  totalRegistros: number;
  lastModified: string;
  fechaPublicacionMax: string;
  checkedAt: string;
  expiresAt: number;
}

let sscoCache: SscoCache | null = null;

function excelSerialToIso(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'number' && Number.isFinite(value) && value > 25000 && value < 70000) {
    const utcMs = Math.round((value - 25569) * 86400 * 1000);
    return new Date(utcMs).toISOString().slice(0, 10);
  }
  const str = String(value).trim();
  const dmy = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  return str;
}

function normHeader(v: unknown): string {
  return String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

async function loadSscoPadron(forceRefresh = false): Promise<{ ok: true; data: SscoCache } | { ok: false; error: string }> {
  if (!forceRefresh && sscoCache && Date.now() < sscoCache.expiresAt) {
    return { ok: true, data: sscoCache };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(SSCO_URL, {
      cache: 'no-store',
      headers: {
        'User-Agent': 'BILUZ-WebTools/2.0 (+https://tools.ebiluz.com)',
      },
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!res.ok) {
      return { ok: false, error: `No se pudo descargar el padrón oficial SSCO (HTTP ${res.status}).` };
    }

    const lastModified = res.headers.get('last-modified') ?? '';
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 1024) {
      return { ok: false, error: 'El archivo Excel del padrón SSCO llegó vacío o incompleto.' };
    }

    const XLSX = await import('xlsx');
    const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
    const sheetName = wb.SheetNames[0];
    if (!sheetName) {
      return { ok: false, error: 'El Excel del padrón SSCO no contiene hojas legibles.' };
    }

    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], { header: 1, defval: '' });
    if (rows.length < 2) {
      return { ok: false, error: 'El padrón SSCO no contiene registros válidos.' };
    }

    // Validar encabezados esperados antes de aceptar el padrón
    const header = (rows[0] ?? []).map(normHeader);
    const idxRuc = header.findIndex(h => h === 'RUC' || h.includes('RUC'));
    const idxRazon = header.findIndex(h => h.includes('RAZON SOCIAL'));
    const idxRes = header.findIndex(h => h.includes('RESOLUCION'));
    const idxEmision = header.findIndex(h => h.includes('EMISION'));
    const idxFirme = header.findIndex(h => h.includes('FIRME'));
    const idxPub = header.findIndex(h => h.includes('PUBLICACION'));

    if (idxRuc === -1 || idxRazon === -1 || idxRes === -1) {
      return {
        ok: false,
        error: 'Los encabezados del Excel SSCO cambiaron en SUNAT; no se acepta automáticamente para evitar falsos negativos.',
      };
    }

    const map = new Map<string, SscoMatch>();
    let maxPub = '';

    for (let i = 1; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row) continue;
      const ruc = String(row[idxRuc] ?? '').replace(/\D/g, '');
      if (ruc.length !== 11) continue;
      const fechaPub = idxPub >= 0 ? excelSerialToIso(row[idxPub]) : '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(fechaPub) && fechaPub > maxPub) {
        maxPub = fechaPub;
      }
      map.set(ruc, {
        ruc,
        razonSocial: String(row[idxRazon] ?? '').trim(),
        resolucion: String(row[idxRes] ?? '').trim(),
        fechaEmision: idxEmision >= 0 ? excelSerialToIso(row[idxEmision]) : '',
        fechaFirme: idxFirme >= 0 ? excelSerialToIso(row[idxFirme]) : '',
        fechaPublicacion: fechaPub,
      });
    }

    if (map.size === 0) {
      return { ok: false, error: 'El padrón SSCO no arrojó RUCs válidos tras la lectura.' };
    }

    const entry: SscoCache = {
      map,
      totalRegistros: map.size,
      lastModified,
      fechaPublicacionMax: maxPub,
      checkedAt: new Date().toISOString(),
      expiresAt: Date.now() + CACHE_TTL_MS,
    };
    sscoCache = entry;
    return { ok: true, data: entry };
  } catch {
    if (sscoCache) {
      return { ok: true, data: sscoCache };
    }
    return { ok: false, error: 'Error de red al obtener el padrón oficial SSCO de SUNAT.' };
  }
}

// GET devuelve únicamente metadatos (evita exponer el padrón completo innecesariamente).
export async function GET(request: Request) {
  const forceRefresh = new URL(request.url).searchParams.get('refresh') === '1';
  const result = await loadSscoPadron(forceRefresh);
  if (!result.ok) {
    return NextResponse.json(
      {
        verified: false,
        error: result.error,
        fuente: 'SUNAT — Padrón SSCO oficial',
      },
      { status: 503 }
    );
  }

  return NextResponse.json({
    verified: true,
    totalRegistros: result.data.totalRegistros,
    lastModified: result.data.lastModified,
    fechaPublicacionMax: result.data.fechaPublicacionMax,
    checkedAt: result.data.checkedAt,
    fuente: 'SUNAT — sujesincapacidadOperativa.xlsx',
  });
}

// POST recibe RUCs puntuales y devuelve únicamente las coincidencias encontradas.
export async function POST(request: Request) {
  let body: { rucs?: unknown; refresh?: boolean } = {};
  try {
    body = (await request.json()) as { rucs?: unknown; refresh?: boolean };
  } catch {
    return NextResponse.json({ verified: false, error: 'Cuerpo JSON inválido.' }, { status: 400 });
  }

  const rawList = Array.isArray(body.rucs) ? body.rucs : [];
  const rucs = Array.from(
    new Set(
      rawList
        .map(v => String(v ?? '').replace(/\D/g, ''))
        .filter(r => r.length === 11)
        .slice(0, 500)
    )
  );

  const result = await loadSscoPadron(Boolean(body.refresh));
  if (!result.ok) {
    return NextResponse.json(
      {
        verified: false,
        error: result.error,
        matches: [],
        fuente: 'SUNAT — Padrón SSCO oficial',
      },
      { status: 503 }
    );
  }

  const matches: SscoMatch[] = [];
  for (const ruc of rucs) {
    const found = result.data.map.get(ruc);
    if (found) matches.push(found);
  }

  return NextResponse.json({
    verified: true,
    consultados: rucs.length,
    totalRegistros: result.data.totalRegistros,
    lastModified: result.data.lastModified,
    fechaPublicacionMax: result.data.fechaPublicacionMax,
    checkedAt: result.data.checkedAt,
    fuente: 'SUNAT — sujesincapacidadOperativa.xlsx',
    matches,
  });
}
