// Cliente directo navegador -> Cloudflare Worker de BILUZ (la cuota se contabiliza por IP del usuario o API Key PRO).
// Contrato alineado exactamente con api-sunat-pro.avivarfa.workers.dev (referencia: EXTENSION/js/biluzApiClient.js).
// Nunca incluir claves privadas ni marcar documentos sin respuesta como válidos.

import { resolveUbicacionFromUbigeo } from './peruTaxData';

export const BILUZ_API_BASE_URL = 'https://api-sunat-pro.avivarfa.workers.dev';
export const BILUZ_PUBLIC_WEB_KEY = 'biluz_free_ext_2026';

export const PRO_KEY_STORAGE = 'biluz_pro_api_key_v1';
export const RUC_CACHE_STORAGE = 'biluz_ruc_cache_optin_v1';
const UNLIMITED_THRESHOLD = 500000;

export interface QuotaBag {
  mes: string;
  rucUsadas: number | null;
  rucRestantes: number | null;
  rucLimite: number | null;
  cpeUsadas: number | null;
  cpeRestantes: number | null;
  cpeLimite: number | null;
  checkedAt: string;
  raw?: unknown;
  isPro?: boolean;
  plan?: string;
  cliente?: string;
  isUnlimited?: boolean;
}

export interface ApiSscoDetails {
  ruc?: string;
  razonSocial?: string;
  domicilio?: string;
  resolucion?: string;
  fechaEmision?: string;
  fechaFirme?: string;
  fechaPublicacion?: string;
  representanteDoc?: string;
  representanteNombre?: string;
}

export interface ApiSscoFlag {
  esSSCO: boolean;
  detalles?: ApiSscoDetails | null;
}

export interface RucRecord {
  ruc: string;
  encontrado: boolean;
  razonSocial?: string;
  nombreComercial?: string;
  estado?: string;
  condicion?: string;
  direccion?: string;
  ubigeo?: string;
  departamento?: string;
  provincia?: string;
  distrito?: string;
  ubicacionLabel?: string;
  tipo?: string;
  actividadEconomica?: string;
  apiSsco?: ApiSscoFlag;
  status: 'ok' | 'no_encontrado' | 'error' | 'sin_respuesta' | 'cuota_agotada';
  error?: string;
}

export interface CpeQueryItem {
  key: string;
  numRuc: string;
  codComp: string;
  numeroSerie: string;
  numero: string;
  fechaEmision: string; // DD/MM/YYYY
  monto: string;
}

export interface CpeEmisorInfo {
  ruc?: string;
  razonSocial?: string;
  estado?: string;
  condicion?: string;
  direccion?: string;
  ubigeo?: string;
  departamento?: string;
  provincia?: string;
  distrito?: string;
  ubicacionLabel?: string;
}

export interface CpeValidationResult {
  key: string;
  item: CpeQueryItem;
  status: 'valido' | 'rechazado' | 'no_existe' | 'anulado' | 'pendiente' | 'error' | 'cuota_agotada';
  estadoCpLabel: string;
  estadoTextoRaw?: string;
  estadoRucCp?: string;
  condDomiRucCp?: string;
  emisor?: CpeEmisorInfo;
  apiSsco?: ApiSscoFlag;
  observaciones: string[];
  rawEstadoCp?: string;
  checkedAt: string;
  cuotaIp?: QuotaBag | null;
}

export function getSavedProKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(PRO_KEY_STORAGE) ?? '').trim();
  } catch {
    return '';
  }
}

export function setSavedProKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = key.trim();
    if (!clean) {
      window.localStorage.removeItem(PRO_KEY_STORAGE);
    } else {
      window.localStorage.setItem(PRO_KEY_STORAGE, clean);
    }
  } catch {
    // Silencioso si el almacenamiento está bloqueado
  }
}

export function maskApiKey(key: string): string {
  const clean = key.trim();
  if (!clean) return '';
  if (clean.length <= 12) return `${clean.slice(0, 3)}••••${clean.slice(-2)}`;
  return `${clean.slice(0, 9)}••••${clean.slice(-4)}`;
}

