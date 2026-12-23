// Fuente única de verdad para portada + 21 herramientas BILUZ Web Tools.
// Cada ruta App Router, metadato SEO, sitemap, menú, buscador y guía de ajustes consume este catálogo.

export type ToolCategory =
  | 'Tributario y SUNAT'
  | 'Consultas en línea'
  | 'Laboral y Planilla'
  | 'Contabilidad y Finanzas'
  | 'Utilidades';

export type ToolIconName =
  | 'FileSpreadsheet'
  | 'Percent'
  | 'SearchCheck'
  | 'FileCheck2'
  | 'ArrowLeftRight'
  | 'Wallet'
  | 'CalendarClock'
  | 'ShieldAlert'
  | 'Clock'
  | 'AreaChart'
  | 'Briefcase'
  | 'Landmark'
  | 'Gift'
  | 'Plane'
  | 'Calculator'
  | 'BookCopy'
  | 'SpellCheck'
  | 'Ruler'
  | 'Link'
  | 'TrendingUp'
  | 'DollarSign';

export interface CatalogTool {
  id: string;
  legacyIds?: string[];
  slug: string;
  name: string;
  shortName: string;
  category: ToolCategory;
  iconName: ToolIconName;
  priority?: boolean;
  isNew?: boolean;
  hasExternalApi?: boolean;
  quotaNote?: string;
  shortDescription: string;
  seoTitle: string;
  metaDescription: string;
  h1: string;
  searchIntent: string;
  searchKeywords: string[];
  introParagraph: string;
  exampleTitle: string;
  exampleLines: string[];
  limits: string[];
  reviewedDate: string;
  reviewer: string;
  officialSourceLabel: string;
  officialSourceUrl: string;
  relatedIds: string[];
}

export const SITE_URL = 'https://tools.ebiluz.com';
export const SITE_NAME = 'BILUZ Herramientas Contables';
export const DEFAULT_REVIEWER = 'Equipo Técnico BILUZ';
export const DEFAULT_REVIEW_DATE = '2026-12-22';

export const TOOL_CATEGORIES: ToolCategory[] = [
  'Tributario y SUNAT',
  'Consultas en línea',
  'Laboral y Planilla',
  'Contabilidad y Finanzas',
  'Utilidades',
];

