import { NextResponse } from 'next/server';

const SUNAT_TC_URL = 'https://www.sunat.gob.pe/a/txt/tipoCambio.txt';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hora

interface TcCacheEntry {
  fechaPublicacion: string;
  compra: number;
  venta: number;
  fetchedAt: string;
  expiresAt: number;
}

let cache: TcCacheEntry | null = null;

function formatLimaNow(iso: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const forceRefresh = url.searchParams.get('refresh') === '1';

  if (!forceRefresh && cache && Date.now() < cache.expiresAt) {
    return NextResponse.json(
      {
        ok: true,
        compra: cache.compra,
        venta: cache.venta,
        fechaPublicacion: cache.fechaPublicacion,
        consultadoEnLima: formatLimaNow(cache.fetchedAt),
        fetchedAt: cache.fetchedAt,
        fuente: 'SUNAT (última cotización pública TXT; no histórico)',
        cached: true,
      },
      { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } }
    );
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${SUNAT_TC_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'User-Agent': 'BILUZ-WebTools/2.0 (+https://tools.ebiluz.com)',
        Accept: 'text/plain,*/*',
      },
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!res.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: `SUNAT respondió con estado HTTP ${res.status}. No se muestran valores simulados.`,
        },
        { status: 502 }
      );
    }

    const body = (await res.text()).trim();
    const parts = body.split('|').map(p => p.trim());
    if (parts.length < 3) {
      return NextResponse.json(
        { ok: false, error: 'El formato recibido de SUNAT no coincide con fecha|compra|venta.' },
        { status: 502 }
      );
    }

    const [fechaPublicacion, compraRaw, ventaRaw] = parts;
    const compra = Number.parseFloat(compraRaw);
    const venta = Number.parseFloat(ventaRaw);

    if (
      !/^\d{2}\/\d{2}\/\d{4}$/.test(fechaPublicacion) ||
      !Number.isFinite(compra) ||
      !Number.isFinite(venta) ||
      compra <= 0 ||
      venta <= 0
    ) {
      return NextResponse.json(
        { ok: false, error: 'Los valores recibidos de SUNAT no superaron la validación de formato.' },
        { status: 502 }
      );
    }

    const fetchedAt = new Date().toISOString();
    cache = {
      fechaPublicacion,
      compra,
      venta,
      fetchedAt,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    return NextResponse.json(
      {
        ok: true,
        compra,
        venta,
        fechaPublicacion,
        consultadoEnLima: formatLimaNow(fetchedAt),
        fetchedAt,
        fuente: 'SUNAT (última cotización pública TXT; no histórico)',
        cached: false,
      },
      { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } }
    );
  } catch {
    if (cache) {
      return NextResponse.json({
        ok: true,
        compra: cache.compra,
        venta: cache.venta,
        fechaPublicacion: cache.fechaPublicacion,
        consultadoEnLima: formatLimaNow(cache.fetchedAt),
        fetchedAt: cache.fetchedAt,
        fuente: 'SUNAT (última copia en caché; servicio temporalmente sin respuesta)',
        cached: true,
        stale: true,
      });
    }
    return NextResponse.json(
      {
        ok: false,
        error: 'No se pudo consultar el tipo de cambio en SUNAT en este momento.',
      },
      { status: 503 }
    );
  }
}
