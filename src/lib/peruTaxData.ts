// Base normativa verificada para Perú (sin inventar UIT futuras ni extrapolar tasas).
// Fecha de revisión: 2026-12-22.

export const TAX_DATA_REVIEWED_DATE = '2026-12-22';

export interface UitEntry {
  year: string;
  value: number;
  norma: string;
  verified: boolean;
}

export const UIT_HISTORY: Record<string, UitEntry> = {
  '2026': { year: '2026', value: 5500, norma: 'D.S. N.º 301-2025-EF', verified: true },
  '2025': { year: '2025', value: 5350, norma: 'D.S. N.º 260-2024-EF', verified: true },
  '2024': { year: '2024', value: 5150, norma: 'D.S. N.º 309-2023-EF', verified: true },
  '2023': { year: '2023', value: 4950, norma: 'D.S. N.º 309-2022-EF', verified: true },
  '2022': { year: '2022', value: 4600, norma: 'D.S. N.º 398-2021-EF', verified: true },
  '2021': { year: '2021', value: 4400, norma: 'D.S. N.º 392-2020-EF', verified: true },
};

export const UIT_2027_NOTE =
  'La UIT 2027 aún no cuenta con decreto supremo oficial verificado en esta versión (pendiente de publicación del MEF). No se proyecta un valor ficticio.';

export function getUitByYear(year: string | number): UitEntry {
  const key = String(year);
  return UIT_HISTORY[key] ?? UIT_HISTORY['2026'];
}

export interface RmvEntry {
  effectiveFrom: string; // YYYY-MM-DD
  amount: number;
  norma: string;
}

// Ordenado del más reciente al más antiguo
export const RMV_HISTORY: RmvEntry[] = [
  { effectiveFrom: '2026-10-01', amount: 1230, norma: 'D.S. N.º 015-2026-TR (1.er tramo)' },
  { effectiveFrom: '2025-01-01', amount: 1130, norma: 'D.S. N.º 006-2024-TR' },
  { effectiveFrom: '2022-05-01', amount: 1025, norma: 'D.S. N.º 003-2022-TR' },
  { effectiveFrom: '2018-04-01', amount: 930, norma: 'D.S. N.º 004-2018-TR' },
  { effectiveFrom: '2016-05-01', amount: 850, norma: 'D.S. N.º 005-2016-TR' },
];

export const RMV_2027_NOTE =
  'El D.S. N.º 015-2026-TR prevé un segundo tramo (S/ 1,300) sujeto a un nuevo decreto supremo en el primer semestre de 2027; no se aplica automáticamente hasta su vigencia oficial.';

export function getRmvForDate(dateIso?: string): RmvEntry {
  const target = dateIso && /^\d{4}-\d{2}-\d{2}$/.test(dateIso)
    ? dateIso
    : new Date().toISOString().slice(0, 10);
  for (const entry of RMV_HISTORY) {
    if (target >= entry.effectiveFrom) return entry;
  }
  return RMV_HISTORY[RMV_HISTORY.length - 1];
}

export function getAsignacionFamiliarForDate(dateIso?: string): { amount: number; rmv: RmvEntry } {
  const rmv = getRmvForDate(dateIso);
  return { amount: Number((rmv.amount * 0.1).toFixed(2)), rmv };
}

export interface TimEntry {
  effectiveFrom: string; // YYYY-MM-DD
  monthlyRate: number;   // decimal, ej. 0.009 = 0.90% mensual
  norma: string;
}

// Tasas de Interés Moratorio (TIM) en moneda nacional verificadas desde 2001-07-01
export const TIM_HISTORY: TimEntry[] = [
  { effectiveFrom: '2001-07-01', monthlyRate: 0.025, norma: 'R.S. N.º 077-2001/SUNAT' },
  { effectiveFrom: '2003-08-01', monthlyRate: 0.020, norma: 'R.S. N.º 144-2003/SUNAT' },
  { effectiveFrom: '2005-03-01', monthlyRate: 0.015, norma: 'R.S. N.º 028-2005/SUNAT' },
  { effectiveFrom: '2009-04-01', monthlyRate: 0.012, norma: 'R.S. N.º 053-2010/SUNAT' },
  { effectiveFrom: '2020-04-01', monthlyRate: 0.010, norma: 'R.S. N.º 066-2020/SUNAT' },
  { effectiveFrom: '2021-03-01', monthlyRate: 0.009, norma: 'R.S. N.º 044-2021/SUNAT' },
];

