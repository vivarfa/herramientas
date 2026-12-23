// Controles de seguridad y validación pura para entradas, Excel, URLs y fórmulas.

/**
 * Neutraliza posible inyección de fórmulas al exportar celdas de texto a Excel/CSV
 * (OWASP CSV Injection): prefija con apóstrofo si el valor inicia con =, +, -, @, TAB o CR.
 */
export function sanitizeExcelCell(value: unknown): string | number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : '';
  }
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.length === 0) return '';
  const first = str.charAt(0);
  if (first === '=' || first === '+' || first === '-' || first === '@' || first === '\t' || first === '\r') {
    return `'${str}`;
  }
  return str;
}

export function sanitizeCsvCell(value: unknown): string {
  const safe = String(sanitizeExcelCell(value));
  if (safe.includes('"') || safe.includes(',') || safe.includes(';') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function sanitizeSheetName(name: string): string {
  const cleaned = String(name ?? 'Hoja')
    .replace(/[\\/?*[\]:]/g, ' ')
    .trim()
    .slice(0, 31);
  return cleaned || 'Hoja';
}

export function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const FILE_LIMITS = {
  maxSireBytes: 25 * 1024 * 1024, // 25 MB
  maxExcelBytes: 15 * 1024 * 1024, // 15 MB
  maxPdfBytes: 15 * 1024 * 1024, // 15 MB
  maxXmlBytes: 5 * 1024 * 1024, // 5 MB
};

export function validateFile(
  file: { name: string; size: number },
  allowedExtensions: string[],
  maxBytes: number
): { ok: true } | { ok: false; error: string } {
  if (!file || !file.name) {
    return { ok: false, error: 'Archivo inválido o sin nombre.' };
  }
  if (file.size <= 0) {
    return { ok: false, error: 'El archivo está vacío.' };
  }
  if (file.size > maxBytes) {
    const mb = (maxBytes / (1024 * 1024)).toFixed(0);
    return { ok: false, error: `El archivo supera el límite permitido de ${mb} MB.` };
  }
  const lower = file.name.toLowerCase();
  const hasAllowedExt = allowedExtensions.some(ext => lower.endsWith(ext.toLowerCase()));
  if (!hasAllowedExt) {
    return {
      ok: false,
      error: `Formato no admitido. Extensiones permitidas: ${allowedExtensions.join(', ')}.`,
    };
  }
  return { ok: true };
}

/**
 * Valida URLs públicas HTTPS estables para accesos rápidos (sin esquemas peligrosos
 * ni parámetros de sesión/OAuth como state, token, code, session).
 */
const BLOCKED_QUERY_KEYS = new Set(['state', 'token', 'access_token', 'code', 'session', 'sid', 'jsessionid', 'auth']);

export function validateSafeHttpsUrl(rawUrl: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) return { ok: false, error: 'Ingresa una URL.' };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'La URL no tiene un formato válido.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Solo se permiten enlaces seguros con https://.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'No incluyas credenciales dentro de la URL.' };
  }
  for (const key of parsed.searchParams.keys()) {
    if (BLOCKED_QUERY_KEYS.has(key.toLowerCase())) {
      return {
        ok: false,
        error: `Por seguridad, evita incluir el parámetro de sesión "${key}" en el enlace.`,
      };
    }
  }
  return { ok: true, url: parsed.toString() };
}

/**
 * Evaluador aritmético seguro (sin eval ni new Function) para plantillas de asientos contables.
 * Admite únicamente números, variables declaradas, + - * / y paréntesis.
 */
export function evaluateSafeArithmetic(
  expression: string,
  variables: Record<string, number>
): number {
  const raw = String(expression ?? '').trim();
  if (!raw) return 0;

  // Sustituye variables conocidas en orden de longitud descendente
  let normalized = raw.replace(/\s+/g, '');
  const varNames = Object.keys(variables).sort((a, b) => b.length - a.length);
  for (const key of varNames) {
    const val = Number.isFinite(variables[key]) ? variables[key] : 0;
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escapedKey}\\b`, 'gi');
    normalized = normalized.replace(regex, `(${val})`);
  }

  // Solo permite dígitos, punto, paréntesis y operadores básicos
  if (!/^[0-9+\-*/().]+$/.test(normalized)) {
    return NaN;
  }

  // Tokenización
  const tokens: (number | string)[] = [];
  let i = 0;
  while (i < normalized.length) {
    const ch = normalized[i];
    if (ch === '+' || ch === '*' || ch === '/' || ch === '(' || ch === ')') {
      tokens.push(ch);
      i += 1;
      continue;
    }
    if (ch === '-') {
      const prev = tokens[tokens.length - 1];
      const isUnary = prev === undefined || (typeof prev === 'string' && prev !== ')');
      if (isUnary) {
        if (normalized[i + 1] === '(') {
          tokens.push(-1);
          tokens.push('*');
          i += 1;
          continue;
        }
        let j = i + 1;
        while (j < normalized.length && /[0-9.]/.test(normalized[j])) j += 1;
        const num = parseFloat(normalized.slice(i, j));
        if (!Number.isFinite(num)) return NaN;
        tokens.push(num);
        i = j;
        continue;
      }
      tokens.push('-');
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let j = i + 1;
      while (j < normalized.length && /[0-9.]/.test(normalized[j])) j += 1;
      const num = parseFloat(normalized.slice(i, j));
      if (!Number.isFinite(num)) return NaN;
      tokens.push(num);
      i = j;
      continue;
    }
    return NaN;
  }

  // Shunting-yard a RPN
  const prec: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2 };
  const output: (number | string)[] = [];
  const ops: string[] = [];

  for (const tok of tokens) {
    if (typeof tok === 'number') {
      output.push(tok);
    } else if (tok in prec) {
      while (ops.length > 0 && ops[ops.length - 1] in prec && prec[ops[ops.length - 1]] >= prec[tok]) {
        output.push(ops.pop() as string);
      }
      ops.push(tok);
    } else if (tok === '(') {
      ops.push(tok);
    } else if (tok === ')') {
      while (ops.length > 0 && ops[ops.length - 1] !== '(') {
        output.push(ops.pop() as string);
      }
      if (ops.pop() !== '(') return NaN;
    }
  }
  while (ops.length > 0) {
    const op = ops.pop() as string;
    if (op === '(' || op === ')') return NaN;
    output.push(op);
  }

  // Evaluación RPN
  const stack: number[] = [];
  for (const tok of output) {
    if (typeof tok === 'number') {
      stack.push(tok);
    } else {
      const b = stack.pop();
      const a = stack.pop();
      if (a === undefined || b === undefined) return NaN;
      switch (tok) {
        case '+': stack.push(a + b); break;
        case '-': stack.push(a - b); break;
        case '*': stack.push(a * b); break;
        case '/':
          if (b === 0) return NaN;
          stack.push(a / b);
          break;
        default: return NaN;
      }
    }
  }
  if (stack.length !== 1 || !Number.isFinite(stack[0])) return NaN;
  return stack[0];
}
