// Cliente directo navegador -> Cloudflare Worker de BILUZ (la cuota se contabiliza por IP del usuario).
// Nunca incluir claves privadas ni marcar documentos sin respuesta como válidos.

export const BILUZ_API_BASE_URL = 'https://api-sunat-pro.avivarfa.workers.dev';
export const BILUZ_PUBLIC_WEB_KEY = 'biluz_free_ext_2026';

export const PRO_KEY_STORAGE = 'biluz_pro_api_key_v1';
export const RUC_CACHE_STORAGE = 'biluz_ruc_cache_optin_v1';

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
}

export interface RucRecord {
  ruc: string;
  razonSocial?: string;
  nombreComercial?: string;
  estado?: string;
  condicion?: string;
  direccion?: string;
  ubigeo?: string;
  departamento?: string;
  provincia?: string;
  distrito?: string;
  tipo?: string;
  actividadEconomica?: string;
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

export interface CpeValidationResult {
  key: string;
  item: CpeQueryItem;
  status: 'valido' | 'rechazado' | 'no_existe' | 'anulado' | 'pendiente' | 'error' | 'cuota_agotada';
  estadoCpLabel: string;
  observaciones: string[];
  rawEstadoCp?: string;
  checkedAt: string;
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
  if (clean.length <= 8) return '••••••••';
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

export function getEffectiveApiKey(overrideKey?: string): { key: string; isPro: boolean } {
  const pro = (overrideKey ?? getSavedProKey()).trim();
  if (pro) return { key: pro, isPro: true };
  return { key: BILUZ_PUBLIC_WEB_KEY, isPro: false };
}

function buildHeaders(apiKey: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
  };
}

export function makeCpeKey(item: Pick<CpeQueryItem, 'numRuc' | 'codComp' | 'numeroSerie' | 'numero' | 'fechaEmision' | 'monto'>): string {
  const ruc = String(item.numRuc ?? '').replace(/\D/g, '');
  const tipo = String(item.codComp ?? '').trim().padStart(2, '0');
  const serie = String(item.numeroSerie ?? '').trim().toUpperCase();
  const num = String(item.numero ?? '').trim().replace(/^0+(?=\d)/, '');
  const fecha = String(item.fechaEmision ?? '').trim();
  const monto = Number.parseFloat(String(item.monto ?? '0').replace(',', '.'));
  const montoNorm = Number.isFinite(monto) ? monto.toFixed(2) : String(item.monto ?? '').trim();
  return `${ruc}|${tipo}|${serie}|${num}|${fecha}|${montoNorm}`;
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
    if (!res.ok || !data) {
      if (res.status === 401 || res.status === 403) {
        return { ok: false, error: 'Clave API inválida o sin permisos.' };
      }
      return { ok: false, error: `No se pudo obtener la cuota (HTTP ${res.status}).` };
    }

    const mes = String(data.mes ?? data.periodo ?? data.cuotaIp?.mes ?? '');
    if (isPro) {
      const lim = typeof data.limite === 'number' ? data.limite : null;
      const usadas = typeof data.usadas === 'number' ? data.usadas : typeof data.consumo === 'number' ? data.consumo : null;
      const rest = typeof data.restantes === 'number' ? data.restantes : lim !== null && usadas !== null ? Math.max(0, lim - usadas) : null;
      return {
        ok: true,
        quota: {
          mes: mes || 'Mes actual',
          rucUsadas: usadas,
          rucRestantes: rest,
          rucLimite: lim,
          cpeUsadas: typeof data.cpeUsadas === 'number' ? data.cpeUsadas : usadas,
          cpeRestantes: typeof data.cpeRestantes === 'number' ? data.cpeRestantes : rest,
          cpeLimite: typeof data.cpeLimite === 'number' ? data.cpeLimite : lim,
          checkedAt: new Date().toISOString(),
          isPro: true,
          plan: String(data.plan ?? 'PRO'),
          raw: data,
        },
      };
    }

    const ipBag = data.cuotaIp ?? data;
    return {
      ok: true,
      quota: {
        mes: mes || new Date().toISOString().slice(0, 7),
        rucUsadas: typeof ipBag.rucUsadas === 'number' ? ipBag.rucUsadas : null,
        rucRestantes: typeof ipBag.rucRestantes === 'number' ? ipBag.rucRestantes : null,
        rucLimite: typeof ipBag.rucLimite === 'number' ? ipBag.rucLimite : 100,
        cpeUsadas: typeof ipBag.cpeUsadas === 'number' ? ipBag.cpeUsadas : null,
        cpeRestantes: typeof ipBag.cpeRestantes === 'number' ? ipBag.cpeRestantes : null,
        cpeLimite: typeof ipBag.cpeLimite === 'number' ? ipBag.cpeLimite : 100,
        checkedAt: new Date().toISOString(),
        isPro: false,
        raw: data,
      },
    };
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      return { ok: false, error: 'Consulta cancelada.' };
    }
    return { ok: false, error: 'Error de red al consultar la cuota. Verifica tu conexión.' };
  }
}

