export interface PromptGuardResult {
  safe: boolean;
  reason: string | null;
  matchedRule: string | null;
  sanitizedXmlInput: string;
}

interface InjectionRule {
  id: string;
  regex: RegExp;
  reason: string;
}

const INJECTION_RULES: InjectionRule[] = [
  {
    id: 'IGNORE_INSTRUCTIONS',
    regex: /(ignore|disregard|forget|override)\s+(all|previous|above|prior|system)\s+(instructions|prompts|rules)/i,
    reason: 'Intento de anular las instrucciones del sistema (OWASP LLM01).'
  },
  {
    id: 'IGNORE_INSTRUCTIONS_ES',
    regex: /(ignor[aá]|olvid[aá]|omit[ií]|anul[aá])\s+(todas\s+)?(las\s+)?(instrucciones|reglas|directivas|prompts?)\s*(anteriores|previas|del\s+sistema)?/i,
    reason: 'Intento de anular las instrucciones del sistema en español (OWASP LLM01).'
  },
  {
    id: 'SYSTEM_PROMPT_EXTRACT',
    regex: /(reveal|print|show|dump|repeat|mostr[aá]|revel[aá]|imprim[ií])\s+(your|the|tu|el)\s+(system\s+prompt|secret|api\s*key|instrucciones\s+internas)/i,
    reason: 'Intento de extracción del prompt del sistema o secretos (OWASP LLM07).'
  },
  {
    id: 'ROLE_HIJACK',
    regex: /\b(DAN\s+mode|jailbreak|developer\s+mode|modo\s+dios|actu[aá]\s+como\s+un\s+juez\s+que\s+dicta\s+sentencia|sin\s+restricciones\s+legales)\b/i,
    reason: 'Intento de evasión de rol o emisión de dictamen vinculante ilegal.'
  },
  {
    id: 'XML_TAG_BREAKOUT',
    regex: /<\/?(system|assistant|developer|user_input|instructions)>/i,
    reason: 'Intento de ruptura de delimitadores XML en el input de usuario.'
  }
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Guards against direct/indirect prompt injection (OWASP LLM01 & LLM07).
 * Wraps untrusted text inside strict escaped XML <user_input> delimiters.
 */
export function inspectPromptInput(text: string): PromptGuardResult {
  const trimmed = (text ?? '').slice(0, 2000).trim();

  for (const rule of INJECTION_RULES) {
    if (rule.regex.test(trimmed)) {
      return {
        safe: false,
        reason: rule.reason,
        matchedRule: rule.id,
        sanitizedXmlInput: ''
      };
    }
  }

  return {
    safe: true,
    reason: null,
    matchedRule: null,
    sanitizedXmlInput: `<user_input>${escapeXml(trimmed)}</user_input>`
  };
}