export function getEffectiveApiKey(overrideKey?: string): { key: string; isPro: boolean } {
  const pro = (overrideKey === '' ? '' : (overrideKey ?? getSavedProKey())).trim();
  if (pro && pro !== BILUZ_PUBLIC_WEB_KEY) return { key: pro, isPro: true };
  return { key: BILUZ_PUBLIC_WEB_KEY, isPro: false };
}

function buildHeaders(apiKey: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
  };
}

function cleanStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function normalizeSscoPayload(raw: unknown): ApiSscoFlag | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const esSSCO = Boolean(obj.esSSCO);
  const rawDet = obj.detalles;
  const det = rawDet && typeof rawDet === 'object' ? (rawDet as Record<string, unknown>) : null;
  return {
    esSSCO,
    detalles: det
      ? {
          ruc: cleanStr(det.ruc) || undefined,
          razonSocial: cleanStr(det.razonSocial ?? det.razon_social) || undefined,
          domicilio: cleanStr(det.domicilio ?? det.direccion) || undefined,
          resolucion: cleanStr(det.resolucion) || undefined,
          fechaEmision: cleanStr(det.fechaEmision) || undefined,
          fechaFirme: cleanStr(det.fechaFirme) || undefined,
          fechaPublicacion: cleanStr(det.fechaPublicacion) || undefined,
          representanteDoc: cleanStr(det.representanteDoc) || undefined,
          representanteNombre: cleanStr(det.representanteNombre) || undefined,
        }
      : null,
  };
}

export function normalizeCuotaIpPayload(raw: unknown, nowIso = new Date().toISOString()): QuotaBag | null {
  if (!raw || typeof raw !== 'object') return null;
  const root = raw as Record<string, unknown>;
  const bag = (root.cuotaIp && typeof root.cuotaIp === 'object'
    ? root.cuotaIp
    : root) as Record<string, unknown>;

  if (
    typeof bag.rucRestantes !== 'number' &&
    typeof bag.cpeRestantes !== 'number' &&
    typeof bag.rucUsadas !== 'number' &&
    typeof bag.cpeUsadas !== 'number'
  ) {
    return null;
  }

  return {
    mes: cleanStr(bag.mes ?? root.mes ?? root.periodo) || nowIso.slice(0, 7),
    rucUsadas: typeof bag.rucUsadas === 'number' ? bag.rucUsadas : null,
    rucRestantes: typeof bag.rucRestantes === 'number' ? bag.rucRestantes : null,
    rucLimite: typeof bag.rucLimite === 'number' ? bag.rucLimite : 100,
    cpeUsadas: typeof bag.cpeUsadas === 'number' ? bag.cpeUsadas : null,
    cpeRestantes: typeof bag.cpeRestantes === 'number' ? bag.cpeRestantes : null,
    cpeLimite: typeof bag.cpeLimite === 'number' ? bag.cpeLimite : 100,
    checkedAt: nowIso,
    isPro: false,
    raw,
  };
}

export function normalizeProQuotaPayload(
  status: number,
  raw: unknown,
  nowIso = new Date().toISOString()
): QuotaBag {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const is429 = status === 429;
  const limRaw = data.limiteMensual ?? data.limite;
  const limNum = limRaw === null || limRaw === undefined ? null : Number(limRaw);
  const planStr = cleanStr(data.plan).toLowerCase();
  const isUnlimited =
    !is429 &&
    Boolean(
      data.ilimitado === true ||
        (typeof limNum === 'number' && Number.isFinite(limNum) && limNum >= UNLIMITED_THRESHOLD) ||
        planStr === 'unlimited'
    );
  const usadasRaw = data.usadasMes ?? data.usadas ?? data.consumo ?? 0;
  const usadas = Number.isFinite(Number(usadasRaw)) ? Number(usadasRaw) : null;
  const restRaw = data.restantes;
  const restantes = is429
    ? 0
    : isUnlimited
    ? null
    : typeof restRaw === 'number'
    ? Math.max(0, restRaw)
    : limNum !== null && Number.isFinite(limNum) && usadas !== null
    ? Math.max(0, limNum - usadas)
    : null;

  return {
    mes: cleanStr(data.mesActual ?? data.mes ?? data.periodo) || 'Mes actual',
    rucUsadas: usadas,
    rucRestantes: restantes,
    rucLimite: limNum !== null && Number.isFinite(limNum) ? limNum : null,
    cpeUsadas: typeof data.cpeUsadas === 'number' ? data.cpeUsadas : usadas,
    cpeRestantes: typeof data.cpeRestantes === 'number' ? data.cpeRestantes : restantes,
    cpeLimite: typeof data.cpeLimite === 'number' ? data.cpeLimite : (limNum !== null && Number.isFinite(limNum) ? limNum : null),
    checkedAt: nowIso,
    isPro: true,
    plan: cleanStr(data.plan) || (isUnlimited ? 'unlimited' : 'PRO'),
    cliente: cleanStr(data.cliente) || 'Cliente PRO',
    isUnlimited,
    raw: data,
  };
}