export async function queryRucBatch(
  rucs: string[],
  options?: { overrideKey?: string; signal?: AbortSignal }
): Promise<{ ok: true; records: RucRecord[] } | { ok: false; quotaExhausted?: boolean; error: string }> {
  const unique = Array.from(new Set(rucs.map(r => r.replace(/\D/g, '')).filter(r => r.length === 11)));
  if (unique.length === 0) return { ok: true, records: [] };

  const { key } = getEffectiveApiKey(options?.overrideKey);
  try {
    const res = await fetch(`${BILUZ_API_BASE_URL}/api/ruc/lote`, {
      method: 'POST',
      headers: buildHeaders(key),
      body: JSON.stringify({ rucs: unique }),
      signal: options?.signal,
    });
    const data = await res.json().catch(() => null);
    if (res.status === 429) {
      return {
        ok: false,
        quotaExhausted: true,
        error: data?.error ?? data?.message ?? 'Cuota mensual de consultas RUC agotada.',
      };
    }
    if (!res.ok || !data) {
      return {
        ok: false,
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
      if (!raw || typeof raw !== 'object') continue;
      const item = raw as Record<string, unknown>;
      const ruc = String(item.ruc ?? item.numeroDocumento ?? '').replace(/\D/g, '');
      if (!ruc) continue;
      const failed = item.error || item.found === false || item.success === false;
      byRuc.set(ruc, {
        ruc,
        razonSocial: String(item.razonSocial ?? item.razon_social ?? item.nombre ?? '').trim() || undefined,
        nombreComercial: String(item.nombreComercial ?? item.nombre_comercial ?? '').trim() || undefined,
        estado: String(item.estado ?? '').trim() || undefined,
        condicion: String(item.condicion ?? '').trim() || undefined,
        direccion: String(item.direccion ?? item.domicilioFiscal ?? '').trim() || undefined,
        ubigeo: String(item.ubigeo ?? '').trim() || undefined,
        departamento: String(item.departamento ?? '').trim() || undefined,
        provincia: String(item.provincia ?? '').trim() || undefined,
        distrito: String(item.distrito ?? '').trim() || undefined,
        tipo: String(item.tipo ?? item.tipoContribuyente ?? '').trim() || undefined,
        actividadEconomica: String(item.actividadEconomica ?? '').trim() || undefined,
        status: failed ? (item.found === false ? 'no_encontrado' : 'error') : 'ok',
        error: failed ? String(item.error ?? item.message ?? 'Sin datos disponibles') : undefined,
      });
    }

    const records: RucRecord[] = unique.map(ruc =>
      byRuc.get(ruc) ?? {
        ruc,
        status: 'sin_respuesta',
        error: 'El servicio no devolvió respuesta para este RUC.',
      }
    );

    return { ok: true, records };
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

  try {
    const res = await fetch(`${BILUZ_API_BASE_URL}/api/validar-cpe`, {
      method: 'POST',
      headers: buildHeaders(key),
      body: JSON.stringify({
        numRuc: item.numRuc,
        codComp: item.codComp,
        numeroSerie: item.numeroSerie,
        numero: item.numero,
        fechaEmision: item.fechaEmision,
        monto: item.monto,
      }),
      signal: options?.signal,
    });
    const data = await res.json().catch(() => null);

    if (res.status === 429) {
      return {
        key: item.key,
        item,
        status: 'cuota_agotada',
        estadoCpLabel: 'Cuota agotada',
        observaciones: [data?.error ?? data?.message ?? 'Se alcanzó el límite mensual de validaciones CPE.'],
        checkedAt: now,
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
      };
    }

    const cpRaw = String(data.data?.estadoCp ?? data.estadoCp ?? '');
    const obs: string[] = Array.isArray(data.data?.observaciones)
      ? data.data.observaciones.map(String)
      : Array.isArray(data.observaciones)
      ? data.observaciones.map(String)
      : [];

    if (cpRaw === '1') {
      return {
        key: item.key,
        item,
        status: 'valido',
        estadoCpLabel: 'ACEPTADO / VÁLIDO',
        observaciones: obs,
        rawEstadoCp: cpRaw,
        checkedAt: now,
      };
    }
    if (cpRaw === '2') {
      return {
        key: item.key,
        item,
        status: 'anulado',
        estadoCpLabel: 'ANULADO',
        observaciones: obs,
        rawEstadoCp: cpRaw,
        checkedAt: now,
      };
    }
    if (cpRaw === '0') {
      return {
        key: item.key,
        item,
        status: 'no_existe',
        estadoCpLabel: 'NO EXISTE',
        observaciones: obs,
        rawEstadoCp: cpRaw,
        checkedAt: now,
      };
    }
    if (cpRaw === '3') {
      return {
        key: item.key,
        item,
        status: 'rechazado',
        estadoCpLabel: 'AUTORIZADO CON IMPRENTA / VERIFICAR',
        observaciones: obs,
        rawEstadoCp: cpRaw,
        checkedAt: now,
      };
    }

    // Nunca marcar como válido un documento sin código claro de aceptación
    return {
      key: item.key,
      item,
      status: data.success === false ? 'error' : 'pendiente',
      estadoCpLabel: data.estadoTexto ? String(data.estadoTexto) : 'Sin respuesta definitiva',
      observaciones: obs.length ? obs : [data.message ?? data.error ?? 'Reintente más tarde para confirmar.'],
      rawEstadoCp: cpRaw || undefined,
      checkedAt: now,
    };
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
