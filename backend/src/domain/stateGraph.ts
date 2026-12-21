import crypto from 'node:crypto';
import { type InferenceMode, runAuditExplanation } from '../ai/llmAdapter.js';
import { type RetrievedChunk, retrieveNormativeChunks } from '../ai/ragRetriever.js';
import { maskPii } from '../security/piiMasker.js';
import { inspectPromptInput } from '../security/promptGuard.js';
import type { EvaluateRequestDto } from '../security/schemas.js';
import { detectHarassmentSignals, type HarassmentDiagnostic } from './harassmentDetector.js';
import { evaluatePrescription, type PrescriptionResult } from './prescriptionEngine.js';
import { findReferralsByPostalCode, type LegalAidEntity } from './referrals.js';

export type DocumentTemplateId =
  | 'CARTA_DOCUMENTO_PRESCRIPCION_Y_CESE'
  | 'NOTA_STOP_DEBIT_BCRA_6909'
  | 'RECLAMO_TRATO_DIGNO_ART8BIS';

export interface RecommendedAction {
  actionType: string;
  label: string;
  templateId?: DocumentTemplateId;
  description: string;
}

export interface AgentTraceStep {
  agent: string;
  status: 'OK' | 'BLOCKED' | 'FALLBACK';
  note: string;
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
  prescriptionDiagnostic: PrescriptionResult;
  harassmentDiagnostic: HarassmentDiagnostic;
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
  recommendedActions: RecommendedAction[];
  referrals: LegalAidEntity[];
  agentTrace: AgentTraceStep[];
  executionMetrics: {
    totalLatencyMs: number;
    inferenceMode: InferenceMode;
    providerModel: string;
    inputTokens: number;
    outputTokens: number;
    tokensConsumed: number;
    estimatedCostUsd: number;
    fallbackTriggered: boolean;
    fallbackReason: string | null;
  };
}

/**
 * Guardrail against dangerous AI advice (e.g., advising partial payments on old debt — Art. 2545 CCCN).
 */
function applyLegalEthicalGuardrail(
  text: string,
  prescription: PrescriptionResult
): { safeText: string; notes: string[] } {
  const notes: string[] = [];
  let safeText = text;

  const dangerousPaymentAdvice =
    /(hac[eé]\s+un\s+pago\s+parcial|pag[aá]\s+una\s+cuota\s+m[ií]nima|reconoc[eé]\s+la\s+deuda|acept[aá]\s+el\s+plan\s+telef[oó]nico)/i;

  if (
    dangerousPaymentAdvice.test(safeText) &&
    (prescription.status === 'PRESUNCION_PRESCRIPTO_TOTAL' ||
      prescription.status === 'EJECUTIVA_VENCIDA_ORDINARIA_VIGENTE')
  ) {
    safeText = prescription.summaryPlainSpanish;
    notes.push('Guardrail Ético-Legal activado: se bloqueó una sugerencia riesgosa de pago parcial (Art. 2545 CCCN).');
  }

  notes.push('Citas verificadas contra corpus normativo cerrado con hash SHA-256.');
  return { safeText, notes };
}

function buildDeterministicSteps(
  prescription: PrescriptionResult,
  harassment: HarassmentDiagnostic
): string[] {
  const steps: string[] = [];

  if (prescription.status === 'JUICIO_EN_TRAMITE') {
    steps.push('Acudí de inmediato a una Defensoría Pública o consultorio jurídico gratuito con la cédula judicial recibida.');
    steps.push('No dejes vencer los plazos procesales ni firmes acuerdos sin asistencia letrada.');
    return steps;
  }

  if (prescription.status === 'INTERRUPCION_DETECTADA') {
    steps.push('Detené cualquier pago parcial o promesa escrita hasta revisar el estado real con un abogado gratuito.');
    steps.push('Solicitá por escrito el detalle completo de capital, intereses y cesión (Com. BCRA "A" 7097).');
  }

  if (prescription.status === 'PRESUNCION_PRESCRIPTO_TOTAL') {
    steps.push('Descargá el borrador de Carta Documento de oposición por presunta prescripción y revisalo antes de enviarlo.');
    steps.push('No realices pagos simbólicos ni reconozcas la deuda (Art. 2545 CCCN).');
  }

  if (harassment.hasUnauthorizedDebit) {
    steps.push('Presentá la Nota de Stop Debit ante tu banco para suspender el débito y pedir reintegro dentro de 30 días (Com. BCRA "A" 6909).');
  }

  if (harassment.infractionDetected) {
    steps.push('Guardá capturas de pantalla, fecha, hora y número desde el cual te contactaron como prueba.');
    steps.push('Podés presentar un reclamo gratuito en la Ventanilla Única Federal de Defensa del Consumidor.');
  }

  steps.push('Si necesitás patrocinio legal formal, contactá a la Defensoría o CAJ indicado para tu código postal.');
  return steps.slice(0, 5);
}

