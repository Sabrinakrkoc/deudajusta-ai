export type CreditorCategory =
  | 'TARJETA_CREDITO_BANCARIA'
  | 'PRESTAMO_PERSONAL'
  | 'FINTECH_MICROCREDITO'
  | 'SERVICIO_PUBLICO'
  | 'EXPENSAS'
  | 'PAGARE_CONSUMO'
  | 'DESCONOCIDO';

export type PrescriptionStatus =
  | 'JUICIO_EN_TRAMITE'
  | 'INTERRUPCION_DETECTADA'
  | 'PRESUNCION_PRESCRIPTO_TOTAL'
  | 'EJECUTIVA_VENCIDA_ORDINARIA_VIGENTE'
  | 'DEUDA_VIGENTE'
  | 'REVISION_MANUAL';

export type SeverityColor = 'GREEN' | 'YELLOW' | 'RED';

export interface PrescriptionInput {
  creditorCategory: CreditorCategory;
  contractualMoraDate: string; // YYYY-MM-DD
  lastPaymentDate?: string | null; // YYYY-MM-DD
  hasReceivedCourtSummons: boolean;
  acknowledgedDebtRecently?: boolean;
  referenceDate?: Date;
}

export interface PrescriptionResult {
  status: PrescriptionStatus;
  severityColor: SeverityColor;
  elapsedYears: number;
  elapsedMonths: number;
  executiveActionPrescribed: boolean | null;
  ordinaryActionPrescribed: boolean;
  applicableYearsLimit: number;
  executiveYearsLimit: number | null;
  interruptionRiskDetected: boolean;
  prescriptionLegalBasis: string[];
  summaryPlainSpanish: string;
  preventiveWarning: string | null;
  effectiveStartDate: string;
}