/**
 * Normaliza la respuesta de /api/ruc/:ruc o cada elemento de /api/ruc/lote.
 * El Worker devuelve los datos del contribuyente anidados dentro de `item.data`
 * y la alerta SSCO dentro de `item.ssco`. También soporta formato plano como respaldo.
 */
export function normalizeRucResponseItem(raw: unknown, fallbackRuc = ''): RucRecord {
  if (!raw || typeof raw !== 'object') {
    return {
      ruc: fallbackRuc,
      encontrado: false,
      status: 'sin_respuesta',
      error: 'Respuesta inválida del servidor para este RUC.',
    };
  }

  const item = raw as Record<string, unknown>;
  const nestedData =
    item.data && typeof item.data === 'object' ? (item.data as Record<string, unknown>) : null;
  const ssco = normalizeSscoPayload(item.ssco);
  const src = nestedData ?? item;

  const ruc = cleanStr(src.ruc ?? item.ruc ?? ssco?.detalles?.ruc ?? src.numeroDocumento ?? fallbackRuc).replace(/\D/g, '');
  const razonSocial = cleanStr(
    src.razonSocial ?? src.razon_social ?? src.nombre ?? ssco?.detalles?.razonSocial
  ) || undefined;
  const nombreComercial = cleanStr(src.nombreComercial ?? src.nombre_comercial) || undefined;
  const estadoRaw = cleanStr(src.estado ?? src.estadoContribuyente);
  const condicionRaw = cleanStr(src.condicion ?? src.condicionDomicilio);
  const direccion = cleanStr(src.direccion ?? src.domicilioFiscal ?? src.domicilio ?? ssco?.detalles?.domicilio) || undefined;
  const ubigeoRaw = cleanStr(src.ubigeo);
  const ubi = resolveUbicacionFromUbigeo(ubigeoRaw, {
    departamento: cleanStr(src.departamento),
    provincia: cleanStr(src.provincia),
    distrito: cleanStr(src.distrito),
  });
  const tipo = cleanStr(src.tipoContribuyente ?? src.tipo) || undefined;
  const actividadEconomica = cleanStr(src.actividadEconomica) || undefined;

  const hasApiError = Boolean(item.error) || item.success === false;
  const hasCoreData = Boolean(razonSocial || estadoRaw || condicionRaw || direccion);
  const explicitlyNotFound = item.encontrado === false || item.found === false;

  if (explicitlyNotFound && !hasCoreData) {
    return {
      ruc,
      encontrado: false,
      apiSsco: ssco,
      status: 'no_encontrado',
      error: cleanStr(item.error ?? item.message) || 'RUC no encontrado en el padrón SUNAT.',
    };
  }
  if (hasApiError && !hasCoreData) {
    return {
      ruc,
      encontrado: false,
      apiSsco: ssco,
      status: 'error',
      error: cleanStr(item.error ?? item.message) || 'Sin datos disponibles del servicio RUC.',
    };
  }

  return {
    ruc,
    encontrado: hasCoreData || item.encontrado === true,
    razonSocial,
    nombreComercial,
    estado: estadoRaw ? estadoRaw.toUpperCase() : undefined,
    condicion: condicionRaw ? condicionRaw.toUpperCase() : undefined,
    direccion,
    ubigeo: ubi.ubigeo || undefined,
    departamento: ubi.departamento || undefined,
    provincia: ubi.provincia || undefined,
    distrito: ubi.distrito || undefined,
    ubicacionLabel: ubi.label || undefined,
    tipo,
    actividadEconomica,
    apiSsco: ssco,
    status: hasCoreData ? 'ok' : 'sin_respuesta',
    error: !hasCoreData ? (cleanStr(item.error ?? item.message) || 'El servicio no devolvió ficha para este RUC.') : undefined,
  };
}