export interface SpotItem {
  code: string;
  label: string;
  pct: number;
  thresholdPen: number;
  ruleNote: string;
  effectiveNote: string;
  sourceUrl: string;
}

const SPOT_SOURCE = 'https://orientacion.sunat.gob.pe/tasas-del-sistema-de-detracciones';

// Catálogo SPOT SUNAT (001–099) con tasa, umbral referencial y salvedades.
// Permite simular cualquier monto sin bloquear por S/ 700.
export const DETRACCION_CATALOGO: SpotItem[] = [
  { code: '001', label: 'Azúcar y melaza de caña', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general referencial > S/ 700. Verifique excepciones del Anexo 1.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '002', label: 'Arroz (referencial SPOT / revise IVAP si aplica)', pct: 10, thresholdPen: 700, ruleNote: 'Verifique si la operación se encuentra sujeta al IVAP (tasa diferenciada) o Anexo 1.', effectiveNote: 'Revisar supuesto', sourceUrl: SPOT_SOURCE },
  { code: '003', label: 'Alcohol etílico', pct: 10, thresholdPen: 700, ruleNote: 'Operaciones sujetas al Anexo 1. Verifique importe mínimo y excepciones.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '004', label: 'Recursos hidrobiológicos', pct: 4, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700 (puede variar si el proveedor no está en lista o hay traslado especial).', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '005', label: 'Maíz amarillo duro', pct: 4, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '006', label: 'Algodón', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '007', label: 'Caña de azúcar', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '008', label: 'Madera', pct: 4, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '009', label: 'Arena y piedra', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '010', label: 'Residuos, subproductos, desechos, recortes y desperdicios', pct: 15, thresholdPen: 700, ruleNote: 'Aplica > S/ 700 o sin umbral si existe renuncia a la exoneración según norma vigente.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '011', label: 'Bienes gravados con el IGV, con renuncia a la exoneración', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '012', label: 'Intermediación laboral y tercerización', pct: 12, thresholdPen: 700, ruleNote: 'Servicios del Anexo 3; aplica normalmente cuando el importe supera S/ 700.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '013', label: 'Animales vivos', pct: 4, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '014', label: 'Carnes y despojos comestibles', pct: 4, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '015', label: 'Abonos, cueros y pieles de origen animal', pct: 4, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '016', label: 'Aceite de pescado', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '017', label: 'Harina, polvo y pellets de pescado y crustáceos', pct: 4, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '018', label: 'Embarcaciones pesqueras', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '019', label: 'Arrendamiento de bienes muebles e inmuebles', pct: 10, thresholdPen: 700, ruleNote: 'Servicios del Anexo 3; umbral general > S/ 700.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '020', label: 'Mantenimiento y reparación de bienes muebles', pct: 12, thresholdPen: 700, ruleNote: 'Servicios del Anexo 3; umbral general > S/ 700.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '021', label: 'Movimiento de carga', pct: 10, thresholdPen: 700, ruleNote: 'Servicios del Anexo 3; umbral general > S/ 700.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '022', label: 'Otros servicios empresariales', pct: 12, thresholdPen: 700, ruleNote: 'Servicios del Anexo 3; umbral general > S/ 700. Verifique actividades comprendidas en el código 022.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '023', label: 'Leche cruda entera', pct: 4, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '024', label: 'Comisión mercantil', pct: 10, thresholdPen: 700, ruleNote: 'Servicios del Anexo 3; umbral general > S/ 700.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '025', label: 'Fabricación de bienes por encargo', pct: 10, thresholdPen: 700, ruleNote: 'Servicios del Anexo 3; umbral general > S/ 700.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '026', label: 'Servicio de transporte de personas', pct: 10, thresholdPen: 700, ruleNote: 'Servicios del Anexo 3; umbral general > S/ 700.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '027', label: 'Servicio de transporte de bienes por vía terrestre', pct: 4, thresholdPen: 400, ruleNote: 'Regla específica: aplica cuando el importe o valor referencial supera S/ 400.00 (no S/ 700).', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '029', label: 'Algodón en rama sin desmotar', pct: 15, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '030', label: 'Contratos de construcción', pct: 4, thresholdPen: 700, ruleNote: 'Servicios del Anexo 3; umbral general > S/ 700.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '031', label: 'Oro gravado con el IGV', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '032', label: 'Paprika y otros frutos de los géneros capsicum o pimienta', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '033', label: 'Espárragos', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '034', label: 'Minerales metálicos no auríferos', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '035', label: 'Bienes exonerados del IGV', pct: 1.5, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Aplica a bienes exonerados comprendidos en Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '036', label: 'Oro y demás minerales metálicos exonerados del IGV', pct: 1.5, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '037', label: 'Demás servicios gravados con el IGV', pct: 12, thresholdPen: 700, ruleNote: 'Servicios del Anexo 3 no incluidos en otros códigos; umbral general > S/ 700.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '039', label: 'Minerales no metálicos', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '040', label: 'Bien inmueble gravado con IGV', pct: 4, thresholdPen: 0, ruleNote: 'Primera venta de inmueble gravada con IGV: no aplica el piso de S/ 700 del Anexo 3. Revise reglas específicas de base imponible.', effectiveNote: 'Sin piso S/ 700', sourceUrl: SPOT_SOURCE },
  { code: '041', label: 'Plomo', pct: 15, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '044', label: 'Servicio de beneficio de minerales metálicos gravado con el IGV', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 3.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '045', label: 'Minerales de oro y sus concentrados gravados con el IGV', pct: 10, thresholdPen: 700, ruleNote: 'Umbral general > S/ 700. Anexo 2.', effectiveNote: 'Vigente', sourceUrl: SPOT_SOURCE },
  { code: '099', label: 'Ley 30737 (fideicomiso / retención especial)', pct: 4, thresholdPen: 0, ruleNote: 'Supuesto especial regulado por Ley N.º 30737. Verifique aplicabilidad directa con su asesor.', effectiveNote: 'Régimen especial', sourceUrl: SPOT_SOURCE },
];

export interface CronogramaRow {
  periodo: string;
  ruc_0: string;
  ruc_1: string;
  ruc_2_3: string;
  ruc_4_5: string;
  ruc_6_7: string;
  ruc_8_9: string;
  buenos_contribuyentes: string;
}

export const CRONOGRAMAS_SUNAT: Record<string, CronogramaRow[]> = {
  '2025': [
    { periodo: 'Ene', ruc_0: '2025-02-17', ruc_1: '2025-02-18', ruc_2_3: '2025-02-19', ruc_4_5: '2025-02-20', ruc_6_7: '2025-02-21', ruc_8_9: '2025-02-24', buenos_contribuyentes: '2025-02-25' },
    { periodo: 'Feb', ruc_0: '2025-03-17', ruc_1: '2025-03-18', ruc_2_3: '2025-03-19', ruc_4_5: '2025-03-20', ruc_6_7: '2025-03-21', ruc_8_9: '2025-03-24', buenos_contribuyentes: '2025-03-25' },
    { periodo: 'Mar', ruc_0: '2025-04-15', ruc_1: '2025-04-16', ruc_2_3: '2025-04-21', ruc_4_5: '2025-04-22', ruc_6_7: '2025-04-23', ruc_8_9: '2025-04-24', buenos_contribuyentes: '2025-04-25' },
    { periodo: 'Abr', ruc_0: '2025-05-16', ruc_1: '2025-05-19', ruc_2_3: '2025-05-20', ruc_4_5: '2025-05-21', ruc_6_7: '2025-05-22', ruc_8_9: '2025-05-23', buenos_contribuyentes: '2025-05-26' },
    { periodo: 'May', ruc_0: '2025-06-16', ruc_1: '2025-06-17', ruc_2_3: '2025-06-18', ruc_4_5: '2025-06-19', ruc_6_7: '2025-06-20', ruc_8_9: '2025-06-23', buenos_contribuyentes: '2025-06-24' },
    { periodo: 'Jun', ruc_0: '2025-07-15', ruc_1: '2025-07-16', ruc_2_3: '2025-07-17', ruc_4_5: '2025-07-18', ruc_6_7: '2025-07-21', ruc_8_9: '2025-07-22', buenos_contribuyentes: '2025-07-24' },
    { periodo: 'Jul', ruc_0: '2025-08-18', ruc_1: '2025-08-19', ruc_2_3: '2025-08-20', ruc_4_5: '2025-08-21', ruc_6_7: '2025-08-22', ruc_8_9: '2025-08-25', buenos_contribuyentes: '2025-08-26' },
    { periodo: 'Ago', ruc_0: '2025-09-15', ruc_1: '2025-09-16', ruc_2_3: '2025-09-17', ruc_4_5: '2025-09-18', ruc_6_7: '2025-09-19', ruc_8_9: '2025-09-22', buenos_contribuyentes: '2025-09-23' },
    { periodo: 'Set', ruc_0: '2025-10-16', ruc_1: '2025-10-17', ruc_2_3: '2025-10-20', ruc_4_5: '2025-10-21', ruc_6_7: '2025-10-22', ruc_8_9: '2025-10-23', buenos_contribuyentes: '2025-10-24' },
    { periodo: 'Oct', ruc_0: '2025-11-17', ruc_1: '2025-11-18', ruc_2_3: '2025-11-19', ruc_4_5: '2025-11-20', ruc_6_7: '2025-11-21', ruc_8_9: '2025-11-24', buenos_contribuyentes: '2025-11-25' },
    { periodo: 'Nov', ruc_0: '2025-12-17', ruc_1: '2025-12-18', ruc_2_3: '2025-12-19', ruc_4_5: '2025-12-22', ruc_6_7: '2025-12-23', ruc_8_9: '2025-12-24', buenos_contribuyentes: '2025-12-26' },
    { periodo: 'Dic', ruc_0: '2026-01-16', ruc_1: '2026-01-19', ruc_2_3: '2026-01-20', ruc_4_5: '2026-01-21', ruc_6_7: '2026-01-22', ruc_8_9: '2026-01-23', buenos_contribuyentes: '2026-01-26' },
  ],
  '2026': [
    { periodo: 'Ene', ruc_0: '2026-02-16', ruc_1: '2026-02-17', ruc_2_3: '2026-02-18', ruc_4_5: '2026-02-19', ruc_6_7: '2026-02-20', ruc_8_9: '2026-02-23', buenos_contribuyentes: '2026-02-24' },
    { periodo: 'Feb', ruc_0: '2026-03-16', ruc_1: '2026-03-17', ruc_2_3: '2026-03-18', ruc_4_5: '2026-03-19', ruc_6_7: '2026-03-20', ruc_8_9: '2026-03-23', buenos_contribuyentes: '2026-03-24' },
    { periodo: 'Mar', ruc_0: '2026-04-17', ruc_1: '2026-04-20', ruc_2_3: '2026-04-21', ruc_4_5: '2026-04-22', ruc_6_7: '2026-04-23', ruc_8_9: '2026-04-24', buenos_contribuyentes: '2026-04-27' },
    { periodo: 'Abr', ruc_0: '2026-05-18', ruc_1: '2026-05-19', ruc_2_3: '2026-05-20', ruc_4_5: '2026-05-21', ruc_6_7: '2026-05-22', ruc_8_9: '2026-05-25', buenos_contribuyentes: '2026-05-26' },
    { periodo: 'May', ruc_0: '2026-06-15', ruc_1: '2026-06-16', ruc_2_3: '2026-06-17', ruc_4_5: '2026-06-18', ruc_6_7: '2026-06-19', ruc_8_9: '2026-06-22', buenos_contribuyentes: '2026-06-23' },
    { periodo: 'Jun', ruc_0: '2026-07-15', ruc_1: '2026-07-16', ruc_2_3: '2026-07-17', ruc_4_5: '2026-07-20', ruc_6_7: '2026-07-21', ruc_8_9: '2026-07-22', buenos_contribuyentes: '2026-07-24' },
    { periodo: 'Jul', ruc_0: '2026-08-18', ruc_1: '2026-08-19', ruc_2_3: '2026-08-20', ruc_4_5: '2026-08-21', ruc_6_7: '2026-08-24', ruc_8_9: '2026-08-25', buenos_contribuyentes: '2026-08-26' },
    { periodo: 'Ago', ruc_0: '2026-09-15', ruc_1: '2026-09-16', ruc_2_3: '2026-09-17', ruc_4_5: '2026-09-18', ruc_6_7: '2026-09-21', ruc_8_9: '2026-09-22', buenos_contribuyentes: '2026-09-23' },
    { periodo: 'Set', ruc_0: '2026-10-16', ruc_1: '2026-10-19', ruc_2_3: '2026-10-20', ruc_4_5: '2026-10-21', ruc_6_7: '2026-10-22', ruc_8_9: '2026-10-23', buenos_contribuyentes: '2026-10-26' },
    { periodo: 'Oct', ruc_0: '2026-11-16', ruc_1: '2026-11-17', ruc_2_3: '2026-11-18', ruc_4_5: '2026-11-19', ruc_6_7: '2026-11-20', ruc_8_9: '2026-11-23', buenos_contribuyentes: '2026-11-24' },
    { periodo: 'Nov', ruc_0: '2026-12-17', ruc_1: '2026-12-18', ruc_2_3: '2026-12-21', ruc_4_5: '2026-12-22', ruc_6_7: '2026-12-23', ruc_8_9: '2026-12-24', buenos_contribuyentes: '2026-12-28' },
    { periodo: 'Dic', ruc_0: '2027-01-18', ruc_1: '2027-01-19', ruc_2_3: '2027-01-20', ruc_4_5: '2027-01-21', ruc_6_7: '2027-01-22', ruc_8_9: '2027-01-25', buenos_contribuyentes: '2027-01-26' },
  ],
  '2027': [
    { periodo: 'Ene', ruc_0: '2027-02-15', ruc_1: '2027-02-16', ruc_2_3: '2027-02-17', ruc_4_5: '2027-02-18', ruc_6_7: '2027-02-19', ruc_8_9: '2027-02-22', buenos_contribuyentes: '2027-02-23' },
    { periodo: 'Feb', ruc_0: '2027-03-15', ruc_1: '2027-03-16', ruc_2_3: '2027-03-17', ruc_4_5: '2027-03-18', ruc_6_7: '2027-03-19', ruc_8_9: '2027-03-22', buenos_contribuyentes: '2027-03-23' },
    { periodo: 'Mar', ruc_0: '2027-04-15', ruc_1: '2027-04-16', ruc_2_3: '2027-04-19', ruc_4_5: '2027-04-20', ruc_6_7: '2027-04-21', ruc_8_9: '2027-04-22', buenos_contribuyentes: '2027-04-23' },
    { periodo: 'Abr', ruc_0: '2027-05-14', ruc_1: '2027-05-17', ruc_2_3: '2027-05-18', ruc_4_5: '2027-05-19', ruc_6_7: '2027-05-20', ruc_8_9: '2027-05-21', buenos_contribuyentes: '2027-05-24' },
    { periodo: 'May', ruc_0: '2027-06-15', ruc_1: '2027-06-16', ruc_2_3: '2027-06-17', ruc_4_5: '2027-06-18', ruc_6_7: '2027-06-21', ruc_8_9: '2027-06-22', buenos_contribuyentes: '2027-06-23' },
    { periodo: 'Jun', ruc_0: '2027-07-15', ruc_1: '2027-07-16', ruc_2_3: '2027-07-19', ruc_4_5: '2027-07-20', ruc_6_7: '2027-07-21', ruc_8_9: '2027-07-22', buenos_contribuyentes: '2027-07-23' },
    { periodo: 'Jul', ruc_0: '2027-08-16', ruc_1: '2027-08-17', ruc_2_3: '2027-08-18', ruc_4_5: '2027-08-19', ruc_6_7: '2027-08-20', ruc_8_9: '2027-08-23', buenos_contribuyentes: '2027-08-24' },
    { periodo: 'Ago', ruc_0: '2027-09-15', ruc_1: '2027-09-16', ruc_2_3: '2027-09-17', ruc_4_5: '2027-09-20', ruc_6_7: '2027-09-21', ruc_8_9: '2027-09-22', buenos_contribuyentes: '2027-09-23' },
    { periodo: 'Set', ruc_0: '2027-10-15', ruc_1: '2027-10-18', ruc_2_3: '2027-10-19', ruc_4_5: '2027-10-20', ruc_6_7: '2027-10-21', ruc_8_9: '2027-10-22', buenos_contribuyentes: '2027-10-25' },
    { periodo: 'Oct', ruc_0: '2027-11-15', ruc_1: '2027-11-16', ruc_2_3: '2027-11-17', ruc_4_5: '2027-11-18', ruc_6_7: '2027-11-19', ruc_8_9: '2027-11-22', buenos_contribuyentes: '2027-11-23' },
    { periodo: 'Nov', ruc_0: '2027-12-15', ruc_1: '2027-12-16', ruc_2_3: '2027-12-17', ruc_4_5: '2027-12-20', ruc_6_7: '2027-12-21', ruc_8_9: '2027-12-22', buenos_contribuyentes: '2027-12-23' },
    { periodo: 'Dic', ruc_0: '2028-01-17', ruc_1: '2028-01-18', ruc_2_3: '2028-01-19', ruc_4_5: '2028-01-20', ruc_6_7: '2028-01-21', ruc_8_9: '2028-01-24', buenos_contribuyentes: '2028-01-25' },
  ],
};

export const UBIGEO_DEPT: Record<string, string> = {
  '01': 'Amazonas', '02': 'Áncash', '03': 'Apurímac', '04': 'Arequipa', '05': 'Ayacucho',
  '06': 'Cajamarca', '07': 'Callao', '08': 'Cusco', '09': 'Huancavelica', '10': 'Huánuco',
  '11': 'Ica', '12': 'Junín', '13': 'La Libertad', '14': 'Lambayeque', '15': 'Lima',
  '16': 'Loreto', '17': 'Madre de Dios', '18': 'Moquegua', '19': 'Pasco', '20': 'Piura',
  '21': 'Puno', '22': 'San Martín', '23': 'Tacna', '24': 'Tumbes', '25': 'Ucayali',
};

export const INEI_LIMA_METRO_DISTRITOS: Record<string, string> = {
  '150101': 'Lima', '150102': 'Ancón', '150103': 'Ate', '150104': 'Barranco',
  '150105': 'Breña', '150106': 'Carabayllo', '150107': 'Chaclacayo', '150108': 'Chorrillos',
  '150109': 'Cieneguilla', '150110': 'Comas', '150111': 'El Agustino', '150112': 'Independencia',
  '150113': 'Jesús María', '150114': 'La Molina', '150115': 'La Victoria', '150116': 'Lince',
  '150117': 'Los Olivos', '150118': 'Lurigancho', '150119': 'Lurín', '150120': 'Magdalena del Mar',
  '150121': 'Pueblo Libre', '150122': 'Miraflores', '150123': 'Pachacámac', '150124': 'Pucusana',
  '150125': 'Puente Piedra', '150126': 'Punta Hermosa', '150127': 'Punta Negra', '150128': 'Rímac',
  '150129': 'San Bartolo', '150130': 'San Borja', '150131': 'San Isidro', '150132': 'San Juan de Lurigancho',
  '150133': 'San Juan de Miraflores', '150134': 'San Luis', '150135': 'San Martín de Porres',
  '150136': 'San Miguel', '150137': 'Santa Anita', '150138': 'Santa María del Mar', '150139': 'Santa Rosa',
  '150140': 'Santiago de Surco', '150141': 'Surquillo', '150142': 'Villa El Salvador',
  '150143': 'Villa María del Triunfo',
};

export const INEI_CALLAO_DISTRITOS: Record<string, string> = {
  '070101': 'Callao', '070102': 'Bellavista', '070103': 'Carmen de la Legua Reynoso',
  '070104': 'La Perla', '070105': 'La Punta', '070106': 'Ventanilla', '070107': 'Mi Perú',
};

export function resolveDepartamentoFromUbigeo(ubigeo?: string): string {
  const clean = String(ubigeo ?? '').replace(/\D/g, '');
  if (clean.length < 2) return '';
  return UBIGEO_DEPT[clean.slice(0, 2)] ?? '';
}

export function resolveUbicacionFromUbigeo(
  ubigeoRaw?: string,
  extra?: { departamento?: string; provincia?: string; distrito?: string }
): { ubigeo: string; departamento: string; provincia: string; distrito: string; label: string } {
  const ubigeo = String(ubigeoRaw ?? '').replace(/\D/g, '');
  let departamento = String(extra?.departamento ?? '').trim();
  let provincia = String(extra?.provincia ?? '').trim();
  let distrito = String(extra?.distrito ?? '').trim();

  if (ubigeo.length === 6) {
    if (!departamento && UBIGEO_DEPT[ubigeo.slice(0, 2)]) {
      departamento = UBIGEO_DEPT[ubigeo.slice(0, 2)];
    }
    if (ubigeo.startsWith('1501')) {
      if (!provincia) provincia = 'Lima';
      if (!distrito && INEI_LIMA_METRO_DISTRITOS[ubigeo]) distrito = INEI_LIMA_METRO_DISTRITOS[ubigeo];
    } else if (ubigeo.startsWith('0701')) {
      if (!provincia) provincia = 'Callao';
      if (!distrito && INEI_CALLAO_DISTRITOS[ubigeo]) distrito = INEI_CALLAO_DISTRITOS[ubigeo];
    }
  } else if (ubigeo.length >= 2 && !departamento && UBIGEO_DEPT[ubigeo.slice(0, 2)]) {
    departamento = UBIGEO_DEPT[ubigeo.slice(0, 2)];
  }

  const label = [departamento, provincia, distrito].filter(Boolean).join(' / ');
  return { ubigeo, departamento, provincia, distrito, label };
}

export const STABLE_PUBLIC_QUICK_LINKS = [
  { id: 'sunat-portal', title: 'Portal Institucional SUNAT', url: 'https://www.sunat.gob.pe/', category: 'SUNAT', description: 'Portal principal de la Superintendencia Nacional de Aduanas y de Administración Tributaria.' },
  { id: 'sunat-sol', title: 'SUNAT Operaciones en Línea (SOL)', url: 'https://www.sunat.gob.pe/sol.html', category: 'SUNAT', description: 'Acceso a Clave SOL para trámites, declaraciones y consultas.' },
  { id: 'sunat-consulta-ruc', title: 'Consulta RUC Oficial', url: 'https://e-consultaruc.sunat.gob.pe/cl-ti-itmrconsruc/FrameCriterioBusquedaWeb.jsp', category: 'SUNAT', description: 'Verificación pública directa de RUC en SUNAT.' },
  { id: 'sunat-consulta-cpe', title: 'Consulta de Validez de CPE', url: 'https://ww1.sunat.gob.pe/ol-ti-itconsvalicpe/ConsValiCpe.htm', category: 'SUNAT', description: 'Consulta oficial de comprobantes de pago electrónicos.' },
  { id: 'sunat-ssco', title: 'Relación de SSCO', url: 'https://www.sunat.gob.pe/padronesnotificaciones/ssco/', category: 'SUNAT', description: 'Padrón oficial de Sujetos Sin Capacidad Operativa.' },
  { id: 'sunat-tc', title: 'Tipo de Cambio Oficial', url: 'https://e-consulta.sunat.gob.pe/cl-at-ittipcam/tcS01Alias', category: 'SUNAT', description: 'Consulta oficial del tipo de cambio tributario.' },
  { id: 'sunat-cronograma', title: 'Cronograma de Obligaciones', url: 'https://orientacion.sunat.gob.pe/cronograma-de-obligaciones-mensuales', category: 'SUNAT', description: 'Fechas vigentes de obligaciones mensuales y libros electrónicos.' },
  { id: 'bn-detracciones', title: 'Banco de la Nación - Pagos', url: 'https://www.bn.com.pe/', category: 'Bancos', description: 'Portal oficial para operaciones de detracciones y tributos.' },
  { id: 'mtpe-portal', title: 'MTPE - Ministerio de Trabajo', url: 'https://www.gob.pe/mtpe', category: 'Laboral', description: 'Normativa laboral, RMV y derechos de trabajadores.' },
  { id: 'mef-portal', title: 'MEF - Ministerio de Economía', url: 'https://www.gob.pe/mef', category: 'Normativa', description: 'Decretos supremos, UIT y marco fiscal peruano.' },
  { id: 'elperuano', title: 'Diario Oficial El Peruano', url: 'https://busquedas.elperuano.pe/', category: 'Normativa', description: 'Consulta de normas legales publicadas diariamente.' },
  { id: 'ebiluz-web', title: 'Estudio BILUZ (ebiluz.com)', url: 'https://ebiluz.com/', category: 'BILUZ', description: 'Guías tributarias y contacto del estudio contable BILUZ.' },
];