function parseIsoDateUtc(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Formato de fecha inválido: ${isoDate}. Use AAAA-MM-DD.`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    throw new Error(`Fecha inexistente en el calendario: ${isoDate}.`);
  }
  return dt;
}

function diffMonthsAndYears(from: Date, to: Date): { months: number; years: number } {
  const msPerDay = 86_400_000;
  const days = Math.max(0, Math.floor((to.getTime() - from.getTime()) / msPerDay));
  const years = Number((days / 365.25).toFixed(2));
  const months = Math.floor(days / 30.4375);
  return { months, years };
}

/**
 * 100% deterministic Argentine debt prescription calculator.
 * Never delegates calendar math to an LLM (strict separation of concerns).
 */
export function evaluatePrescription(input: PrescriptionInput): PrescriptionResult {
  const now = input.referenceDate ?? new Date();
  const moraDate = parseIsoDateUtc(input.contractualMoraDate);

  let effectiveDate = moraDate;
  let interruptionRiskDetected = Boolean(input.acknowledgedDebtRecently);

  if (input.lastPaymentDate) {
    const lastPay = parseIsoDateUtc(input.lastPaymentDate);
    // If a payment occurred strictly after the initial mora date, it may reset the clock (Art. 2545 CCCN)
    if (lastPay.getTime() > moraDate.getTime()) {
      effectiveDate = lastPay;
      interruptionRiskDetected = true;
    } else if (lastPay.getTime() < effectiveDate.getTime()) {
      // Keep moraDate as the conservative baseline if last payment preceded mora
      effectiveDate = moraDate;
    }
  }

  const effectiveStartDate = effectiveDate.toISOString().slice(0, 10);
  const { months: elapsedMonths, years: elapsedYears } = diffMonthsAndYears(effectiveDate, now);

  // Determine statutory limits by obligation type
  let executiveYearsLimit: number | null = null;
  let ordinaryYearsLimit = 5;
  const basis: string[] = [];

  switch (input.creditorCategory) {
    case 'TARJETA_CREDITO_BANCARIA':
      executiveYearsLimit = 1;
      ordinaryYearsLimit = 3;
      basis.push('Ley 25.065 Art. 47 inc. a (Acción ejecutiva: 1 año)');
      basis.push('Ley 25.065 Art. 47 inc. b (Acción ordinaria: 3 años)');
      break;
    case 'SERVICIO_PUBLICO':
    case 'EXPENSAS':
      ordinaryYearsLimit = 2;
      basis.push('CCCN Art. 2562 inc. c (Prestaciones periódicas: 2 años)');
      break;
    case 'PAGARE_CONSUMO':
      executiveYearsLimit = 3;
      ordinaryYearsLimit = 5;
      basis.push('Ley 24.240 Art. 36 (Control de pagaré de consumo y deber informativo)');
      basis.push('CCCN Art. 2560 (Plazo genérico residual: 5 años)');
      break;
    case 'PRESTAMO_PERSONAL':
    case 'FINTECH_MICROCREDITO':
    case 'DESCONOCIDO':
    default:
      ordinaryYearsLimit = 5;
      basis.push('CCCN Art. 2560 (Plazo genérico de prescripción: 5 años)');
      break;
  }

  // Case 1: Active judicial summons always overrides extrajudicial drafts
  if (input.hasReceivedCourtSummons) {
    return {
      status: 'JUICIO_EN_TRAMITE',
      severityColor: 'RED',
      elapsedYears,
      elapsedMonths,
      executiveActionPrescribed: executiveYearsLimit ? elapsedYears >= executiveYearsLimit : null,
      ordinaryActionPrescribed: elapsedYears >= ordinaryYearsLimit,
      applicableYearsLimit: ordinaryYearsLimit,
      executiveYearsLimit,
      interruptionRiskDetected,
      prescriptionLegalBasis: [
        ...basis,
        'Art. 18 Constitución Nacional (Derecho de defensa en juicio — requiere patrocinio letrado)'
      ],
      summaryPlainSpanish:
        'Atención urgente: al existir una notificación judicial real (cédula con intervención de juzgado), los plazos procesales son muy cortos. No respondas por tu cuenta: derivá de inmediato a una Defensoría Pública o consultorio jurídico gratuito.',
      preventiveWarning:
        'No ignores una cédula judicial auténtica. Verificá número de expediente, juzgado y sello oficial antes de cualquier paso.',
      effectiveStartDate
    };
  }

  // Case 2: Recent acknowledgement / partial payment interrupts prescription (Art. 2545 CCCN)
  if (interruptionRiskDetected && elapsedYears < ordinaryYearsLimit) {
    return {
      status: 'INTERRUPCION_DETECTADA',
      severityColor: 'YELLOW',
      elapsedYears,
      elapsedMonths,
      executiveActionPrescribed: executiveYearsLimit ? elapsedYears >= executiveYearsLimit : null,
      ordinaryActionPrescribed: false,
      applicableYearsLimit: ordinaryYearsLimit,
      executiveYearsLimit,
      interruptionRiskDetected: true,
      prescriptionLegalBasis: [
        'CCCN Art. 2545 (Interrupción de la prescripción por reconocimiento)',
        ...basis
      ],
      summaryPlainSpanish:
        'Alerta preventiva: un pago parcial, acuerdo o reconocimiento reciente pudo haber reiniciado el plazo de prescripción desde esa fecha. Por seguridad, no emitimos carta de prescripción hasta que un abogado revise la prueba documental.',
      preventiveWarning:
        'NO realices nuevos pagos testimoniales ni aceptes refinanciaciones telefónicas sin antes pedir la liquidación detallada por escrito (Com. BCRA "A" 7097).',
      effectiveStartDate
    };
  }

  // Case 3: Fully prescribed (presumed) based on statutory ordinary limit
  if (elapsedYears >= ordinaryYearsLimit) {
    return {
      status: 'PRESUNCION_PRESCRIPTO_TOTAL',
      severityColor: 'GREEN',
      elapsedYears,
      elapsedMonths,
      executiveActionPrescribed: executiveYearsLimit ? true : null,
      ordinaryActionPrescribed: true,
      applicableYearsLimit: ordinaryYearsLimit,
      executiveYearsLimit,
      interruptionRiskDetected: false,
      prescriptionLegalBasis: basis,
      summaryPlainSpanish: `Transcurrieron aproximadamente ${elapsedYears} años (${elapsedMonths} meses) sin demanda judicial notificada ni reconocimiento posterior. El plazo legal de ${ordinaryYearsLimit} años estaría cumplido (presunción de prescripción).`,
      preventiveWarning:
        'Importante: NO reconozcas la deuda ni pagues montos "simbólicos" para frenar llamados, porque eso reinicia el plazo (Art. 2545 CCCN). La prescripción definitiva se declara judicialmente si te demandan.',
      effectiveStartDate
    };
  }

  // Case 4: Credit card / pagaré where executive action expired but ordinary action remains active
  if (executiveYearsLimit !== null && elapsedYears >= executiveYearsLimit) {
    return {
      status: 'EJECUTIVA_VENCIDA_ORDINARIA_VIGENTE',
      severityColor: 'YELLOW',
      elapsedYears,
      elapsedMonths,
      executiveActionPrescribed: true,
      ordinaryActionPrescribed: false,
      applicableYearsLimit: ordinaryYearsLimit,
      executiveYearsLimit,
      interruptionRiskDetected: false,
      prescriptionLegalBasis: basis,
      summaryPlainSpanish: `La vía ejecutiva rápida (${executiveYearsLimit} año/s) estaría vencida, pero la acción ordinaria (${ordinaryYearsLimit} años) aún se encuentra vigente (${elapsedYears} años transcurridos). Podés exigir liquidación detallada y denunciar cualquier acoso.`,
      preventiveWarning:
        'No aceptes acuerdos verbales ni amenazas de embargo inmediato. Exigí siempre el detalle discriminado de capital, intereses y gastos.',
      effectiveStartDate
    };
  }

  // Case 5: Active / enforceable obligation
  return {
    status: 'DEUDA_VIGENTE',
    severityColor: 'YELLOW',
    elapsedYears,
    elapsedMonths,
    executiveActionPrescribed: executiveYearsLimit ? false : null,
    ordinaryActionPrescribed: false,
    applicableYearsLimit: ordinaryYearsLimit,
    executiveYearsLimit,
    interruptionRiskDetected: false,
    prescriptionLegalBasis: basis,
    summaryPlainSpanish: `La deuda se encuentra dentro del plazo legal vigente (${elapsedYears} años transcurridos de ${ordinaryYearsLimit}). Aun así, la ley protege tu trato digno y prohíbe amenazas, intereses abusivos o llamados a terceros.`,
    preventiveWarning:
      'Recordá que ninguna deuda autoriza a un estudio de cobranza a llamar a tu trabajo, familiares o vecinos, ni a debitar tu sueldo sin autorización (Com. BCRA "A" 6909).',
    effectiveStartDate
  };
}