/**
 * Normaliza la respuesta real de POST /api/validar-cpe (y elementos de /api/validar-cpe/lote).
 * El Worker devuelve:
 * { success, solicitud, comprobante: { estadoCp, estadoTexto, estadoRuc, condDomiRuc, observaciones, raw }, emisor: {...}, ssco: {...}, cuotaIp }
 */
export function normalizeCpeResponse(
  raw: unknown,
  item: CpeQueryItem,
  nowIso = new Date().toISOString()
): CpeValidationResult {
  if (!raw || typeof raw !== 'object') {
    return {
      key: item.key,
      item,
      status: 'pendiente',
      estadoCpLabel: 'Sin respuesta válida',
      observaciones: ['El servidor devolvió una respuesta vacía o no JSON.'],
      checkedAt: nowIso,
    };
  }

  const data = raw as Record<string, unknown>;
  const comp = (data.comprobante && typeof data.comprobante === 'object'
    ? data.comprobante
    : data.data && typeof data.data === 'object'
    ? data.data
    : data) as Record<string, unknown>;
  const compRaw = comp.raw && typeof comp.raw === 'object' ? (comp.raw as Record<string, unknown>) : null;
  const cuotaIp = normalizeCuotaIpPayload(data, nowIso);
  const apiSsco = normalizeSscoPayload(data.ssco);

  // Datos del emisor
  let emisor: CpeEmisorInfo | undefined;
  if (data.emisor && typeof data.emisor === 'object') {
    const em = data.emisor as Record<string, unknown>;
    const ubi = resolveUbicacionFromUbigeo(cleanStr(em.ubigeo), {
      departamento: cleanStr(em.departamento),
      provincia: cleanStr(em.provincia),
      distrito: cleanStr(em.distrito),
    });
    const emEstado = cleanStr(em.estado ?? comp.estadoRuc).toUpperCase() || undefined;
    const emCond = cleanStr(em.condicion ?? comp.condDomiRuc).toUpperCase() || undefined;
    emisor = {
      ruc: cleanStr(em.ruc ?? item.numRuc) || undefined,
      razonSocial: cleanStr(em.razonSocial ?? apiSsco?.detalles?.razonSocial) || undefined,
      estado: emEstado,
      condicion: emCond,
      direccion: cleanStr(em.direccion ?? (apiSsco?.esSSCO ? apiSsco.detalles?.domicilio : '')) || undefined,
      ubigeo: ubi.ubigeo || undefined,
      departamento: ubi.departamento || undefined,
      provincia: ubi.provincia || undefined,
      distrito: ubi.distrito || undefined,
      ubicacionLabel: ubi.label || undefined,
    };
  }

  const cpRawVal = comp.estadoCp;
  const cpRaw = cpRawVal !== undefined && cpRawVal !== null ? String(cpRawVal).trim() : '';
  const estadoTextoRaw = cleanStr(comp.estadoTexto ?? data.estadoTexto) || undefined;
  const obsList = Array.isArray(comp.observaciones)
    ? comp.observaciones.map(String).filter(Boolean)
    : Array.isArray(data.observaciones)
    ? data.observaciones.map(String).filter(Boolean)
    : [];

  const sunatMsg = cleanStr(compRaw?.message ?? data.message ?? data.error);
  const observaciones = [...obsList];
  if (sunatMsg && !observaciones.includes(sunatMsg) && cpRaw !== '1') {
    observaciones.push(sunatMsg);
  }

  const estadoRucCp = cleanStr(comp.estadoRuc) || undefined;
  const condDomiRucCp = cleanStr(comp.condDomiRuc) || undefined;

  if (cpRaw === '1') {
    return {
      key: item.key,
      item,
      status: 'valido',
      estadoCpLabel: estadoTextoRaw || 'ACEPTADO / VÁLIDO',
      estadoTextoRaw,
      estadoRucCp,
      condDomiRucCp,
      emisor,
      apiSsco,
      observaciones,
      rawEstadoCp: cpRaw,
      checkedAt: nowIso,
      cuotaIp,
    };
  }
  if (cpRaw === '2') {
    return {
      key: item.key,
      item,
      status: 'anulado',
      estadoCpLabel: estadoTextoRaw || 'ANULADO',
      estadoTextoRaw,
      estadoRucCp,
      condDomiRucCp,
      emisor,
      apiSsco,
      observaciones,
      rawEstadoCp: cpRaw,
      checkedAt: nowIso,
      cuotaIp,
    };
  }
  if (cpRaw === '0') {
    return {
      key: item.key,
      item,
      status: 'no_existe',
      estadoCpLabel: estadoTextoRaw || 'NO EXISTE',
      estadoTextoRaw,
      estadoRucCp,
      condDomiRucCp,
      emisor,
      apiSsco,
      observaciones,
      rawEstadoCp: cpRaw,
      checkedAt: nowIso,
      cuotaIp,
    };
  }
  if (cpRaw === '3' || cpRaw === '4') {
    return {
      key: item.key,
      item,
      status: 'rechazado',
      estadoCpLabel: estadoTextoRaw || (cpRaw === '3' ? 'AUTORIZADO CON IMPRENTA / VERIFICAR' : 'NO AUTORIZADO'),
      estadoTextoRaw,
      estadoRucCp,
      condDomiRucCp,
      emisor,
      apiSsco,
      observaciones,
      rawEstadoCp: cpRaw,
      checkedAt: nowIso,
      cuotaIp,
    };
  }

  // Nunca marcar como válido un documento sin código claro de aceptación
  return {
    key: item.key,
    item,
    status: data.success === false ? 'error' : 'pendiente',
    estadoCpLabel: estadoTextoRaw || (data.success === false ? 'Error al consultar SUNAT' : 'Sin respuesta definitiva'),
    estadoTextoRaw,
    estadoRucCp,
    condDomiRucCp,
    emisor,
    apiSsco,
    observaciones: observaciones.length ? observaciones : ['SUNAT no devolvió estadoCp definitivo. Reintenta más tarde.'],
    rawEstadoCp: cpRaw || undefined,
    checkedAt: nowIso,
    cuotaIp,
  };
}

