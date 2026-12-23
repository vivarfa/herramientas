// Motores puros y verificables para cálculos contables, tributarios y laborales de Perú.
// Sin dependencias de React ni del DOM para facilitar pruebas unitarias automatizadas.

import {
  DETRACCION_CATALOGO,
  TIM_HISTORY,
  getAsignacionFamiliarForDate,
  getUitByYear,
  type SpotItem,
} from './peruTaxData';
import { roundTo } from './format';

/* ======================== 1. IGV ======================== */
export type IgvOrigin = 'total' | 'base' | 'igv';

export interface IgvResult {
  base: number;
  igv: number;
  total: number;
  ratePct: number;
  units: number;
  unitBasePrice: number;
  unitTotalPrice: number;
}

export function calculateIgv(params: {
  origin: IgvOrigin;
  amount: number;
  ratePct: number;
  units?: number;
}): IgvResult {
  const raw = Number.isFinite(params.amount) && params.amount >= 0 ? params.amount : 0;
  const ratePct = Number.isFinite(params.ratePct) && params.ratePct >= 0 ? params.ratePct : 18;
  const rate = ratePct / 100;
  const units = Number.isFinite(params.units) && (params.units ?? 0) > 0 ? Number(params.units) : 0;

  let base = 0;
  let igv = 0;
  let total = 0;

  if (params.origin === 'total') {
    total = raw;
    base = rate > 0 ? total / (1 + rate) : total;
    igv = total - base;
  } else if (params.origin === 'base') {
    base = raw;
    igv = base * rate;
    total = base + igv;
  } else {
    igv = raw;
    base = rate > 0 ? igv / rate : 0;
    total = base + igv;
  }

  return {
    base,
    igv,
    total,
    ratePct,
    units,
    unitBasePrice: units > 0 ? base / units : 0,
    unitTotalPrice: units > 0 ? total / units : 0,
  };
}

/* ======================== 2. DETRACCIONES SPOT ======================== */
export type ThresholdStatus = 'sin_piso' | 'debajo' | 'igual' | 'encima';

export interface DetraccionResult {
  item: SpotItem;
  amount: number;
  pct: number;
  detraccionExacta: number;
  detraccionRedondeada: number; // redondeo al sol entero SUNAT
  netoAPagar: number;
  thresholdStatus: ThresholdStatus;
  thresholdMessage: string;
}

export function calculateDetraccion(params: {
  code: string;
  amount: number;
  customPct?: number;
}): DetraccionResult {
  const item = DETRACCION_CATALOGO.find(i => i.code === params.code) ?? DETRACCION_CATALOGO[0];
  const amount = Number.isFinite(params.amount) && params.amount > 0 ? params.amount : 0;
  const pct =
    params.customPct !== undefined && Number.isFinite(params.customPct) && params.customPct >= 0
      ? params.customPct
      : item.pct;
  const detraccionExacta = amount * (pct / 100);
  const detraccionRedondeada = Math.round(detraccionExacta);
  const netoAPagar = Math.max(0, amount - detraccionRedondeada);

  let thresholdStatus: ThresholdStatus = 'sin_piso';
  let thresholdMessage = item.ruleNote;

  if (item.thresholdPen > 0) {
    if (amount < item.thresholdPen) {
      thresholdStatus = 'debajo';
      thresholdMessage = `Por debajo del umbral referencial (S/ ${item.thresholdPen.toFixed(2)}). La simulación se muestra igualmente; confirme si existe una regla sin umbral aplicable.`;
    } else if (Math.abs(amount - item.thresholdPen) < 0.005) {
      thresholdStatus = 'igual';
      thresholdMessage = `Igual al umbral referencial (S/ ${item.thresholdPen.toFixed(2)}). Generalmente la obligación inicia cuando el importe SUPERA S/ ${item.thresholdPen.toFixed(2)}; verifique el caso concreto.`;
    } else {
      thresholdStatus = 'encima';
      thresholdMessage = `Supera el umbral referencial (S/ ${item.thresholdPen.toFixed(2)}). Sujeto a detracción si la operación encuadra en el código ${item.code}.`;
    }
  }

  return {
    item,
    amount,
    pct,
    detraccionExacta,
    detraccionRedondeada,
    netoAPagar,
    thresholdStatus,
    thresholdMessage,
  };
}

