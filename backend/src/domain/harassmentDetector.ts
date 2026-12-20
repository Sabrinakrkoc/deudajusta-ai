export type HarassmentChannel =
  | 'WHATSAPP'
  | 'PHONE_WORKPLACE'
  | 'THIRD_PARTY'
  | 'SMS_EMAIL'
  | 'BANK_DEBIT'
  | 'FAKE_NOTICE';

export interface HarassmentEventInput {
  channel: HarassmentChannel;
  messageSnippet?: string;
  timestamp?: string;
  contactedTarget?: string;
}

export interface HarassmentFinding {
  channel: HarassmentChannel;
  violationCode: string;
  description: string;
  legalBasis: string;
  severity: 'ALTA' | 'MEDIA';
}

export interface HarassmentDiagnostic {
  infractionDetected: boolean;
  infractionSeverity: 'NINGUNA' | 'MODERADA' | 'GRAVE';
  hasUnauthorizedDebit: boolean;
  violatedStatutes: string[];
  findings: HarassmentFinding[];
}

interface PatternRule {
  code: string;
  regex: RegExp;
  description: string;
  legalBasis: string;
  severity: 'ALTA' | 'MEDIA';
}

const MESSAGE_PATTERNS: PatternRule[] = [
  {
    code: 'FAKE_JUDICIAL_THREAT',
    regex: /(embargo\s+inminente|allanamiento|secuestro\s+de\s+bienes|orden\s+de\s+juez|c[eé]dula\s+judicial|mandamiento|detenci[oó]n|preso|c[aá]rcel|captura)/i,
    description: 'Amenaza de embargo/allanamiento o simulación de requerimiento judicial sin orden de juzgado verificable.',
    legalBasis: 'Ley 24.240 Art. 8 bis / Com. BCRA "A" 7097',
    severity: 'ALTA'
  },
  {
    code: 'THIRD_PARTY_PRESSURE',
    regex: /(empleador|tu\s+jefe|recursos\s+humanos|rrhh|tu\s+trabajo|tu\s+familia|tu\s+suegra|tus\s+vecinos|referencias|garante\s+sin\s+firma)/i,
    description: 'Contacto o amenaza de contactar a terceros (empleador, familiares o vecinos) ajenos a la deuda.',
    legalBasis: 'Ley 24.240 Art. 8 bis / Com. BCRA "A" 7097',
    severity: 'ALTA'
  },
  {
    code: 'COERCIVE_LANGUAGE',
    regex: /(verg[uü]enza|moroso\s+irrecuperable|escrache|redes\s+sociales|te\s+vamos\s+a\s+arruinar|última\s+advertencia|publicar\s+tu\s+nombre)/i,
    description: 'Lenguaje vejatorio, intimidatorio o amenaza de escrache público.',
    legalBasis: 'Ley 24.240 Art. 8 bis (Trato digno)',
    severity: 'ALTA'
  },
  {
    code: 'UNAUTHORIZED_DEBIT',
    regex: /(d[eé]bito\s+autom[aá]tico|descontar\s+del\s+sueldo|retener\s+jubilaci[oó]n|mutual|descuento\s+no\s+reconocido|stop\s+debit)/i,
    description: 'Posible débito directo no autorizado sobre cuenta sueldo o jubilación.',
    legalBasis: 'Com. BCRA "A" 6909 (Derecho a Stop Debit y reintegro en 30 días)',
    severity: 'ALTA'
  },
  {
    code: 'UNNOTIFIED_ASSIGNMENT',
    regex: /(compramos\s+tu\s+deuda|estudio\s+externo|cartera\s+cedida|fideicomiso|no\s+sab[eé]s\s+qui[eé]n\s+es\s+el\s+acreedor)/i,
    description: 'Gestión por estudio o cesionario sin acreditación fehaciente de cesión ni liquidación discriminada.',
    legalBasis: 'Com. BCRA "A" 7097 y "A" 7748',
    severity: 'MEDIA'
  }
];

function isOutsideBusinessHoursArg(isoTimestamp?: string): boolean {
  if (!isoTimestamp) return false;
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return false;
  // Convert UTC timestamp to Argentina time (UTC-3, no DST)
  const argDate = new Date(dt.getTime() - 3 * 60 * 60 * 1000);
  const day = argDate.getUTCDay(); // 0=Sun, 6=Sat
  const hour = argDate.getUTCHours();
  if (day === 0 || day === 6) return true;
  return hour < 8 || hour >= 20;
}

