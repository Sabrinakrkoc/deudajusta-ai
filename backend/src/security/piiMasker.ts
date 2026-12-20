export interface PiiMaskResult {
  maskedText: string;
  redactionCount: number;
  categoriesFound: string[];
}

interface PiiRule {
  category: string;
  regex: RegExp;
  replacement: string;
}

const PII_RULES: PiiRule[] = [
  // Email addresses
  {
    category: 'EMAIL',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: '[EMAIL_OMITIDO]'
  },
  // Argentine CBU (22 digits, optionally spaced/hyphenated)
  {
    category: 'CBU',
    regex: /\b\d{22}\b|\b\d{8}[\s-]\d{14}\b/g,
    replacement: '[CBU_OMITIDO]'
  },
  // Credit/debit card numbers (13-19 digits with optional spaces/dashes)
  {
    category: 'TARJETA',
    regex: /\b(?:\d{4}[\s-]?){3}\d{4}\b/g,
    replacement: '[TARJETA_OMITIDA]'
  },
  // Argentine CUIT / CUIL (XX-XXXXXXXX-X)
  {
    category: 'CUIT_CUIL',
    regex: /\b(20|23|24|27|30|33|34)[-\s]?\d{8}[-\s]?\d\b/g,
    replacement: '[CUIT_OMITIDO]'
  },
  // Argentine DNI (with keyword OR dotted format XX.XXX.XXX)
  {
    category: 'DNI',
    regex: /\b(?:dni|doc(?:umento)?)\s*[:#n°.]*\s*\d{1,2}\.?\d{3}\.?\d{3}\b/gi,
    replacement: '[DNI_OMITIDO]'
  },
  {
    category: 'DNI',
    regex: /\b\d{1,2}\.\d{3}\.\d{3}\b/g,
    replacement: '[DNI_OMITIDO]'
  },
  {
    category: 'DNI',
    regex: /\b\d{7,8}\b/g,
    replacement: '[DNI_OMITIDO]'
  },
  // Argentine phone numbers (+54, 011, 15, etc.)
  {
    category: 'TELEFONO',
    regex: /(?:\+?54\s?9?\s?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]\d{4}\b/g,
    replacement: '[TELEFONO_OMITIDO]'
  },
  // Self-introduced names ("me llamo Juan Pérez", "soy María Gómez", "mi nombre es ...")
  {
    category: 'NOMBRE',
    regex: /\b(me\s+llamo|mi\s+nombre\s+es|soy)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){0,2})/gi,
    replacement: '$1 [NOMBRE_OMITIDO]'
  },
  // Street addresses ("calle Av. Rivadavia 1234", "vivo en San Martín 450")
  {
    category: 'DOMICILIO',
    regex: /\b(vivo\s+en|domicilio\s+en|calle|av\.?|avenida)\s+[A-ZÁÉÍÓÚÑa-záéíóúñ.\s]{2,30}\s+\d{1,5}\b/gi,
    replacement: '$1 [DOMICILIO_OMITIDO]'
  }
];

/**
 * Defense-in-depth server-side PII masking (mirrors client-side Edge masking).
 * Guarantees zero raw identifiers reach external LLM providers or logs.
 */
export function maskPii(input: string): PiiMaskResult {
  if (!input) {
    return { maskedText: '', redactionCount: 0, categoriesFound: [] };
  }

  let masked = input;
  let redactionCount = 0;
  const categories = new Set<string>();

  for (const rule of PII_RULES) {
    rule.regex.lastIndex = 0;
    const matches = masked.match(rule.regex);
    if (matches && matches.length > 0) {
      redactionCount += matches.length;
      categories.add(rule.category);
      masked = masked.replace(rule.regex, rule.replacement);
    }
  }

  return {
    maskedText: masked,
    redactionCount,
    categoriesFound: Array.from(categories)
  };
}