/* ======================== 3. MULTAS TRIBUTARIAS ======================== */
export type MultaRegimen = 'General' | 'MYPE' | 'Especial (RER)' | 'Nuevo RUS (NRUS)';
export type MultaInfraccion = '176_1' | '178_1' | '175_1' | '177_1';
export type SubsanacionTipo = 'Voluntaria' | 'Inducida';

export interface MultaResult {
  uitYear: string;
  uitValue: number;
  baseLabel: string;
  multaOriginal: number;
  minimoLegal5PctUit: number;
  aplicaMinimoLegal: boolean;
  porcentajeRebaja: number;
  montoRebaja: number;
  multaFinal: number;
  requierePagoTributo: boolean;
  advertencia: string;
}

export const MULTAS_CONFIG: Record<
  MultaInfraccion,
  {
    titulo: string;
    tieneTributoOmitido: boolean;
    requiereINA: boolean;
    aplicaPiso5PctUit: boolean;
    gradualidad: Record<SubsanacionTipo, { conPago: number; sinPago: number }>;
  }
> = {
  '176_1': {
    titulo: 'No presentar DDJJ en los plazos (Art. 176, N.º 1)',
    tieneTributoOmitido: false,
    requiereINA: true,
    aplicaPiso5PctUit: false,
    gradualidad: {
      Voluntaria: { conPago: 90, sinPago: 90 },
      Inducida: { conPago: 70, sinPago: 60 },
    },
  },
  '178_1': {
    titulo: 'Declarar cifras o datos falsos / tributo omitido (Art. 178, N.º 1)',
    tieneTributoOmitido: true,
    requiereINA: false,
    aplicaPiso5PctUit: true,
    gradualidad: {
      Voluntaria: { conPago: 95, sinPago: 90 },
      Inducida: { conPago: 70, sinPago: 60 },
    },
  },
  '175_1': {
    titulo: 'No llevar libros y/o registros contables (Art. 175, N.º 1)',
    tieneTributoOmitido: false,
    requiereINA: true,
    aplicaPiso5PctUit: true,
    gradualidad: {
      Voluntaria: { conPago: 90, sinPago: 90 },
      Inducida: { conPago: 80, sinPago: 70 },
    },
  },
  '177_1': {
    titulo: 'No exhibir libros, registros o documentos solicitados (Art. 177, N.º 1)',
    tieneTributoOmitido: false,
    requiereINA: true,
    aplicaPiso5PctUit: true,
    gradualidad: {
      Voluntaria: { conPago: 90, sinPago: 90 },
      Inducida: { conPago: 80, sinPago: 70 },
    },
  },
};

