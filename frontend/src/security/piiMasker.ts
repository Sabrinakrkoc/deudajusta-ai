export interface EdgeMaskResult {
  maskedText: string;
  redactionCount: number;
  categories: string[];
}

const RULES: Array<{ category: string; regex: RegExp; replacement: string }> = [
  {
    category: 'Email',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: '[EMAIL_OMITIDO]'
  },
  {
    category: 'CBU',
    regex: /\b\d{22}\b|\b\d{8}[\s-]\d{14}\b/g,
    replacement: '[CBU_OMITIDO]'
  },
  {
    category: 'Tarjeta',
    regex: /\b(?:\d{4}[\s-]?){3}\d{4}\b/g,
    replacement: '[TARJETA_OMITIDA]'
  },
  {
    category: 'CUIT/CUIL',
    regex: /\b(20|23|24|27|30|33|34)[-\s]?\d{8}[-\s]?\d\b/g,
    replacement: '[CUIT_OMITIDO]'
  },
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
  {
    category: 'Teléfono',
    regex: /(?:\+?54\s?9?\s?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]\d{4}\b/g,
    replacement: '[TELEFONO_OMITIDO]'
  },
  {
    category: 'Nombre',
    regex: /\b(me\s+llamo|mi\s+nombre\s+es|soy)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){0,2})/gi,
    replacement: '$1 [NOMBRE_OMITIDO]'
  }
];

/**
 * Edge (browser-side) PII masking. Runs locally BEFORE any payload leaves the user's device.
 * Aligned with Law 25.326, GDPR Privacy-by-Design, and OWASP LLM02.
 */
export function maskPiiInBrowser(input: string): EdgeMaskResult {
  if (!input) {
    return { maskedText: '', redactionCount: 0, categories: [] };
  }
  let masked = input;
  let redactionCount = 0;
  const categories = new Set<string>();

  for (const rule of RULES) {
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
    categories: Array.from(categories)
  };
}