export function makeCpeKey(item: Pick<CpeQueryItem, 'numRuc' | 'codComp' | 'numeroSerie' | 'numero' | 'fechaEmision' | 'monto'>): string {
  const ruc = String(item.numRuc ?? '').replace(/\D/g, '');
  const tipo = String(item.codComp ?? '').trim().toUpperCase();
  const tipoNorm = /^\d+$/.test(tipo) ? tipo.padStart(2, '0') : tipo;
  const serie = String(item.numeroSerie ?? '').trim().toUpperCase();
  const numRaw = String(item.numero ?? '').trim();
  const num = /^0*\d+$/.test(numRaw) ? String(Number.parseInt(numRaw, 10)) : numRaw;
  const fecha = String(item.fechaEmision ?? '').trim();
  const montoStr = String(item.monto ?? '').replace(/,/g, '').trim();
  const montoNum = montoStr !== '' ? Number.parseFloat(montoStr) : NaN;
  const montoNorm = montoStr !== '' && Number.isFinite(montoNum) ? montoNum.toFixed(2) : montoStr;
  return `${ruc}|${tipoNorm}|${serie}|${num}|${fecha}|${montoNorm}`;
}

export async function fetchQuotaStatus(options?: {
  overrideKey?: string;
  signal?: AbortSignal;
}): Promise<{ ok: true; quota: QuotaBag } | { ok: false; error: string }> {
  const { key, isPro } = getEffectiveApiKey(options?.overrideKey);
  const endpoint = isPro ? `${BILUZ_API_BASE_URL}/api/mi-consumo` : `${BILUZ_API_BASE_URL}/api/cuota-ip`;

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: { 'x-api-key': key },
      signal: options?.signal,
    });
    const data = await res.json().catch(() => null);
    if (!data || (!res.ok && res.status !== 429)) {
      if (res.status === 401 || res.status === 403) {
        return { ok: false, error: 'Clave API inválida o desactivada.' };
      }
      return { ok: false, error: data?.error ?? `No se pudo obtener la cuota (HTTP ${res.status}).` };
    }

    if (data.tipo === 'extension_publica_ip' && data.cuotaIp) {
      const freeQuota = normalizeCuotaIpPayload(data);
      if (freeQuota) return { ok: true, quota: freeQuota };
    }

    if (isPro) {
      return { ok: true, quota: normalizeProQuotaPayload(res.status, data) };
    }

    const freeQuota = normalizeCuotaIpPayload(data);
    if (!freeQuota) {
      return { ok: false, error: 'El servidor no devolvió campos de cuota reconocidos.' };
    }
    return { ok: true, quota: freeQuota };
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      return { ok: false, error: 'Consulta cancelada.' };
    }
    return { ok: false, error: 'Error de red al consultar la cuota. Verifica tu conexión.' };
  }
}