export function calculateMulta(params: {
  uitYear: string;
  regimen: MultaRegimen;
  infraccion: MultaInfraccion;
  subsanacion: SubsanacionTipo;
  conPago: boolean;
  tributoOmitido?: number;
  ingresosNetos?: number;
}): MultaResult {
  const uit = getUitByYear(params.uitYear);
  const cfg = MULTAS_CONFIG[params.infraccion];
  const to = Math.max(0, Number(params.tributoOmitido) || 0);
  const ina = Math.max(0, Number(params.ingresosNetos) || 0);
  const minimoLegal5PctUit = roundTo(uit.value * 0.05, 2);

  let base = 0;
  let baseLabel = '';

  if (params.infraccion === '176_1') {
    if (params.regimen === 'General') {
      base = uit.value;
      baseLabel = '1 UIT';
    } else if (params.regimen === 'MYPE') {
      base = ina > 0 ? uit.value : uit.value * 0.5;
      baseLabel = ina > 0 ? '1 UIT (con ingresos)' : '0.5 UIT (referencial)';
    } else if (params.regimen === 'Especial (RER)') {
      base = uit.value * 0.5;
      baseLabel = '0.5 UIT';
    } else {
      base = uit.value * 0.3;
      baseLabel = '0.3 UIT (referencial NRUS)';
    }
  } else if (params.infraccion === '178_1') {
    if (params.regimen === 'Nuevo RUS (NRUS)') {
      base = uit.value * 0.6;
      baseLabel = '0.6 UIT (referencial NRUS)';
    } else {
      base = to * 0.5;
      baseLabel = '50% del tributo omitido';
    }
  } else if (params.infraccion === '175_1') {
    if (params.regimen === 'Especial (RER)') {
      base = uit.value * 0.5;
      baseLabel = '0.5 UIT';
    } else if (params.regimen === 'Nuevo RUS (NRUS)') {
      base = uit.value * 0.3;
      baseLabel = '0.3 UIT';
    } else {
      base = ina * 0.006;
      baseLabel = '0.6% de los Ingresos Netos (IN)';
    }
  } else {
    if (params.regimen === 'Especial (RER)') {
      base = uit.value * 0.3;
      baseLabel = '0.3 UIT';
    } else if (params.regimen === 'Nuevo RUS (NRUS)') {
      base = uit.value * 0.2;
      baseLabel = '0.2 UIT';
    } else {
      base = ina * 0.003;
      baseLabel = '0.3% de los Ingresos Netos (IN)';
    }
  }

  let multaOriginal = roundTo(base, 2);
  let aplicaMinimoLegal = false;

  // En los Arts. 175, 177 y 178 se aplica tope mínimo referencial del 5% UIT (Art. 180 CT).
  if (cfg.aplicaPiso5PctUit && (params.infraccion !== '178_1' || to > 0 || params.regimen === 'Nuevo RUS (NRUS)')) {
    if (multaOriginal < minimoLegal5PctUit) {
      multaOriginal = minimoLegal5PctUit;
      aplicaMinimoLegal = true;
    }
  }

  const grad = cfg.gradualidad[params.subsanacion];
  const porcentajeRebaja = params.conPago ? grad.conPago : grad.sinPago;
  const montoRebaja = roundTo(multaOriginal * (porcentajeRebaja / 100), 2);
  const multaFinal = roundTo(multaOriginal - montoRebaja, 2);

  let advertencia = 'Simulación referencial sin intereses moratorios (TIM). Verifique las facultades discrecionales y R.S. de gradualidad vigentes.';
  if (params.infraccion === '178_1' && params.conPago) {
    advertencia = 'Para conservar la rebaja del 95% (o 70% inducida) en Art. 178 N.º 1, se debe subsanar Y pagar el tributo omitido junto con la multa rebajada y sus intereses moratorios.';
  } else if (params.infraccion === '176_1' && params.regimen === 'MYPE') {
    advertencia = 'Para sujetos con ingresos netos anuales ≤ 150 UIT pueden aplicar rebajas extraordinarias de gradualidad (R.S. N.º 078-2021/SUNAT) si subsanan dentro de los plazos.';
  }

  return {
    uitYear: uit.year,
    uitValue: uit.value,
    baseLabel,
    multaOriginal,
    minimoLegal5PctUit,
    aplicaMinimoLegal,
    porcentajeRebaja,
    montoRebaja,
    multaFinal,
    requierePagoTributo: cfg.tieneTributoOmitido,
    advertencia,
  };
}

/* ======================== 4. INTERESES MORATORIOS TIM ======================== */
export interface TimTranche {
  desde: string; // YYYY-MM-DD
  hasta: string; // YYYY-MM-DD
  dias: number;
  timMensualPct: number;
  timDiariaPct: number;
  interes: number;
  norma: string;
}