export const CATALOGO_HERRAMIENTAS: CatalogTool[] = [
  {
    id: 'igv',
    slug: 'calculadora-igv',
    name: 'Calculadora IGV Perú',
    shortName: 'IGV',
    category: 'Tributario y SUNAT',
    iconName: 'Percent',
    priority: true,
    shortDescription: 'Desglosa o agrega IGV (18% o 10.5% según supuesto legal vigente) con precio unitario y decimales.',
    seoTitle: 'Calculadora IGV Perú (18% y 10.5%) — Sacar Base e Impuesto | BILUZ',
    metaDescription: 'Calcula el IGV en Perú gratis: saca base imponible desde un total con IGV o suma IGV a una base. Incluye ejemplo de S/ 118, tasa 10.5% referencial y precio unitario.',
    h1: 'Calculadora IGV Perú: saca base imponible, impuesto y total',
    searchIntent: 'calcular igv peru / sacar igv de un total',
    searchKeywords: ['igv', 'impuesto general a las ventas', 'base imponible', 'sacar igv', '18%', '10.5%', 'mype', 'restaurantes', 'factura', 'boleta'],
    introParagraph: 'Herramienta gratuita que se ejecuta en tu navegador sin registro. Permite ingresar el monto total (con IGV incluido), la base imponible (sin IGV) o el propio importe del IGV para obtener el desglose exacto con redondeo configurable.',
    exampleTitle: 'Ejemplo práctico: cómo sacar el IGV de S/ 118.00 (tasa general 18%)',
    exampleLines: [
      'Total con IGV: S/ 118.00',
      'Fórmula de base imponible: S/ 118.00 ÷ 1.18 = S/ 100.00',
      'Fórmula de IGV (18%): S/ 118.00 − S/ 100.00 = S/ 18.00',
      'Si el comprobante incluye 5 unidades, el valor unitario sin IGV es S/ 20.00.',
    ],
    limits: [
      'La tasa general vigente en Perú es 18% (16% IGV + 2% IPM, según régimen aplicable).',
      'El atajo de 10.5% corresponde solo a restaurantes y hoteles MYPE que cumplen los requisitos de la Ley N.º 31556 / Ley N.º 32219 (IGV 8% + IPM 2.5% en 2026; cambia a 15% en 2027). Excluye catering y concesionarios.',
      'No sustituye la revisión de operaciones exoneradas, inafectas ni percepción/detracción.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Orientación IGV y tasa especial MYPE',
    officialSourceUrl: 'https://orientacion.sunat.gob.pe/impuesto-general-las-ventas-igv',
    relatedIds: ['sire', 'detracciones', 'validador-cpe', 'conversor'],
  },
  {
    id: 'sire',
    slug: 'analizador-sire',
    name: 'Analizador SIRE SUNAT',
    shortName: 'SIRE',
    category: 'Tributario y SUNAT',
    iconName: 'FileSpreadsheet',
    priority: true,
    shortDescription: 'Analiza archivos RVIE/RCE, detecta desfases y duplicados, y cruza el resumen con tu PDT 621 en el navegador.',
    seoTitle: 'Analizador SIRE SUNAT (RVIE y RCE) + Preliquidación PDT 621 | BILUZ',
    metaDescription: 'Procesa archivos TXT, CSV o ZIP de propuestas SIRE (compras y ventas) en tu navegador. Detecta duplicados, correlativos faltantes y concilia con tu PDT 621 anterior.',
    h1: 'Analizador SIRE SUNAT: revisa compras, ventas y cruce PDT 621',
    searchIntent: 'analizador sire sunat / revisar rvie rce excel',
    searchKeywords: ['sire', 'rvie', 'rce', 'propuesta sunat', 'pdt 621', 'declara facil', 'compras', 'ventas', 'credito fiscal', 'excel', 'txt', 'csv'],
    introParagraph: 'Tus archivos SIRE se procesan localmente en tu navegador (no se suben a servidores externos). Reconstruye filas desplazadas, identifica comprobantes duplicados, alerta saltos de correlativo y concilia filas leídas, procesadas y rechazadas antes de exportar a Excel.',
    exampleTitle: 'Qué archivo descargar desde SUNAT y cómo leer el resultado',
    exampleLines: [
      'En SUNAT SOL → SIRE → Exportar propuesta del periodo en formato TXT o CSV (RCE compras / RVIE ventas).',
      'Carga uno o varios archivos simultáneamente para obtener totales generales separados de los totales filtrados.',
      'En el cruce PDT 621 (opcional), importa el PDF anterior o ingresa los saldos confirmados del mismo RUC y periodo.',
      'Cada diferencia refleja la conciliación matemática de débito y crédito fiscal según comprobantes sustentados.',
    ],
    limits: [
      'En PDF escaneados o con formato alterado, el lector ofrece captura manual campo por campo sin convertir vacíos en cero.',
      'Verifica siempre casillas 301 y 312 según la versión vigente del Formulario Virtual 621.',
      'Los archivos permanecen en memoria por defecto; solo se guardan en el navegador si activas la opción explícita.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Sistema Integrado de Registros Electrónicos (SIRE)',
    officialSourceUrl: 'https://cpe.sunat.gob.pe/aliados/sire',
    relatedIds: ['consulta-ruc-ssco', 'validador-cpe', 'igv', 'vencimientos'],
  },
  {
    id: 'consulta-ruc-ssco',
    slug: 'consulta-ruc-ssco',
    name: 'Consulta RUC y Alerta SSCO',
    shortName: 'RUC/SSCO',
    category: 'Consultas en línea',
    iconName: 'SearchCheck',
    priority: true,
    isNew: true,
    hasExternalApi: true,
    quotaNote: '100 consultas RUC/mes por IP en el plan gratuito (bolsa separada de CPE).',
    shortDescription: 'Ficha RUC individual o masiva con estado, condición, ubigeo y verificación contra el padrón SSCO SUNAT.',
    seoTitle: 'Consulta RUC SUNAT y Alerta SSCO (Individual y Masiva) | BILUZ',
    metaDescription: 'Consulta estado, condición de domicilio, ubigeo y alerta de Sujeto Sin Capacidad Operativa (SSCO) por RUC individual, pegado, Excel/CSV o auditoría SIRE.',
    h1: 'Consulta RUC SUNAT y alerta de padrón SSCO',
    searchIntent: 'consulta ruc sunat ssco / verificar proveedores ssco',
    searchKeywords: ['ruc', 'ssco', 'sujeto sin capacidad operativa', 'estado', 'habido', 'no habido', 'activo', 'baja', 'ubigeo', 'masiva', 'proveedores'],
    introParagraph: 'Revisa el estado tributario, condición de domicilio fiscal, ubigeo y coincidencia con la relación oficial de Sujetos Sin Capacidad Operativa (SSCO). Antes de consultar datos externos se muestra qué campos se envían y el saldo mensual disponible.',
    exampleTitle: 'Diferencia entre Estado, Condición y Alerta SSCO',
    exampleLines: [
      'Estado: situación administrativa del RUC (ej. ACTIVO, SUSPENSIÓN TEMPORAL, BAJA DE OFICIO).',
      'Condición: ubicación verificada del domicilio fiscal (HABIDO, NO HABIDO, PENDIENTE).',
      'Alerta SSCO: coincidencia con el padrón de resoluciones firmes publicadas por SUNAT (afecta crédito fiscal/gasto).',
      'Si el padrón oficial no puede descargarse, la herramienta indica "Sin verificar" (nunca "Sin coincidencias").',
    ],
    limits: [
      'La bolsa gratuita del servicio externo es de 100 consultas RUC mensuales por IP (separada de las 100 validaciones CPE).',
      'No se deduce automáticamente un DNI desde todo RUC 10 por seguridad y exactitud documental.',
      'El padrón SSCO depende de la publicación oficial de SUNAT; revisa siempre la fecha del archivo reportada en pantalla.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Padrón de Sujetos Sin Capacidad Operativa (SSCO)',
    officialSourceUrl: 'https://www.sunat.gob.pe/padronesnotificaciones/ssco/',
    relatedIds: ['validador-cpe', 'sire', 'detracciones', 'accesos'],
  },
  {
    id: 'validador-cpe',
    slug: 'validador-cpe',
    name: 'Validador CPE SUNAT',
    shortName: 'CPE',
    category: 'Consultas en línea',
    iconName: 'FileCheck2',
    priority: true,
    isNew: true,
    hasExternalApi: true,
    quotaNote: '100 validaciones CPE/mes por IP en el plan gratuito (bolsa separada de RUC). Lotes de hasta 50.',
    shortDescription: 'Valida facturas, boletas y notas de crédito desde formulario manual, XML UBL o PDF (con vista previa).',
    seoTitle: 'Validador CPE SUNAT Gratis — Manual, XML UBL y PDF | BILUZ',
    metaDescription: 'Verifica la validez de comprobantes de pago electrónicos (CPE) ante SUNAT ingresando datos manualmente, subiendo XML UBL o leyendo PDF con revisión previa.',
    h1: 'Validador CPE SUNAT: manual, XML UBL y lectura de PDF',
    searchIntent: 'validar cpe sunat / verificar factura electronica xml pdf',
    searchKeywords: ['cpe', 'validador', 'factura electronica', 'boleta', 'nota de credito', 'xml', 'ubl', 'pdf', 'aceptado', 'anulado', 'sunat'],
    introParagraph: 'Extrae localmente los campos clave desde XML UBL o PDF (mediante pdfjs-dist cargado bajo demanda) y permite revisar cada valor antes de enviarlo al servicio de validación CPE. Deduplica por comprobante completo y procesa lotes de hasta 50 registros con cancelación y reintento solo de errores.',
    exampleTitle: 'Campos requeridos y cómo interpretar cada respuesta',
    exampleLines: [
      'Campos enviados: RUC emisor, tipo de comprobante (01, 03, 07, 08, etc.), serie, número, fecha de emisión e importe total.',
      'ACEPTADO / VÁLIDO: comprobante confirmado por SUNAT.',
      'NO EXISTE / ANULADO / RECHAZADO: revisar emisión, serie/número o estado con el proveedor.',
      'PENDIENTE / SIN RESPUESTA: falla temporal o límite de cuota; nunca se marca como válido.',
    ],
    limits: [
      'Cuota gratuita: 100 validaciones CPE mensuales por IP (separada de la bolsa RUC), sujeto al contrato real del servicio.',
      'Lotes limitados a 50 comprobantes por ejecución.',
      'Para PDFs escaneados o con texto incierto, utiliza la edición manual antes de validar.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Consulta de Validez de Comprobantes (CPE)',
    officialSourceUrl: 'https://ww1.sunat.gob.pe/ol-ti-itconsvalicpe/ConsValiCpe.htm',
    relatedIds: ['consulta-ruc-ssco', 'sire', 'igv', 'detracciones'],
  },
  {
    id: 'tipo-cambio',
    slug: 'tipo-de-cambio',
    name: 'Tipo de Cambio SUNAT Hoy',
    shortName: 'T.C.',
    category: 'Consultas en línea',
    iconName: 'ArrowLeftRight',
    isNew: true,
    shortDescription: 'Consulta la última cotización oficial de compra y venta de SUNAT y convierte montos USD/PEN al instante.',
    seoTitle: 'Tipo de Cambio SUNAT Hoy — Compra, Venta y Conversor | BILUZ',
    metaDescription: 'Consulta el último tipo de cambio publicado por SUNAT (compra y venta), fecha de publicación, hora de consulta en Lima y conversor directo entre soles y dólares.',
    h1: 'Tipo de Cambio SUNAT: última cotización compra y venta',
    searchIntent: 'tipo de cambio sunat hoy compra venta',
    searchKeywords: ['tipo de cambio', 'dolar', 'sunat', 'compra', 'venta', 'usd', 'pen', 'soles', 'cotizacion'],
    introParagraph: 'Consulta la última cotización pública difundida por SUNAT a través de una ruta segura del servidor de BILUZ, mostrando compra, venta, fecha de publicación oficial y hora de consulta en horario de Lima.',
    exampleTitle: 'Cómo aplicar el tipo de cambio en tu operación',
    exampleLines: [
      'Tipo de cambio compra: referencia habitual para registrar ingresos/activos en moneda extranjera según norma aplicable.',
      'Tipo de cambio venta: referencia habitual para IGV en facturas en dólares y pasivos.',
      'Ejemplo: US$ 1,000.00 × T.C. venta referencial 3.481 = S/ 3,481.00 (valor ilustrativo).',
    ],
    limits: [
      'El archivo TXT público de SUNAT entrega únicamente la última cotización disponible; no sirve como histórico.',
      'Si el servicio de SUNAT no responde, se muestra un aviso de indisponibilidad sin inventar cifras.',
      'Verifica siempre el tipo de cambio de cierre o publicación aplicable al día exacto del comprobante.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Consulta Oficial de Tipo de Cambio',
    officialSourceUrl: 'https://e-consulta.sunat.gob.pe/cl-at-ittipcam/tcS01Alias',
    relatedIds: ['igv', 'validador-cpe', 'conversor', 'accesos'],
  },
  {
    id: 'detracciones',
    slug: 'calculadora-detracciones',
    name: 'Calculadora de Detracciones SPOT',
    shortName: 'Detracciones',
    category: 'Tributario y SUNAT',
    iconName: 'Wallet',
    shortDescription: 'Simula cualquier monto con el catálogo oficial SPOT (001–099), tasas y alertas según umbral específico.',
    seoTitle: 'Calculadora de Detracciones SUNAT (SPOT 2026) — Catálogo 001–099 | BILUZ',
    metaDescription: 'Calcula detracciones SPOT de SUNAT por código de bien o servicio (001–099). Permite simular cualquier monto y avisa según el umbral aplicable (ej. S/ 400 o S/ 700).',
    h1: 'Calculadora de Detracciones SPOT SUNAT por código y umbral',
    searchIntent: 'calculadora detracciones sunat spot',
    searchKeywords: ['detraccion', 'detracciones', 'spot', 'banco de la nacion', '4%', '10%', '12%', '15%', 'transporte', 'servicios', 'anexo 3', '027', '037'],
    introParagraph: 'Incluye el catálogo oficial de bienes y servicios sujetos al SPOT (códigos 001 al 099). Permite simular cualquier importe sin bloquear artificialmente por S/ 700, alertando cuando el monto está debajo, igual o por encima del umbral específico del código.',
    exampleTitle: 'Ejemplo: servicio empresarial (código 022, 12%) e importe neto',
    exampleLines: [
      'Total comprobante: S/ 1,000.00 (supera umbral general de S/ 700.00).',
      'Detracción (12%): S/ 120.00 (redondeo al sol entero SUNAT al depositar en BN: S/ 120).',
      'Neto a pagar al proveedor: S/ 1,000.00 − S/ 120.00 = S/ 880.00.',
      'Para transporte de carga terrestre (027, 4%), el umbral específico es > S/ 400.00.',
    ],
    limits: [
      'Verifica excepciones por operación, valor referencial de transporte, bienes exonerados e IVAP (código 002).',
      'La calculadora no sustituye el análisis de si la operación está efectivamente sujeta al SPOT.',
      'El depósito en el Banco de la Nación se realiza en soles sin céntimos (redondeo tributario estándar).',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Tasas del Sistema de Detracciones (SPOT)',
    officialSourceUrl: 'https://orientacion.sunat.gob.pe/tasas-del-sistema-de-detracciones',
    relatedIds: ['igv', 'asientos', 'validador-cpe', 'consulta-ruc-ssco'],
  },
  {
    id: 'vencimientos',
    slug: 'cronograma-sunat',
    name: 'Cronograma de Vencimientos SUNAT',
    shortName: 'Vencimientos',
    category: 'Tributario y SUNAT',
    iconName: 'CalendarClock',
    priority: true,
    shortDescription: 'Fechas de vencimiento 2025–2027 por último dígito RUC, estado "Declarado" y exportación de calendario (.ics).',
    seoTitle: 'Cronograma SUNAT 2025–2027 por Último Dígito de RUC | BILUZ',
    metaDescription: 'Consulta las fechas de vencimiento mensual SUNAT 2025, 2026 y 2027 según último dígito de RUC y Buenos Contribuyentes. Marca periodos declarados y exporta a tu calendario (.ics).',
    h1: 'Cronograma de vencimientos SUNAT 2025–2027 por último dígito',
    searchIntent: 'cronograma sunat 2026 2027 vencimientos ruc',
    searchKeywords: ['cronograma', 'vencimientos', 'sunat', '2025', '2026', '2027', 'ultimo digito', 'ruc', 'buenos contribuyentes', 'declaracion', 'ics'],
    introParagraph: 'Encuentra la fecha límite de declaración mensual por año, periodo y último dígito de RUC (o Buenos Contribuyentes). Permite registrar localmente si ya declaraste un periodo (por año, mes, grupo y perfil) y descargar el evento en formato .ics.',
    exampleTitle: 'Cómo leer el periodo tributario vs. mes de vencimiento',
    exampleLines: [
      'El periodo tributario corresponde al mes de las operaciones (ej. Noviembre 2026).',
      'La fecha de vencimiento cae en el mes siguiente (ej. Diciembre 2026), según el último dígito de tu RUC.',
      'Buenos Contribuyentes y UESP disponen de una fecha especial al final de cada bloque mensual.',
    ],
    limits: [
      'Basado en la estructura de la R.S. N.º 281-2022/SUNAT. Confirma eventuales prórrogas extraordinarias o feriados locales publicados por SUNAT.',
      'Los plazos máximos de atraso de libros/SIRE suelen vencer un día hábil antes del vencimiento del PDT 621.',
      'Los registros de "Declarado" y perfiles se almacenan únicamente en este navegador.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Cronograma de Obligaciones Mensuales (R.S. N.º 281-2022/SUNAT)',
    officialSourceUrl: 'https://orientacion.sunat.gob.pe/cronograma-de-obligaciones-mensuales',
    relatedIds: ['sire', 'multas', 'intereses', 'accesos'],
  },
  {
    id: 'multas',
    slug: 'calculadora-multas-sunat',
    name: 'Simulador de Multas SUNAT',
    shortName: 'Multas',
    category: 'Tributario y SUNAT',
    iconName: 'ShieldAlert',
    shortDescription: 'Simula multas de los Arts. 175, 176, 177 y 178 por régimen, UIT, gradualidad y tope mínimo del 5% UIT.',
    seoTitle: 'Calculadora de Multas SUNAT y Gradualidad (2026) | BILUZ',
    metaDescription: 'Simula multas tributarias SUNAT por régimen (General, MYPE, RER, NRUS), infracción, subsanación voluntaria o inducida, pago de tributo y mínimo del 5% de la UIT.',
    h1: 'Simulador de multas SUNAT y régimen de gradualidad',
    searchIntent: 'calculadora multas sunat gradualidad',
    searchKeywords: ['multas', 'sunat', 'infracciones', 'gradualidad', '176', '178', '175', '177', 'uit', 'rebaja', '95%', '90%', 'tributo omitido'],
    introParagraph: 'Estima la sanción referencial según el régimen tributario, año de la UIT (2021–2026 verificados), tipo de infracción, subsanación voluntaria o inducida y si el tributo omitido se paga junto con la multa.',
    exampleTitle: 'Ejemplo: Art. 176 núm. 1 en Régimen General (UIT 2026 = S/ 5,500)',
    exampleLines: [
      'Multa original (1 UIT): S/ 5,500.00.',
      'Subsanación voluntaria con pago (rebaja 90%): S/ 550.00.',
      'En Art. 178 núm. 1 (50% del tributo omitido), verifica si aplica el mínimo legal del 5% de la UIT (S/ 275.00 en 2026).',
    ],
    limits: [
      'No incluye intereses moratorios (usa la calculadora de Intereses Moratorios TIM para agregarlos).',
      'La UIT 2027 aún no se proyecta hasta su publicación oficial en el MEF.',
      'Verifica facultades discrecionales vigentes (ej. atraso SIRE o MYPE menores a 150 UIT) con tu asesor.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Tabla de Infracciones y Sanciones Tributarias',
    officialSourceUrl: 'https://orientacion.sunat.gob.pe/infracciones-y-sanciones',
    relatedIds: ['intereses', 'vencimientos', 'regimenes', 'sire'],
  },
  {
    id: 'intereses',
    slug: 'calculadora-intereses-moratorios',
    name: 'Intereses Moratorios TIM SUNAT',
    shortName: 'Intereses TIM',
    category: 'Tributario y SUNAT',
    iconName: 'Clock',
    shortDescription: 'Calcula mora tributaria por tramos históricos de TIM desde 2001, respetando cambios de tasa y años bisiestos.',
    seoTitle: 'Calculadora de Intereses Moratorios SUNAT (TIM Histórica) | BILUZ',
    metaDescription: 'Calcula intereses moratorios SUNAT con tabla histórica oficial de la TIM desde julio 2001 hasta hoy. Desglose por tramos, cambios de tasa y años bisiestos.',
    h1: 'Calculadora de intereses moratorios SUNAT (TIM por tramos)',
    searchIntent: 'calculadora intereses moratorios sunat tim',
    searchKeywords: ['intereses moratorios', 'tim', 'sunat', 'deuda tributaria', 'dias de mora', '0.9%', 'tasa moratoria', 'tramos'],
    introParagraph: 'Aplica la Tasa de Interés Moratorio (TIM) diaria (TIM mensual ÷ 30) dividiendo automáticamente tu deuda en tramos cuando la fecha abarca un cambio histórico de tasa desde el 01/07/2001.',
    exampleTitle: 'Ejemplo: S/ 1,000.00 con 30 días de mora (TIM 0.90% mensual)',
    exampleLines: [
      'TIM diaria: 0.90% ÷ 30 = 0.03% diario.',
      'Interés de 30 días: S/ 1,000.00 × 0.0003 × 30 = S/ 9.00.',
      'Total estimado a pagar: S/ 1,009.00 (verifica redondeo del formulario de pago).',
    ],
    limits: [
      'No calcula fechas anteriores al 01/07/2001 ni extrapola tasas futuras.',
      'Usa días calendario exactos (incluye el 29 de febrero en años bisiestos).',
      'No considera pagos parciales intermedios ni suspensión de intereses por impugnación.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Tasa de Interés Moratorio (TIM)',
    officialSourceUrl: 'https://orientacion.sunat.gob.pe/tasa-de-interes-moratorio-tim',
    relatedIds: ['multas', 'vencimientos', 'regimenes', 'igv'],
  },
  {
    id: 'renta',
    legacyIds: ['rentaQuinta'],
    slug: 'simulador-renta',
    name: 'Simulador Renta 4ta y 5ta Categoría',
    shortName: 'Renta 4ta/5ta',
    category: 'Tributario y SUNAT',
    iconName: 'AreaChart',
    shortDescription: 'Calcula retenciones e impuesto anual de 4ta y 5ta categoría con tramos en UIT y deducción de 7 UIT (+ 3 UIT opcional).',
    seoTitle: 'Calculadora Renta 4ta y 5ta Categoría Perú (UIT 2026) | BILUZ',
    metaDescription: 'Simula el Impuesto a la Renta de 4ta (honorarios 8%) y 5ta categoría (planilla) en Perú con escala progresiva de 8% a 30%, 7 UIT y gastos deducibles opcionales.',
    h1: 'Simulador de Renta 4ta y 5ta categoría Perú',
    searchIntent: 'calculadora renta quinta categoria 4ta categoria peru',
    searchKeywords: ['renta', 'quinta categoria', 'cuarta categoria', '5ta', '4ta', 'retencion', '8%', '7 uit', 'planilla', 'recibo por honorarios'],
    introParagraph: 'Estima la retención y proyección anual del impuesto a la renta para trabajadores independientes (4ta categoría) y dependientes (5ta categoría) con controles sincronizados y tramos progresivos oficiales en UIT.',
    exampleTitle: 'Ejemplo referencial: Renta 5ta categoría (UIT 2026 = S/ 5,500)',
    exampleLines: [
      'Deducción fija legal: 7 UIT = S/ 38,500.00.',
      'Renta neta hasta 5 UIT: 8%; de 5 a 20 UIT: 14%; de 20 a 35 UIT: 17%; de 35 a 45 UIT: 20%; exceso: 30%.',
      'En 4ta categoría, retención de 8% en recibos > S/ 1,500 salvo suspensión de retenciones vigente.',
    ],
    limits: [
      'La simulación proyecta un ingreso constante y no reemplaza la hoja de cálculo de retención mensual acumulada con otros empleadores.',
      'Las 3 UIT adicionales requieren comprobantes electrónicos válidos y pago bancarizado según normativa vigente.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Rentas de Trabajo (4ta y 5ta categoría)',
    officialSourceUrl: 'https://renta.sunat.gob.pe/',
    relatedIds: ['regimenes', 'gratificaciones', 'cts', 'liquidacion'],
  },
  {
    id: 'regimenes',
    slug: 'comparador-regimenes-tributarios',
    name: 'Comparador de Regímenes Tributarios',
    shortName: 'Regímenes',
    category: 'Tributario y SUNAT',
    iconName: 'Briefcase',
    shortDescription: 'Compara NRUS, RER, Régimen MYPE Tributario (RMT) y Régimen General según ingresos y gastos mensuales o anuales.',
    seoTitle: 'Comparador de Regímenes Tributarios SUNAT (NRUS, RER, RMT, RG) | BILUZ',
    metaDescription: 'Compara cuánto pagarías de IGV y Renta en Nuevo RUS, RER, MYPE Tributario y Régimen General en Perú ingresando montos mensuales o anuales.',
    h1: 'Comparador de regímenes tributarios SUNAT',
    searchIntent: 'comparar regimenes tributarios sunat nrus rer rmt rg',
    searchKeywords: ['regimenes', 'nrus', 'nuevo rus', 'rer', 'regimen especial', 'rmt', 'mype tributario', 'regimen general', 'cuota'],
    introParagraph: 'Evalúa de un vistazo la elegibilidad, topes de ingresos y carga tributaria referencial entre los cuatro regímenes tributarios vigentes en Perú. Los campos mensuales y anuales responden según el campo editado sin ciclos de redondeo.',
    exampleTitle: 'Topes clave de referencia en Perú',
    exampleLines: [
      'NRUS: hasta S/ 8,000/mes (Categoría 1: S/ 20 hasta S/ 5,000; Categoría 2: S/ 50 hasta S/ 8,000). Solo boletas.',
      'RER: hasta S/ 525,000 anuales en ingresos netos o compras. Pago definitivo 1.5% renta mensual.',
      'RMT: hasta 1,700 UIT de ingresos netos anuales; pago a cuenta 1% (hasta 300 UIT) o coeficiente/1.5%.',
    ],
    limits: [
      'Ciertas actividades (servicios profesionales, transporte de carga > 2 TM, construcción, etc.) están excluidas de NRUS y/o RER.',
      'Los cálculos anuales son estimaciones lineales que no sustituyen el balance contable ni las adiciones/deducciones tributarias.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SUNAT — Regímenes Tributarios',
    officialSourceUrl: 'https://emprender.sunat.gob.pe/ruc/regimenes-tributarios-mype',
    relatedIds: ['renta', 'igv', 'multas', 'sire'],
  },
  {
    id: 'cts',
    slug: 'calculadora-cts',
    name: 'Calculadora de CTS Perú',
    shortName: 'CTS',
    category: 'Laboral y Planilla',
    iconName: 'Landmark',
    priority: true,
    shortDescription: 'Calcula el depósito semestral de CTS (mayo y noviembre) con 1/6 de gratificación, asignación familiar por fecha y régimen.',
    seoTitle: 'Calculadora de CTS Perú 2026 (Mayo y Noviembre) | BILUZ',
    metaDescription: 'Calcula gratis tu CTS en Perú para los semestres mayo–octubre y noviembre–abril. Incluye 1/6 de gratificación, asignación familiar vigente según RMV y régimen laboral.',
    h1: 'Calculadora de CTS Perú: depósito semestral y fórmula paso a paso',
    searchIntent: 'calculadora cts peru',
    searchKeywords: ['cts', 'compensacion por tiempo de servicios', 'mayo', 'noviembre', 'gratificacion', 'sexto', 'asignacion familiar', 'pequena empresa'],
    introParagraph: 'Calcula el depósito de Compensación por Tiempo de Servicios para los depósitos de mayo (periodo noviembre–abril) y noviembre (periodo mayo–octubre), diferenciando Régimen General, Pequeña Empresa y Microempresa.',
    exampleTitle: 'Ejemplo revisado: Régimen General con semestre completo (6 meses)',
    exampleLines: [
      'Remuneración básica: S/ 2,000.00 + 1/6 de gratificación (S/ 2,000 ÷ 6 = S/ 333.33).',
      'Remuneración computable: S/ 2,333.33.',
      'CTS del semestre (6/12): S/ 2,333.33 × 6 ÷ 12 = S/ 1,166.67.',
    ],
    limits: [
      'Pequeña empresa: 15 remuneraciones diarias por año completo (factor 0.5). Microempresa: no aplica CTS.',
      'Verifica meses/días efectivos, faltas injustificadas y remuneraciones variables (promedio de los últimos 6 meses si aplica en al menos 3).',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'MTPE — Compensación por Tiempo de Servicios',
    officialSourceUrl: 'https://www.gob.pe/mtpe',
    relatedIds: ['gratificaciones', 'vacaciones', 'liquidacion', 'renta'],
  },
  {
    id: 'gratificaciones',
    slug: 'calculadora-gratificaciones',
    name: 'Calculadora de Gratificaciones',
    shortName: 'Gratificaciones',
    category: 'Laboral y Planilla',
    iconName: 'Gift',
    shortDescription: 'Calcula gratificación de julio y diciembre + bonificación extraordinaria (9% EsSalud o 6.75% EPS) con meses exactos.',
    seoTitle: 'Calculadora de Gratificaciones Perú (Julio y Diciembre + Bono) | BILUZ',
    metaDescription: 'Calcula tu gratificación legal de Fiestas Patrias y Navidad en Perú con bonificación EsSalud (9%) o EPS (6.75%), asignación familiar vigente y cálculo exacto de meses completos.',
    h1: 'Calculadora de gratificaciones Perú (julio y diciembre)',
    searchIntent: 'calculadora gratificacion peru julio diciembre',
    searchKeywords: ['gratificacion', 'gratificaciones', 'fiestas patrias', 'navidad', 'julio', 'diciembre', 'essalud', '9%', 'eps', '6.75%', 'bonificacion extraordinaria'],
    introParagraph: 'Determina la gratificación legal y su bonificación extraordinaria (Ley N.º 30334) contabilizando meses calendario completos de forma exacta (por ejemplo, enero a junio = 6 meses completos).',
    exampleTitle: 'Ejemplo: semestre completo enero–junio en Régimen General',
    exampleLines: [
      'Sueldo computable: S/ 2,400.00 (6 meses calendario completos).',
      'Gratificación: S/ 2,400.00 × (6 ÷ 6) = S/ 2,400.00.',
      'Bonificación extraordinaria EsSalud (9%): S/ 216.00 → Total: S/ 2,616.00 (o 6.75% con EPS = S/ 162.00).',
    ],
    limits: [
      'La gratificación solo computa meses calendario completos laborados (y se descuenta proporcionalmente por faltas injustificadas).',
      'Pequeña empresa percibe media gratificación (factor 0.5). Microempresa no percibe gratificación legal.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'MTPE — Gratificaciones de Fiestas Patrias y Navidad',
    officialSourceUrl: 'https://www.gob.pe/mtpe',
    relatedIds: ['cts', 'vacaciones', 'liquidacion', 'renta'],
  },
  {
    id: 'vacaciones',
    slug: 'calculadora-vacaciones-truncas',
    name: 'Calculadora de Vacaciones Truncas',
    shortName: 'Vacaciones',
    category: 'Laboral y Planilla',
    iconName: 'Plane',
    shortDescription: 'Calcula vacaciones truncas, vencidas o pendientes proporcionalmente por años, meses y días según régimen.',
    seoTitle: 'Calculadora de Vacaciones Truncas Perú | BILUZ',
    metaDescription: 'Calcula tus vacaciones truncas en Perú por meses y días laborados según Régimen General, Pequeña Empresa o Microempresa, con opción de descuento AFP/ONP.',
    h1: 'Calculadora de vacaciones truncas Perú',
    searchIntent: 'calculadora vacaciones truncas peru',
    searchKeywords: ['vacaciones', 'vacaciones truncas', 'descanso vacacional', 'cese', 'planilla', 'afp', 'onp', 'mype'],
    introParagraph: 'Calcula el importe proporcional por descanso vacacional trunco considerando años, meses y días trabajados desde el ingreso o último récord vacacional, distinguiendo el régimen laboral.',
    exampleTitle: 'Ejemplo: 6 meses laborados en Régimen General',
    exampleLines: [
      'Remuneración computable: S/ 1,800.00.',
      'Vacaciones truncas: S/ 1,800.00 × (6 ÷ 12) = S/ 900.00 (antes de aportes AFP/ONP si corresponde).',
      'En Pequeña Empresa y Microempresa corresponden 15 días calendario por año (factor 0.5).',
    ],
    limits: [
      'Para cobrar vacaciones truncas se requiere al menos 1 mes de servicios en el récord correspondiente.',
      'Verifica retenciones previsionales (ONP 13% o comisión/prima AFP) y si hubo días gozados previamente.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'MTPE — Descanso Vacacional y Truncas',
    officialSourceUrl: 'https://www.gob.pe/mtpe',
    relatedIds: ['liquidacion', 'cts', 'gratificaciones', 'renta'],
  },
  {
    id: 'liquidacion',
    slug: 'calculadora-liquidacion',
    name: 'Calculadora de Liquidación de Beneficios',
    shortName: 'Liquidación',
    category: 'Laboral y Planilla',
    iconName: 'Calculator',
    shortDescription: 'Integra CTS trunca, gratificación trunca, vacaciones truncas y remuneración pendiente opcional sin doble conteo.',
    seoTitle: 'Calculadora de Liquidación de Beneficios Sociales Perú | BILUZ',
    metaDescription: 'Calcula tu liquidación laboral en Perú: CTS, gratificación y vacaciones truncas, RMV vigente por fecha de cese y remuneración pendiente separada sin duplicar conceptos.',
    h1: 'Calculadora de liquidación de beneficios sociales Perú',
    searchIntent: 'calculadora liquidacion beneficios sociales peru',
    searchKeywords: ['liquidacion', 'beneficios sociales', 'cese', 'renuncia', 'despido', 'cts trunca', 'vacaciones truncas', 'gratificacion trunca', 'asignacion familiar'],
    introParagraph: 'Estima la liquidación de beneficios sociales al cese utilizando la RMV vigente en la fecha de término (D.S. N.º 015-2026-TR desde oct 2026). Distingue explícitamente la asignación familiar que integra la base de la remuneración pendiente impaga del mes.',
    exampleTitle: 'Criterio de no duplicidad en la liquidación',
    exampleLines: [
      'La Asignación Familiar (10% RMV vigente a la fecha de cese: S/ 123.00 desde 01/10/2026; S/ 113.00 antes) integra la base computable si corresponde.',
      'La remuneración pendiente del mes de cese se suma como pago adicional únicamente si marcas que sigue impaga y no fue abonada en boleta aparte.',
    ],
    limits: [
      'No incluye indemnización por despido arbitrario ni retención judicial o descuentos de préstamos internos.',
      'Contrasta cada concepto y pago a cuenta con tus boletas de pago y constancias de depósito CTS.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'MTPE — Liquidación de Beneficios Sociales',
    officialSourceUrl: 'https://www.gob.pe/mtpe',
    relatedIds: ['cts', 'gratificaciones', 'vacaciones', 'renta'],
  },
  {
    id: 'asientos',
    slug: 'asientos-contables',
    name: 'Generador de Asientos Contables PCGE',
    shortName: 'Asientos PCGE',
    category: 'Contabilidad y Finanzas',
    iconName: 'BookCopy',
    shortDescription: 'Plantillas de compras, ventas, pago de servicios y cobranza; crea/edita tus propias plantillas, cuadra Debe/Haber y exporta.',
    seoTitle: 'Generador de Asientos Contables PCGE Perú (Debe y Haber) | BILUZ',
    metaDescription: 'Genera asientos contables automáticos según PCGE en Perú: compra, venta, pago de servicios y cobranza de factura. Personaliza plantillas, valida partida doble y exporta.',
    h1: 'Generador de asientos contables PCGE con validación Debe/Haber',
    searchIntent: 'asientos contables pcge peru generador',
    searchKeywords: ['asientos contables', 'pcge', 'debe', 'haber', 'partida doble', 'cuenta 40', 'cuenta 12', 'cuenta 42', 'cobranza', 'servicios'],
    introParagraph: 'Arma asientos contables rápidos con un evaluador matemático seguro (sin ejecución de código dinámico). Incluye 4 plantillas base (Compra gravada, Venta gravada, Pago de servicios y Cobranza de factura) y permite crear, editar o eliminar plantillas propias.',
    exampleTitle: 'Ejemplo: Venta gravada por S/ 118.00 (18% IGV)',
    exampleLines: [
      'Debe — 1212 Emitidas en cartera: S/ 118.00.',
      'Haber — 40111 IGV Cuenta propia: S/ 18.00.',
      'Haber — 70121 Mercaderías: S/ 100.00 (Cuadre: Debe S/ 118.00 = Haber S/ 118.00).',
    ],
    limits: [
      'Revisa el nivel de subcuenta de tu plan de cuentas interno (PCGE modificado 2019/2020) y asientos de destino (clase 6 → 9/79).',
      'Las plantillas personalizadas se guardan únicamente en tu navegador.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'MEF — Plan Contable General Empresarial (PCGE)',
    officialSourceUrl: 'https://www.mef.gob.pe/es/?option=com_content&view=article&id=5761',
    relatedIds: ['igv', 'detracciones', 'sire', 'dashboard-financiero'],
  },
  {
    id: 'conversor',
    slug: 'numero-a-letras',
    name: 'Conversor de Números a Letras',
    shortName: 'N.º a Letras',
    category: 'Utilidades',
    iconName: 'SpellCheck',
    shortDescription: 'Convierte importes a texto legal para facturas, cheques y contratos en soles (PEN), dólares (USD) o euros (EUR).',
    seoTitle: 'Conversor de Números a Letras Perú (Soles y Dólares) | BILUZ',
    metaDescription: 'Convierte cualquier monto numérico a letras en formato contable peruano (SON: ... CON XX/100 SOLES). Admite cero, decimales, soles, dólares y euros.',
    h1: 'Conversor de números a letras para facturas y cheques',
    searchIntent: 'convertir numeros a letras soles peru',
    searchKeywords: ['numero a letras', 'numeros a letras', 'son soles', 'cheques', 'facturas', 'letras', 'dolares', 'euros', 'decimales'],
    introParagraph: 'Transforma cifras monetarias en el texto estándar exigido en facturas, contratos, letras de cambio y cheques en Perú, manejando correctamente el cero, millones, apócope ("un"/"veintiún") y céntimos XX/100.',
    exampleTitle: 'Ejemplos de formato generado',
    exampleLines: [
      '0.00 (PEN) → CERO CON 00/100 SOLES.',
      '1,180.50 (PEN) → MIL CIENTO OCHENTA CON 50/100 SOLES.',
      '21,000.00 (USD) → VEINTIÚN MIL CON 00/100 DÓLARES AMERICANOS.',
    ],
    limits: [
      'Redondea a 2 decimales (céntimos) siguiendo estándar contable; revisa valores muy grandes superiores a billones.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'BCRP — Moneda y denominaciones en Perú',
    officialSourceUrl: 'https://www.bcrp.gob.pe/',
    relatedIds: ['igv', 'tipo-cambio', 'conversor-unidades', 'asientos'],
  },
  {
    id: 'conversor-unidades',
    slug: 'conversor-unidades',
    name: 'Conversor de Unidades',
    shortName: 'Unidades',
    category: 'Utilidades',
    iconName: 'Ruler',
    isNew: true,
    shortDescription: 'Convierte peso, longitud y volumen con intercambio rápido y distinción explícita entre galón US e Imperial.',
    seoTitle: 'Conversor de Unidades (Peso, Longitud, Galón US e Imperial) | BILUZ',
    metaDescription: 'Convierte kilogramos, libras, toneladas, metros, pulgadas, litros y galones (US 3.78541 L e Imperial 4.54609 L) para guías, inventarios y comprobantes.',
    h1: 'Conversor de unidades: peso, longitud y volumen',
    searchIntent: 'conversor de unidades litros a galones kilos a libras',
    searchKeywords: ['conversor unidades', 'galon', 'galones', 'litros', 'kilos', 'libras', 'toneladas', 'metros', 'pulgadas', 'pies', 'imperial'],
    introParagraph: 'Útil para validar pesos en guías de remisión, fichas técnicas y compras de combustible o insumos. Permite intercambiar origen/destino con un clic y separa explícitamente el galón estadounidense (US) del galón imperial (UK).',
    exampleTitle: 'Diferencia clave en galones',
    exampleLines: [
      '1 galón estadounidense (US gal, estándar habitual en Perú) = 3.785411784 litros.',
      '1 galón imperial (UK gal) = 4.54609 litros.',
      '1 libra (lb) = 0.45359237 kilogramos.',
    ],
    limits: [
      'Las conversiones son exactas por magnitud física; no convierten masa a volumen (requeriría densidad específica).',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'INACAL — Sistema Internacional de Unidades (Perú)',
    officialSourceUrl: 'https://www.gob.pe/inacal',
    relatedIds: ['conversor', 'igv', 'tipo-cambio', 'validador-cpe'],
  },
  {
    id: 'accesos',
    slug: 'accesos-rapidos-sunat',
    name: 'Accesos Rápidos SUNAT y Estado',
    shortName: 'Accesos',
    category: 'Utilidades',
    iconName: 'Link',
    shortDescription: 'Directorio personalizable de enlaces HTTPS estables a SUNAT, MTPE, MEF y Banco de la Nación (crear, editar y restaurar).',
    seoTitle: 'Accesos Rápidos a Portales SUNAT, MTPE y MEF | BILUZ',
    metaDescription: 'Organiza accesos directos seguros (HTTPS sin tokens de sesión) a Consulta RUC, Clave SOL, Validez CPE, Padrón SSCO, Tipo de Cambio y entidades del Estado.',
    h1: 'Accesos rápidos a portales SUNAT y entidades del Estado',
    searchIntent: 'accesos rapidos sunat consulta ruc clave sol',
    searchKeywords: ['accesos', 'enlaces', 'sunat', 'clave sol', 'mtpe', 'mef', 'banco de la nacion', 'el peruano', 'links'],
    introParagraph: 'Reúne únicamente URLs públicas HTTPS estables, sin parámetros de sesión ni redirecciones OAuth. Puedes agregar, editar, eliminar y restaurar tus propios marcadores en este navegador.',
    exampleTitle: 'Buenas prácticas de seguridad en enlaces',
    exampleLines: [
      'Usa siempre enlaces raíz oficiales (https://www.sunat.gob.pe/, https://www.gob.pe/mtpe).',
      'Por seguridad, el formulario bloquea parámetros temporales como state, token, code o session.',
    ],
    limits: [
      'Los enlaces personalizados se almacenan localmente en tu navegador.',
      'BILUZ no es un portal oficial de SUNAT ni solicita tu Clave SOL.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'Portal Institucional de SUNAT',
    officialSourceUrl: 'https://www.sunat.gob.pe/',
    relatedIds: ['consulta-ruc-ssco', 'validador-cpe', 'vencimientos', 'tipo-cambio'],
  },
  {
    id: 'dashboard-financiero',
    slug: 'ratios-financieros',
    name: 'Análisis de Ratios Financieros',
    shortName: 'Ratios',
    category: 'Contabilidad y Finanzas',
    iconName: 'TrendingUp',
    shortDescription: 'Calcula e interpreta liquidez, endeudamiento, rentabilidad (ROE/ROA) y rotación con gráficos interactivos bajo demanda.',
    seoTitle: 'Calculadora de Ratios Financieros (Liquidez, ROE, ROA) | BILUZ',
    metaDescription: 'Analiza estados financieros calculando ratios de liquidez, prueba ácida, endeudamiento, margen neto, ROE y ROA con gráficos cargados bajo demanda y exportación.',
    h1: 'Análisis de ratios financieros',
    searchIntent: 'calculadora ratios financieros liquidez roe roa',
    searchKeywords: ['ratios', 'financieros', 'liquidez', 'prueba acida', 'endeudamiento', 'roe', 'roa', 'ebitda', 'margen', 'estados financieros'],
    introParagraph: 'Evalúa la salud financiera de una empresa ingresando las principales partidas del Estado de Situación Financiera y del Estado de Resultados. Los gráficos interactivos se cargan únicamente al abrir esta herramienta.',
    exampleTitle: 'Ejemplo de interpretación rápida',
    exampleLines: [
      'Razón corriente = Activo Corriente ÷ Pasivo Corriente (ej. S/ 200,000 ÷ S/ 100,000 = 2.00x).',
      'ROE = Utilidad Neta ÷ Patrimonio (ej. S/ 30,000 ÷ S/ 150,000 = 20%).',
    ],
    limits: [
      'Los rangos de referencia dependen del sector económico y estacionalidad del negocio.',
      'Evita divisiones por cero en partidas vacías; revisa los indicadores marcados como "N/A".',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SMV — Información Financiera y Normas Contables',
    officialSourceUrl: 'https://www.gob.pe/smv',
    relatedIds: ['calculadora-prestamos', 'asientos', 'regimenes', 'igv'],
  },
  {
    id: 'calculadora-prestamos',
    slug: 'calculadora-prestamos',
    name: 'Calculadora de Préstamos',
    shortName: 'Préstamos',
    category: 'Contabilidad y Finanzas',
    iconName: 'DollarSign',
    shortDescription: 'Simula cuotas, cronograma de amortización francés, seguros y exportación a PDF/Excel bajo demanda.',
    seoTitle: 'Calculadora de Préstamos y Tabla de Amortización (Perú) | BILUZ',
    metaDescription: 'Simula préstamos personales o empresariales en soles o dólares. Genera cronograma de pagos, interés total y exporta la tabla a PDF o Excel gratis.',
    h1: 'Calculadora de préstamos y tabla de amortización',
    searchIntent: 'calculadora prestamos tabla amortizacion peru',
    searchKeywords: ['prestamos', 'cuota', 'amortizacion', 'tea', 'tcea', 'interes', 'credito', 'bancos', 'cronograma pagos', 'frances'],
    introParagraph: 'Genera la cuota fija referencial, el desglose de capital e intereses por periodo y la exportación del cronograma completo en PDF o Excel (las librerías de exportación se cargan solo al pulsar descargar).',
    exampleTitle: 'Ejemplo referencial: préstamo en sistema francés',
    exampleLines: [
      'Capital: S/ 10,000.00 a 12 meses con tasa efectiva mensual equivalente al 1.50%.',
      'La cuota se mantiene constante; al inicio predomina el interés y hacia el final la amortización de capital.',
    ],
    limits: [
      'Verifica seguro de desgravamen, comisiones, portes e ITF con la hoja resumen de tu entidad financiera.',
    ],
    reviewedDate: DEFAULT_REVIEW_DATE,
    reviewer: DEFAULT_REVIEWER,
    officialSourceLabel: 'SBS — Comparador de Tasas y Costos Financieros',
    officialSourceUrl: 'https://www.sbs.gob.pe/usuarios/comparador-de-tasas',
    relatedIds: ['dashboard-financiero', 'intereses', 'conversor', 'asientos'],
  },
];

export function getToolBySlug(slug: string): CatalogTool | undefined {
  return CATALOGO_HERRAMIENTAS.find(t => t.slug === slug);
}

export function getToolById(id: string): CatalogTool | undefined {
  return CATALOGO_HERRAMIENTAS.find(t => t.id === id || t.legacyIds?.includes(id));
}

export function getToolHref(idOrSlug: string): string {
  const found = getToolById(idOrSlug) ?? getToolBySlug(idOrSlug);
  return found ? `/${found.slug}` : '/';
}

export function getRelatedTools(tool: CatalogTool): CatalogTool[] {
  return tool.relatedIds
    .map(id => getToolById(id))
    .filter((t): t is CatalogTool => Boolean(t));
}

export const PRIORITY_ROUTES = [
  '/',
  '/calculadora-igv',
  '/analizador-sire',
  '/consulta-ruc-ssco',
  '/validador-cpe',
  '/calculadora-cts',
  '/cronograma-sunat',
];