export function detectHarassmentSignals(
  events: HarassmentEventInput[],
  freeTextEvidence?: string
): HarassmentDiagnostic {
  const findings: HarassmentFinding[] = [];
  const statutes = new Set<string>();
  let hasUnauthorizedDebit = false;

  for (const event of events) {
    if (event.channel === 'PHONE_WORKPLACE') {
      const legalBasis = 'Ley 24.240 Art. 8 bis / Com. BCRA "A" 7097';
      findings.push({
        channel: event.channel,
        violationCode: 'WORKPLACE_CONTACT',
        description: 'Llamados o comunicaciones al lugar de trabajo del deudor.',
        legalBasis,
        severity: 'ALTA'
      });
      statutes.add(legalBasis);
    }

    if (event.channel === 'THIRD_PARTY') {
      const legalBasis = 'Ley 24.240 Art. 8 bis / Com. BCRA "A" 7097';
      findings.push({
        channel: event.channel,
        violationCode: 'THIRD_PARTY_DISCLOSURE',
        description: 'Divulgación de supuesta deuda o presión hacia familiares, vecinos o terceros.',
        legalBasis,
        severity: 'ALTA'
      });
      statutes.add(legalBasis);
    }

    if (event.channel === 'BANK_DEBIT') {
      hasUnauthorizedDebit = true;
      const legalBasis = 'Com. BCRA "A" 6909 (Stop Debit)';
      findings.push({
        channel: event.channel,
        violationCode: 'BANK_DEBIT_DISPUTE',
        description: 'Retención o débito automático cuestionado sobre cuenta bancaria/haberes.',
        legalBasis,
        severity: 'ALTA'
      });
      statutes.add(legalBasis);
    }

    if (event.channel === 'FAKE_NOTICE') {
      const legalBasis = 'Ley 24.240 Art. 8 bis (Apariencia de reclamo judicial prohibida)';
      findings.push({
        channel: event.channel,
        violationCode: 'FAKE_COURT_NOTICE',
        description: 'Envío de intimación con apariencia de notificación o mandato judicial.',
        legalBasis,
        severity: 'ALTA'
      });
      statutes.add(legalBasis);
    }

    if (isOutsideBusinessHoursArg(event.timestamp)) {
      const legalBasis = 'Com. BCRA "A" 7097 / Ley 24.240 Art. 8 bis (Horario inhábil)';
      findings.push({
        channel: event.channel,
        violationCode: 'OUT_OF_HOURS_CONTACT',
        description: 'Contacto de cobranza fuera de días y horarios hábiles (L-V 08:00 a 20:00 hs ARG).',
        legalBasis,
        severity: 'MEDIA'
      });
      statutes.add(legalBasis);
    }

    if (event.messageSnippet) {
      for (const rule of MESSAGE_PATTERNS) {
        if (rule.regex.test(event.messageSnippet)) {
          if (rule.code === 'UNAUTHORIZED_DEBIT') hasUnauthorizedDebit = true;
          findings.push({
            channel: event.channel,
            violationCode: rule.code,
            description: rule.description,
            legalBasis: rule.legalBasis,
            severity: rule.severity
          });
          statutes.add(rule.legalBasis);
        }
      }
    }
  }

  if (freeTextEvidence && freeTextEvidence.trim().length > 0) {
    for (const rule of MESSAGE_PATTERNS) {
      if (rule.regex.test(freeTextEvidence)) {
        const alreadyFound = findings.some((f) => f.violationCode === rule.code);
        if (!alreadyFound) {
          if (rule.code === 'UNAUTHORIZED_DEBIT') hasUnauthorizedDebit = true;
          findings.push({
            channel: 'WHATSAPP',
            violationCode: rule.code,
            description: rule.description,
            legalBasis: rule.legalBasis,
            severity: rule.severity
          });
          statutes.add(rule.legalBasis);
        }
      }
    }
  }

  const hasHigh = findings.some((f) => f.severity === 'ALTA');
  const infractionSeverity =
    findings.length === 0 ? 'NINGUNA' : hasHigh ? 'GRAVE' : 'MODERADA';

  return {
    infractionDetected: findings.length > 0,
    infractionSeverity,
    hasUnauthorizedDebit,
    violatedStatutes: Array.from(statutes),
    findings
  };
}