export interface TimResult {
  ok: true;
  montoBase: number;
  diasMora: number;
  intereses: number;
  total: number;
  tramos: TimTranche[];
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function parseUtcDate(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return dt;
}

function toIsoUtc(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

function addDaysUtc(dt: Date, days: number): Date {
  return new Date(dt.getTime() + days * 86400000);
}

export function calculateTim(params: {
  monto: number;
  fechaVencimiento: string;
  fechaPago: string;
}): TimResult | { ok: false; error: string } {
  const monto = Number(params.monto);
  if (!Number.isFinite(monto) || monto <= 0) {
    return { ok: false, error: 'Ingresa un monto de tributo mayor a S/ 0.00.' };
  }
  const vcto = parseUtcDate(params.fechaVencimiento);
  const pago = parseUtcDate(params.fechaPago);
  if (!vcto || !pago) {
    return { ok: false, error: 'Ingresa fechas válidas en formato AAAA-MM-DD.' };
  }
  if (pago.getTime() < vcto.getTime()) {
    return { ok: false, error: 'La fecha de pago no puede ser anterior a la fecha de vencimiento.' };
  }

  let actual = addDaysUtc(vcto, 1);
  if (actual.getTime() > pago.getTime()) {
    return { ok: true, montoBase: monto, diasMora: 0, intereses: 0, total: monto, tramos: [] };
  }

  const sortedHistory = [...TIM_HISTORY].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
  const earliest = sortedHistory[0].effectiveFrom;
  if (toIsoUtc(actual) < earliest) {
    return {
      ok: false,
      error: `No hay TIM verificada anterior al ${earliest}.`,
    };
  }

  const tramos: TimTranche[] = [];
  let totalInteres = 0;
  let totalDias = 0;

  while (actual.getTime() <= pago.getTime()) {
    const actualIso = toIsoUtc(actual);
    let currentEntry = sortedHistory[0];
    let nextChangeIso: string | null = null;

    for (let i = 0; i < sortedHistory.length; i += 1) {
      if (sortedHistory[i].effectiveFrom <= actualIso) {
        currentEntry = sortedHistory[i];
      } else {
        nextChangeIso = sortedHistory[i].effectiveFrom;
        break;
      }
    }

    let fin = pago;
    if (nextChangeIso) {
      const nextDt = parseUtcDate(nextChangeIso)!;
      if (nextDt.getTime() <= pago.getTime()) {
        fin = addDaysUtc(nextDt, -1);
      }
    }

    const dias = Math.round((fin.getTime() - actual.getTime()) / 86400000) + 1;
    const timDiaria = currentEntry.monthlyRate / 30;
    const interesTramo = monto * timDiaria * dias;

    totalDias += dias;
    totalInteres += interesTramo;

    tramos.push({
      desde: actualIso,
      hasta: toIsoUtc(fin),
      dias,
      timMensualPct: roundTo(currentEntry.monthlyRate * 100, 3),
      timDiariaPct: roundTo(timDiaria * 100, 5),
      interes: interesTramo,
      norma: currentEntry.norma,
    });

    actual = addDaysUtc(fin, 1);
  }

  return {
    ok: true,
    montoBase: monto,
    diasMora: totalDias,
    intereses: totalInteres,
    total: monto + totalInteres,
    tramos,
  };
}

/* ======================== 5. LABORAL (GRATIFICACIÓN, CTS, VACACIONES, LIQUIDACIÓN) ======================== */
export type LaborRegimen = 'general' | 'pequena' | 'micro';

export const LABOR_REGIME_FACTORS: Record<
  LaborRegimen,
  { name: string; gratiFactor: number; ctsFactor: number; vacFactor: number }
> = {
  general: { name: 'Régimen General', gratiFactor: 1, ctsFactor: 1, vacFactor: 1 },
  pequena: { name: 'Pequeña Empresa', gratiFactor: 0.5, ctsFactor: 0.5, vacFactor: 0.5 },
  micro: { name: 'Microempresa', gratiFactor: 0, ctsFactor: 0, vacFactor: 0.5 },
};

/**
 * Calcula meses calendario COMPLETOS y días restantes entre startIso y endIso (inclusive).
 * Ej.: 2026-01-01 al 2026-06-30 => { fullCalendarMonths: 6, extraDays: 0 }.
 */
export function computeCalendarMonthsAndDays(startIso: string, endIso: string): {
  fullCalendarMonths: number;
  monthsAndDaysMonths: number;
  extraDays: number;
  totalDays: number;
} {
  const start = parseUtcDate(startIso);
  const end = parseUtcDate(endIso);
  if (!start || !end || end.getTime() < start.getTime()) {
    return { fullCalendarMonths: 0, monthsAndDaysMonths: 0, extraDays: 0, totalDays: 0 };
  }

  const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;

  // Meses calendario completos (para gratificación legal peruana)
  let fullCalendarMonths = 0;
  let cursorYear = start.getUTCFullYear();
  let cursorMonth = start.getUTCMonth();
  while (true) {
    const firstOfMonth = new Date(Date.UTC(cursorYear, cursorMonth, 1));
    const lastOfMonth = new Date(Date.UTC(cursorYear, cursorMonth + 1, 0));
    if (firstOfMonth.getTime() > end.getTime()) break;
    if (start.getTime() <= firstOfMonth.getTime() && end.getTime() >= lastOfMonth.getTime()) {
      fullCalendarMonths += 1;
    }
    cursorMonth += 1;
    if (cursorMonth > 11) {
      cursorMonth = 0;
      cursorYear += 1;
    }
  }

  // Cálculo de meses y días para CTS / vacaciones / liquidación (con ajuste de fin de mes)
  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + (end.getUTCMonth() - start.getUTCMonth());
  let dayStart = start.getUTCDate();
  let dayEnd = end.getUTCDate();
  const lastDayOfEndMonth = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  const lastDayOfStartMonth = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();

  let extraDays = 0;
  if (dayStart === 1 && dayEnd === lastDayOfEndMonth) {
    months += 1;
    extraDays = 0;
  } else if (dayEnd >= dayStart) {
    extraDays = dayEnd - dayStart + 1;
    if (dayEnd === lastDayOfEndMonth && (extraDays >= 30 || (end.getUTCMonth() === 1 && dayStart === 1))) {
      months += 1;
      extraDays = 0;
    }
  } else {
    months -= 1;
    extraDays = (lastDayOfStartMonth - dayStart + 1) + dayEnd;
  }
  if (months < 0) {
    months = 0;
    extraDays = totalDays;
  }
  if (extraDays >= 30) {
    months += Math.floor(extraDays / 30);
    extraDays = extraDays % 30;
  }

  return { fullCalendarMonths, monthsAndDaysMonths: months, extraDays, totalDays };
}

export function calculateGratificacion(params: {
  sueldoBase: number;
  hasAsignacionFamiliar: boolean;
  comisionesPromedio?: number;
  regimen: LaborRegimen;
  hasEps: boolean;
  startIso: string;
  endIso: string;
  faltasDias?: number;
}) {
  const afInfo = getAsignacionFamiliarForDate(params.endIso);
  const asignacion = params.hasAsignacionFamiliar ? afInfo.amount : 0;
  const computable = Math.max(0, params.sueldoBase) + asignacion + Math.max(0, params.comisionesPromedio ?? 0);
  const { fullCalendarMonths } = computeCalendarMonthsAndDays(params.startIso, params.endIso);
  const mesesComputables = Math.min(6, fullCalendarMonths);
  const factor = LABOR_REGIME_FACTORS[params.regimen].gratiFactor;
  const gratiBrutaSinFaltas = computable * (mesesComputables / 6) * factor;
  const descuentoFaltas = (params.faltasDias ?? 0) > 0 ? (computable / 180) * Math.max(0, params.faltasDias ?? 0) * factor : 0;
  const gratiNeta = Math.max(0, gratiBrutaSinFaltas - descuentoFaltas);
  const bonoRate = params.hasEps ? 0.0675 : 0.09;
  const bonificacion = gratiNeta * bonoRate;

  return {
    asignacionFamiliar: asignacion,
    rmvUsada: afInfo.rmv,
    remuneracionComputable: computable,
    mesesCompletos: mesesComputables,
    factor,
    descuentoFaltas,
    gratificacion: gratiNeta,
    bonoRatePct: bonoRate * 100,
    bonificacion,
    total: gratiNeta + bonificacion,
  };
}

export function calculateCts(params: {
  sueldoBase: number;
  hasAsignacionFamiliar: boolean;
  ultimaGratificacion: number;
  comisionesPromedio?: number;
  regimen: LaborRegimen;
  meses: number;
  dias: number;
  refDateIso?: string;
}) {
  const afInfo = getAsignacionFamiliarForDate(params.refDateIso);
  const asignacion = params.hasAsignacionFamiliar ? afInfo.amount : 0;
  const sextoGrati = Math.max(0, params.ultimaGratificacion) / 6;
  const computable = Math.max(0, params.sueldoBase) + asignacion + Math.max(0, params.comisionesPromedio ?? 0) + sextoGrati;
  const factor = LABOR_REGIME_FACTORS[params.regimen].ctsFactor;
  const porMeses = (computable / 12) * Math.max(0, params.meses) * factor;
  const porDias = (computable / 360) * Math.max(0, params.dias) * factor;
  return {
    asignacionFamiliar: asignacion,
    rmvUsada: afInfo.rmv,
    sextoGrati,
    remuneracionComputable: computable,
    factor,
    porMeses,
    porDias,
    total: porMeses + porDias,
  };
}

export function calculateLiquidacion(params: {
  sueldoBase: number;
  hasAsignacionFamiliar: boolean;
  regimen: LaborRegimen;
  hasEps: boolean;
  fechaIngreso: string;
  fechaCese: string;
  remuneracionPendienteImpaga: number; // 0 por defecto salvo que el usuario confirme expresamente que sigue impaga
  incluirRemuneracionPendiente: boolean;
  diasVacacionesPendientes?: number;
  ultimaGratificacion?: number;
}) {
  const afInfo = getAsignacionFamiliarForDate(params.fechaCese);
  const asignacionBase = params.hasAsignacionFamiliar ? afInfo.amount : 0;
  const remBase = Math.max(0, params.sueldoBase) + asignacionBase;
  const regime = LABOR_REGIME_FACTORS[params.regimen];

  const ceseDt = parseUtcDate(params.fechaCese);
  const ingresoDt = parseUtcDate(params.fechaIngreso);
  if (!ceseDt || !ingresoDt || ceseDt.getTime() < ingresoDt.getTime()) {
    return null;
  }

  const ceseYear = ceseDt.getUTCFullYear();
  const ceseMonth = ceseDt.getUTCMonth() + 1;

  // Periodo gratificación trunca (ene-jun o jul-dic)
  const gratiStartIso = ceseMonth <= 6 ? `${ceseYear}-01-01` : `${ceseYear}-07-01`;
  const effectiveGratiStart = params.fechaIngreso > gratiStartIso ? params.fechaIngreso : gratiStartIso;
  const grati = calculateGratificacion({
    sueldoBase: params.sueldoBase,
    hasAsignacionFamiliar: params.hasAsignacionFamiliar,
    regimen: params.regimen,
    hasEps: params.hasEps,
    startIso: effectiveGratiStart,
    endIso: params.fechaCese,
  });

  // Periodo CTS trunca (may-oct o nov-abr)
  let ctsStartIso: string;
  if (ceseMonth >= 5 && ceseMonth <= 10) {
    ctsStartIso = `${ceseYear}-05-01`;
  } else if (ceseMonth >= 11) {
    ctsStartIso = `${ceseYear}-11-01`;
  } else {
    ctsStartIso = `${ceseYear - 1}-11-01`;
  }
  const effectiveCtsStart = params.fechaIngreso > ctsStartIso ? params.fechaIngreso : ctsStartIso;
  const ctsPeriod = computeCalendarMonthsAndDays(effectiveCtsStart, params.fechaCese);
  const refGrati =
    params.ultimaGratificacion !== undefined && params.ultimaGratificacion > 0
      ? params.ultimaGratificacion
      : remBase * regime.gratiFactor;
  const cts = calculateCts({
    sueldoBase: params.sueldoBase,
    hasAsignacionFamiliar: params.hasAsignacionFamiliar,
    ultimaGratificacion: refGrati,
    regimen: params.regimen,
    meses: ctsPeriod.monthsAndDaysMonths,
    dias: ctsPeriod.extraDays,
    refDateIso: params.fechaCese,
  });

  // Vacaciones truncas desde último aniversario
  const vacPeriod = computeCalendarMonthsAndDays(params.fechaIngreso, params.fechaCese);
  const vacMesesTruncos = vacPeriod.monthsAndDaysMonths % 12;
  const vacDiasTruncos = vacPeriod.extraDays;
  const vacacionesTruncas =
    ((remBase / 12) * vacMesesTruncos + (remBase / 360) * vacDiasTruncos) * regime.vacFactor;
  const vacacionesPendientes =
    (remBase / 30) * Math.max(0, params.diasVacacionesPendientes ?? 0) * regime.vacFactor;

  // Remuneración pendiente: solo se suma si el usuario la confirma explícitamente como impaga
  const remuneracionPendienteAplicada = params.incluirRemuneracionPendiente
    ? Math.max(0, params.remuneracionPendienteImpaga)
    : 0;

  const totalBruto =
    cts.total + grati.total + vacacionesTruncas + vacacionesPendientes + remuneracionPendienteAplicada;

  return {
    rmvUsada: afInfo.rmv,
    asignacionFamiliarEnBase: asignacionBase,
    remuneracionComputableBase: remBase,
    ctsTrunca: cts.total,
    ctsPeriodoLabel: `${effectiveCtsStart} a ${params.fechaCese} (${ctsPeriod.monthsAndDaysMonths} m, ${ctsPeriod.extraDays} d)`,
    gratiTrunca: grati.gratificacion,
    bonoGrati: grati.bonificacion,
    gratiMeses: grati.mesesCompletos,
    vacacionesTruncas,
    vacacionesPendientes,
    vacPeriodoLabel: `${vacMesesTruncos} m, ${vacDiasTruncos} d`,
    remuneracionPendienteAplicada,
    totalBruto,
  };
}

/* ======================== 6. CONVERSOR DE UNIDADES ======================== */
export type UnitCategory = 'peso' | 'longitud' | 'volumen';

export interface UnitDef {
  key: string;
  name: string;
  short: string;
  toBase: number;
}

export const UNIT_CATEGORIES: Record<UnitCategory, { name: string; baseUnit: string; units: UnitDef[] }> = {
  peso: {
    name: 'Peso / Masa',
    baseUnit: 'kg',
    units: [
      { key: 'kg', name: 'Kilogramos (kg)', short: 'kg', toBase: 1 },
      { key: 'g', name: 'Gramos (g)', short: 'g', toBase: 0.001 },
      { key: 't', name: 'Toneladas métricas (t)', short: 't', toBase: 1000 },
      { key: 'lb', name: 'Libras (lb)', short: 'lb', toBase: 0.45359237 },
      { key: 'oz', name: 'Onzas (oz)', short: 'oz', toBase: 0.028349523125 },
    ],
  },
  longitud: {
    name: 'Longitud',
    baseUnit: 'm',
    units: [
      { key: 'm', name: 'Metros (m)', short: 'm', toBase: 1 },
      { key: 'cm', name: 'Centímetros (cm)', short: 'cm', toBase: 0.01 },
      { key: 'mm', name: 'Milímetros (mm)', short: 'mm', toBase: 0.001 },
      { key: 'km', name: 'Kilómetros (km)', short: 'km', toBase: 1000 },
      { key: 'in', name: 'Pulgadas (in)', short: 'in', toBase: 0.0254 },
      { key: 'ft', name: 'Pies (ft)', short: 'ft', toBase: 0.3048 },
      { key: 'yd', name: 'Yardas (yd)', short: 'yd', toBase: 0.9144 },
    ],
  },
  volumen: {
    name: 'Volumen',
    baseUnit: 'L',
    units: [
      { key: 'L', name: 'Litros (L)', short: 'L', toBase: 1 },
      { key: 'ml', name: 'Mililitros (mL)', short: 'mL', toBase: 0.001 },
      { key: 'gal_us', name: 'Galón US (EE. UU. — 3.78541 L)', short: 'gal US', toBase: 3.785411784 },
      { key: 'gal_imp', name: 'Galón Imperial (UK — 4.54609 L)', short: 'gal Imp', toBase: 4.54609 },
      { key: 'm3', name: 'Metros cúbicos (m³)', short: 'm³', toBase: 1000 },
    ],
  },
};

export function convertUnit(amount: number, fromKey: string, toKey: string): { ok: true; value: number; category: UnitCategory } | { ok: false; error: string } {
  if (!Number.isFinite(amount)) return { ok: false, error: 'Cantidad inválida.' };
  let fromCat: UnitCategory | null = null;
  let fromDef: UnitDef | undefined;
  let toDef: UnitDef | undefined;

  for (const cat of Object.keys(UNIT_CATEGORIES) as UnitCategory[]) {
    const foundFrom = UNIT_CATEGORIES[cat].units.find(u => u.key === fromKey);
    const foundTo = UNIT_CATEGORIES[cat].units.find(u => u.key === toKey);
    if (foundFrom) {
      fromCat = cat;
      fromDef = foundFrom;
    }
    if (foundTo && fromCat === cat) {
      toDef = foundTo;
    }
  }
  if (!fromDef || !toDef || !fromCat) {
    return { ok: false, error: 'Las unidades seleccionadas no pertenecen a la misma magnitud.' };
  }
  return { ok: true, value: (amount * fromDef.toBase) / toDef.toBase, category: fromCat };
}

/* ======================== 7. NÚMERO A LETRAS (PERÚ) ======================== */
export type CurrencyCode = 'PEN' | 'USD' | 'EUR';

const CURRENCY_LABELS: Record<CurrencyCode, { singular: string; plural: string }> = {
  PEN: { singular: 'SOL', plural: 'SOLES' },
  USD: { singular: 'DÓLAR AMERICANO', plural: 'DÓLARES AMERICANOS' },
  EUR: { singular: 'EURO', plural: 'EUROS' },
};

function unitsToWords(n: number): string {
  const words = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
  return words[n] ?? '';
}

function tensToWords(n: number): string {
  const specials: Record<number, string> = {
    10: 'DIEZ', 11: 'ONCE', 12: 'DOCE', 13: 'TRECE', 14: 'CATORCE', 15: 'QUINCE',
    16: 'DIECISÉIS', 17: 'DIECISIETE', 18: 'DIECIOCHO', 19: 'DIECINUEVE',
    20: 'VEINTE', 21: 'VEINTIÚN', 22: 'VEINTIDÓS', 23: 'VEINTITRÉS', 24: 'VEINTICUATRO',
    25: 'VEINTICINCO', 26: 'VEINTISÉIS', 27: 'VEINTISIETE', 28: 'VEINTIOCHO', 29: 'VEINTINUEVE',
  };
  if (n < 10) return unitsToWords(n);
  if (n < 30) return specials[n];
  const tens = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const t = Math.floor(n / 10);
  const u = n % 10;
  return u === 0 ? tens[t] : `${tens[t]} Y ${unitsToWords(u)}`;
}

function hundredsToWords(n: number): string {
  if (n === 100) return 'CIEN';
  const hundreds = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h === 0) return tensToWords(r);
  return r === 0 ? hundreds[h] : `${hundreds[h]} ${tensToWords(r)}`;
}

function integerToWords(n: number): string {
  if (n === 0) return 'CERO';
  const parts: string[] = [];

  const billions = Math.floor(n / 1_000_000_000);
  if (billions > 0) {
    parts.push(billions === 1 ? 'MIL' : `${integerToWords(billions)} MIL`);
  }
  const restAfterBillions = n % 1_000_000_000;
  const millions = Math.floor(restAfterBillions / 1_000_000);
  if (millions > 0) {
    if (millions === 1 && billions === 0) parts.push('UN MILLÓN');
    else parts.push(`${hundredsToWords(millions)} MILLONES`);
  }
  const restAfterMillions = restAfterBillions % 1_000_000;
  const thousands = Math.floor(restAfterMillions / 1000);
  if (thousands > 0) {
    parts.push(thousands === 1 ? 'MIL' : `${hundredsToWords(thousands)} MIL`);
  }
  const units = restAfterMillions % 1000;
  if (units > 0) {
    parts.push(hundredsToWords(units));
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function numberToWordsPE(amount: number, currency: CurrencyCode = 'PEN', includeSonPrefix = true): string {
  if (!Number.isFinite(amount)) return '';
  const negative = amount < 0;
  const abs = Math.abs(amount);
  const rounded = roundTo(abs, 2);
  const intPart = Math.floor(rounded);
  const decPart = Math.round((rounded - intPart) * 100);
  const decStr = String(decPart).padStart(2, '0');
  const words = integerToWords(intPart);
  const label = intPart === 1 ? CURRENCY_LABELS[currency].singular : CURRENCY_LABELS[currency].plural;
  const body = `${negative ? 'MENOS ' : ''}${words} CON ${decStr}/100 ${label}`;
  return includeSonPrefix ? `SON: ${body}` : body;
}