export async function queryRucSingle(
  rawRuc: string,
  options?: { overrideKey?: string; signal?: AbortSignal }
): Promise<
  | { ok: true; record: RucRecord; cuotaIp: QuotaBag | null }
  | { ok: false; quotaExhausted?: boolean; cuotaIp?: QuotaBag | null; error: string }
> {
  const ruc = String(rawRuc ?? '').replace(/\D/g, '');
  if (ruc.length !== 11) {
    return { ok: false, error: 'El RUC debe tener exactamente 11 dígitos.' };
  }

  const { key } = getEffectiveApiKey(options?.overrideKey);
  try {
    const res = await fetch(`${BILUZ_API_BASE_URL}/api/ruc/${encodeURIComponent(ruc)}`, {
      method: 'GET',
      headers: { 'x-api-key': key },
      signal: options?.signal,
    });
    const data = await res.json().catch(() => null);
    const cuotaIp = normalizeCuotaIpPayload(data);

    if (res.status === 429) {
      return {
        ok: false,
        quotaExhausted: true,
        cuotaIp,
        error: data?.error ?? data?.message ?? 'Cuota mensual de consultas RUC agotada.',
      };
    }
    if (!res.ok || !data) {
      return {
        ok: false,
        cuotaIp,
        error: data?.error ?? `Error al consultar RUC (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      record: normalizeRucResponseItem(data, ruc),
      cuotaIp,
    };
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      return { ok: false, error: 'Consulta cancelada por el usuario.' };
    }
    return { ok: false, error: 'No se pudo conectar con el servicio RUC.' };
  }
}

export async function queryRucBatch(
  rucs: string[],
  options?: { overrideKey?: string; signal?: AbortSignal }
): Promise<
  | { ok: true; records: RucRecord[]; cuotaIp: QuotaBag | null }
  | { ok: false; quotaExhausted?: boolean; cuotaIp?: QuotaBag | null; error: string }
> {
  const unique = Array.from(new Set(rucs.map(r => r.replace(/\D/g, '')).filter(r => r.length === 11)));
  if (unique.length === 0) return { ok: true, records: [], cuotaIp: null };

  const { key } = getEffectiveApiKey(options?.overrideKey);
  try {
    const res = await fetch(`${BILUZ_API_BASE_URL}/api/ruc/lote`, {
      method: 'POST',
      headers: buildHeaders(key),
      body: JSON.stringify({ rucs: unique }),
      signal: options?.signal,
    });
    const data = await res.json().catch(() => null);
    const cuotaIp = normalizeCuotaIpPayload(data);

    if (res.status === 429) {
      return {
        ok: false,
        quotaExhausted: true,
        cuotaIp,
        error: data?.error ?? data?.message ?? 'Cuota mensual de consultas RUC agotada.',
      };
    }
    if (!res.ok || !data) {
      return {
        ok: false,
        cuotaIp,
        error: data?.error ?? `Error al consultar RUC (HTTP ${res.status}).`,
      };
    }

    const list: unknown[] = Array.isArray(data.resultados)
      ? data.resultados
      : Array.isArray(data.data)
      ? data.data
      : Array.isArray(data)
      ? data
      : [];

    const byRuc = new Map<string, RucRecord>();
    for (const raw of list) {
      const normalized = normalizeRucResponseItem(raw);
      if (normalized.ruc) {
        byRuc.set(normalized.ruc, normalized);
      }
    }

    const records: RucRecord[] = unique.map(ruc =>
      byRuc.get(ruc) ?? {
        ruc,
        encontrado: false,
        status: 'sin_respuesta',
        error: 'El servicio no devolvió respuesta para este RUC.',
      }
    );

    return { ok: true, records, cuotaIp };
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      return { ok: false, error: 'Consulta cancelada por el usuario.' };
    }
    return { ok: false, error: 'No se pudo conectar con el servicio RUC.' };
  }
}

export async function validateCpeItem(
  item: CpeQueryItem,
  options?: { overrideKey?: string; signal?: AbortSignal }
): Promise<CpeValidationResult> {
  const { key } = getEffectiveApiKey(options?.overrideKey);
  const now = new Date().toISOString();

  const numRaw = String(item.numero ?? '').trim();
  const payload: Record<string, string> = {
    numRuc: String(item.numRuc ?? '').replace(/\D/g, ''),
    codComp: String(item.codComp ?? '').trim().toUpperCase(),
    numeroSerie: String(item.numeroSerie ?? '').trim().toUpperCase(),
    numero: /^0*\d+$/.test(numRaw) ? String(Number.parseInt(numRaw, 10)) : numRaw,
    fechaEmision: String(item.fechaEmision ?? '').trim(),
  };
  const montoClean = String(item.monto ?? '').replace(/,/g, '').trim();
  if (montoClean !== '') {
    const m = Number.parseFloat(montoClean);
    payload.monto = Number.isFinite(m) ? m.toFixed(2) : montoClean;
  }

  try {
    const res = await fetch(`${BILUZ_API_BASE_URL}/api/validar-cpe`, {
      method: 'POST',
      headers: buildHeaders(key),
      body: JSON.stringify(payload),
      signal: options?.signal,
    });
    const data = await res.json().catch(() => null);
    const cuotaIp = normalizeCuotaIpPayload(data, now);

    if (res.status === 429) {
      return {
        key: item.key,
        item,
        status: 'cuota_agotada',
        estadoCpLabel: 'Cuota agotada',
        observaciones: [data?.error ?? data?.message ?? 'Se alcanzó el límite mensual de validaciones CPE.'],
        checkedAt: now,
        cuotaIp,
      };
    }
    if (!res.ok || !data) {
      return {
        key: item.key,
        item,
        status: 'pendiente',
        estadoCpLabel: `Sin verificar (HTTP ${res.status})`,
        observaciones: [data?.error ?? 'No se obtuvo respuesta válida de SUNAT.'],
        checkedAt: now,
        cuotaIp,
      };
    }

    return normalizeCpeResponse(data, item, now);
  } catch (err) {
    const aborted = (err as Error)?.name === 'AbortError';
    return {
      key: item.key,
      item,
      status: 'pendiente',
      estadoCpLabel: aborted ? 'Cancelado' : 'Error de conexión',
      observaciones: [aborted ? 'Validación cancelada por el usuario.' : 'Sin respuesta de red; no marcado como válido.'],
      checkedAt: now,
    };
  }
}