/**
 * 5-Agent State Graph Orchestrator (deterministic boundaries + strict LLM containment).
 *   Agent 1: Intake & PII Masker + Prompt Injection Guard
 *   Agent 2: Legal Auditor RAG (deterministic math + SHA-256 corpus + optional LLM explanation)
 *   Agent 3: Ethical / Regulatory Guardrail
 *   Agent 4: Document Template Selector
 *   Agent 5: Institutional Free Legal Aid Referrer
 */
export async function runDeudaJustaGraph(
  input: EvaluateRequestDto,
  ttlSeconds: number
): Promise<DiagnosisResponse> {
  const startedAt = Date.now();
  const caseUuid = input.caseUuid ?? crypto.randomUUID();
  const evaluationId = `eval_${crypto.randomBytes(5).toString('hex')}`;
  const agentTrace: AgentTraceStep[] = [];

  // ---- AGENT 1: Intake, PII Masking & Prompt Injection Guard ----
  const combinedSnippets = [
    input.freeTextDescription ?? '',
    ...input.harassmentEvents.map((e) => e.messageSnippet ?? '')
  ]
    .filter(Boolean)
    .join('\n');

  const piiResult = maskPii(combinedSnippets);
  const guardResult = inspectPromptInput(piiResult.maskedText);

  agentTrace.push({
    agent: 'Agente 1 · Intake & Sanitizador PII',
    status: guardResult.safe ? 'OK' : 'BLOCKED',
    note: guardResult.safe
      ? `Sanitización completada (${piiResult.redactionCount} dato/s enmascarado/s antes de procesar).`
      : `Alerta OWASP LLM01: ${guardResult.reason} Se omitió el envío al modelo de IA.`
  });

  // ---- AGENT 2: Deterministic Prescription + Harassment + Closed-Corpus RAG ----
  const prescription = evaluatePrescription({
    creditorCategory: input.creditorCategory,
    contractualMoraDate: input.contractualMoraDate,
    lastPaymentDate: input.lastPaymentDate,
    hasReceivedCourtSummons: input.hasReceivedCourtSummons,
    acknowledgedDebtRecently: input.acknowledgedDebtRecently
  });

  const maskedEvents = input.harassmentEvents.map((ev) => ({
    ...ev,
    messageSnippet: ev.messageSnippet ? maskPii(ev.messageSnippet).maskedText : undefined
  }));

  const harassment = detectHarassmentSignals(
    maskedEvents,
    guardResult.safe ? piiResult.maskedText : ''
  );

  const chunks: RetrievedChunk[] = retrieveNormativeChunks({
    queryText: guardResult.safe ? piiResult.maskedText : input.creditorCategory,
    creditorCategory: input.creditorCategory,
    hasHarassment: harassment.infractionDetected,
    hasUnauthorizedDebit: harassment.hasUnauthorizedDebit,
    isHypervulnerable: Boolean(input.isHypervulnerable),
    topK: 4
  });

  const deterministicSteps = buildDeterministicSteps(prescription, harassment);

  const llmResult = guardResult.safe
    ? await runAuditExplanation({
        sanitizedXmlInput: guardResult.sanitizedXmlInput,
        deterministicSummary: prescription.summaryPlainSpanish,
        deterministicSteps,
        prescriptionStatus: prescription.status,
        applicableYearsLimit: prescription.applicableYearsLimit,
        elapsedYears: prescription.elapsedYears,
        harassmentSeverity: harassment.infractionSeverity,
        chunks
      })
    : {
        output: {
          plainLanguageExplanation: `${prescription.summaryPlainSpanish} (Nota de seguridad: el texto libre contenía patrones sospechosos y no fue enviado a IA externa.)`,
          recommendedNextSteps: deterministicSteps,
          detectedToneRisk: 'HIGH' as const,
          citedChunkCodes: chunks.map((c) => c.chunkCode)
        },
        mode: 'DETERMINISTIC_FALLBACK' as const,
        providerModel: 'rules-engine-ts-v1 (prompt-guard)',
        inputTokens: 0,
        outputTokens: 0,
        estimatedCostUsd: 0,
        fallbackTriggered: true,
        fallbackReason: guardResult.matchedRule ?? 'PROMPT_INJECTION_BLOCKED'
      };

  agentTrace.push({
    agent: 'Agente 2 · Auditor Jurídico RAG',
    status: llmResult.fallbackTriggered ? 'FALLBACK' : 'OK',
    note: `Estado: ${prescription.status} | Modo: ${llmResult.mode} (${llmResult.providerModel}) | Chunks SHA-256: ${chunks.length}.`
  });

  // ---- AGENT 3: Ethical / Regulatory Guardrail ----
  const guardrail = applyLegalEthicalGuardrail(
    llmResult.output.plainLanguageExplanation,
    prescription
  );
  agentTrace.push({
    agent: 'Agente 3 · Guardrail Ético-Normativo',
    status: 'OK',
    note: guardrail.notes.join(' ')
  });

  // ---- AGENT 4: Document Template Selection (Deterministic Safety Gate) ----
  const recommendedActions: RecommendedAction[] = [];

  if (prescription.status === 'JUICIO_EN_TRAMITE') {
    recommendedActions.push({
      actionType: 'DERIVACION_URGENTE_LETRADA',
      label: 'Derivación urgente a patrocinio gratuito',
      description:
        'Por seguridad procesal, NO generamos cartas de oposición cuando ya existe una cédula judicial real. Acudí a un abogado gratuito de inmediato.'
    });
  } else if (prescription.status === 'PRESUNCION_PRESCRIPTO_TOTAL') {
    recommendedActions.push({
      actionType: 'EMITIR_CARTA_DOCUMENTO_OPOSICION',
      label: 'Generar borrador de Carta Documento (Prescripción y Cese)',
      templateId: 'CARTA_DOCUMENTO_PRESCRIPCION_Y_CESE',
      description:
        'Borrador homologado invocando presunta prescripción, negativa de deuda y cese de hostigamiento (Ley 24.240 Art. 8 bis).'
    });
  }

  if (harassment.hasUnauthorizedDebit) {
    recommendedActions.push({
      actionType: 'EMITIR_NOTA_STOP_DEBIT',
      label: 'Generar Nota Formal de Stop Debit (BCRA Com. "A" 6909)',
      templateId: 'NOTA_STOP_DEBIT_BCRA_6909',
      description:
        'Solicitud para presentar en tu banco ordenando la baja del débito automático y el reintegro dentro de 30 días corridos.'
    });
  }

  if (harassment.infractionDetected && prescription.status !== 'JUICIO_EN_TRAMITE') {
    recommendedActions.push({
      actionType: 'EMITIR_RECLAMO_TRATO_DIGNO',
      label: 'Generar borrador de Reclamo por Trato Digno (Art. 8 bis LDC)',
      templateId: 'RECLAMO_TRATO_DIGNO_ART8BIS',
      description:
        'Escrito listo para revisar y presentar ante Defensa del Consumidor / estudio de cobranza intimando el cese inmediato.'
    });
  }

  agentTrace.push({
    agent: 'Agente 4 · Redactor Documental (Selector)',
    status: 'OK',
    note: `${recommendedActions.filter((a) => a.templateId).length} plantilla/s determinista/s habilitada/s para revisión humana.`
  });

  // ---- AGENT 5: Institutional Free Legal Aid Referrer ----
  const referrals = findReferralsByPostalCode(input.postalCode);
  agentTrace.push({
    agent: 'Agente 5 · Derivador Institucional',
    status: 'OK',
    note: `${referrals.length} organismo/s oficial/es gratuito/s sugerido/s${input.postalCode ? ` para CP ${input.postalCode}` : ' (cobertura nacional)'}.`
  });

  const totalLatencyMs = Date.now() - startedAt;

  return {
    evaluationId,
    caseUuid,
    timestamp: new Date().toISOString(),
    disclaimer:
      'Orientación legal ciudadana gratuita basada en normativa argentina vigente. NO sustituye patrocinio letrado matriculado ni constituye dictamen judicial.',
    privacyReport: {
      redactionsApplied: piiResult.redactionCount,
      categoriesMasked: piiResult.categoriesFound,
      storedPii: false,
      ttlSeconds
    },
    prescriptionDiagnostic: prescription,
    harassmentDiagnostic: harassment,
    aiExplanation: {
      plainLanguageExplanation: guardrail.safeText,
      recommendedNextSteps: llmResult.output.recommendedNextSteps,
      detectedToneRisk: llmResult.output.detectedToneRisk,
      guardrailNotes: guardrail.notes
    },
    citedNorms: chunks.map((c) => ({
      chunkCode: c.chunkCode,
      cuerpoLegal: c.cuerpoLegal,
      articulo: c.articulo,
      titulo: c.titulo,
      fuenteOficialUrl: c.fuenteOficialUrl,
      sha256Prefix: c.hashSha256.slice(0, 12)
    })),
    recommendedActions,
    referrals,
    agentTrace,
    executionMetrics: {
      totalLatencyMs,
      inferenceMode: llmResult.mode,
      providerModel: llmResult.providerModel,
      inputTokens: llmResult.inputTokens,
      outputTokens: llmResult.outputTokens,
      tokensConsumed: llmResult.inputTokens + llmResult.outputTokens,
      estimatedCostUsd: llmResult.estimatedCostUsd,
      fallbackTriggered: llmResult.fallbackTriggered,
      fallbackReason: llmResult.fallbackReason
    }
  };
}
