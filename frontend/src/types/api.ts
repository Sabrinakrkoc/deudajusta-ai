export type CreditorCategory =
  | 'TARJETA_CREDITO_BANCARIA'
  | 'PRESTAMO_PERSONAL'
  | 'FINTECH_MICROCREDITO'
  | 'SERVICIO_PUBLICO'
  | 'EXPENSAS'
  | 'PAGARE_CONSUMO'
  | 'DESCONOCIDO';

export type HarassmentChannel =
  | 'WHATSAPP'
  | 'PHONE_WORKPLACE'
  | 'THIRD_PARTY'
  | 'SMS_EMAIL'
  | 'BANK_DEBIT'
  | 'FAKE_NOTICE';

export type DocumentTemplateId =
  | 'CARTA_DOCUMENTO_PRESCRIPCION_Y_CESE'
  | 'NOTA_STOP_DEBIT_BCRA_6909'
  | 'RECLAMO_TRATO_DIGNO_ART8BIS';

export interface HarassmentEventInput {
  channel: HarassmentChannel;
  messageSnippet?: string;
  timestamp?: string;
}

export interface EvaluateRequestPayload {
  creditorCategory: CreditorCategory;
  contractualMoraDate: string;
  lastPaymentDate?: string | null;
  claimedAmountArs?: number;
  hasReceivedCourtSummons: boolean;
  acknowledgedDebtRecently: boolean;
  isHypervulnerable: boolean;
  harassmentEvents: HarassmentEventInput[];
  freeTextDescription: string;
  postalCode: string;
}

export interface LegalAidEntity {
  id: string;
  name: string;
  jurisdiction: string;
  address: string;
  phone: string;
  hours: string;
  website: string;
  services: string[];
  cost: 'GRATUITO';
}

export interface DiagnosisResponse {
  evaluationId: string;
  caseUuid: string;
  timestamp: string;
  disclaimer: string;
  privacyReport: {
    redactionsApplied: number;
    categoriesMasked: string[];
    storedPii: false;
    ttlSeconds: number;
  };
  prescriptionDiagnostic: {
    status: string;
    severityColor: 'GREEN' | 'YELLOW' | 'RED';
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
  };
  harassmentDiagnostic: {
    infractionDetected: boolean;
    infractionSeverity: 'NINGUNA' | 'MODERADA' | 'GRAVE';
    hasUnauthorizedDebit: boolean;
    violatedStatutes: string[];
    findings: Array<{
      channel: HarassmentChannel;
      violationCode: string;
      description: string;
      legalBasis: string;
      severity: 'ALTA' | 'MEDIA';
    }>;
  };
  aiExplanation: {
    plainLanguageExplanation: string;
    recommendedNextSteps: string[];
    detectedToneRisk: 'LOW' | 'MEDIUM' | 'HIGH';
    guardrailNotes: string[];
  };
  citedNorms: Array<{
    chunkCode: string;
    cuerpoLegal: string;
    articulo: string;
    titulo: string;
    fuenteOficialUrl: string;
    sha256Prefix: string;
  }>;
  recommendedActions: Array<{
    actionType: string;
    label: string;
    templateId?: DocumentTemplateId;
    description: string;
  }>;
  referrals: LegalAidEntity[];
  agentTrace: Array<{
    agent: string;
    status: 'OK' | 'BLOCKED' | 'FALLBACK';
    note: string;
  }>;
  executionMetrics: {
    totalLatencyMs: number;
    inferenceMode: string;
    providerModel: string;
    inputTokens: number;
    outputTokens: number;
    tokensConsumed: number;
    estimatedCostUsd: number;
    fallbackTriggered: boolean;
    fallbackReason: string | null;
  };
}

export interface CompilePdfPayload {
  templateType: DocumentTemplateId;
  humanReviewed: true;
  senderFullName: string;
  senderDni: string;
  senderAddress: string;
  creditorName: string;
  creditorAddress: string;
  accountReference: string;
  contractualMoraDate?: string;
  claimedAmountArs?: number;
  violatedStatutes: string[];
  prescriptionBasis: string[];
  summaryFacts?: string;
}

export type TriagePreset = {
  id: string;
  title: string;
  subtitle: string;
  defaultCategory: CreditorCategory;
  defaultChannels: HarassmentChannel[];
};

export interface DemoCaseItem {
  id: string;
  title: string;
  expectedOutcome: string;
  expectedColor: 'GREEN' | 'YELLOW' | 'RED';
  locationLabel: string;
  postalCode: string;
  shortDescription: string;
  payload: EvaluateRequestPayload;
  isSynthetic: true;
}
