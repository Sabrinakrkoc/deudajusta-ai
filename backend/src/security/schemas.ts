import { z } from 'zod';

export const CreditorCategorySchema = z.enum([
  'TARJETA_CREDITO_BANCARIA',
  'PRESTAMO_PERSONAL',
  'FINTECH_MICROCREDITO',
  'SERVICIO_PUBLICO',
  'EXPENSAS',
  'PAGARE_CONSUMO',
  'DESCONOCIDO'
]);

export const HarassmentChannelSchema = z.enum([
  'WHATSAPP',
  'PHONE_WORKPLACE',
  'THIRD_PARTY',
  'SMS_EMAIL',
  'BANK_DEBIT',
  'FAKE_NOTICE'
]);

export const HarassmentEventSchema = z.object({
  channel: HarassmentChannelSchema,
  messageSnippet: z.string().max(1000).optional(),
  timestamp: z.string().max(40).optional(),
  contactedTarget: z.string().max(80).optional()
});

const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido. Utilice AAAA-MM-DD.');

export const EvaluateRequestSchema = z.object({
  caseUuid: z.string().uuid().optional(),
  creditorCategory: CreditorCategorySchema,
  contractualMoraDate: IsoDateSchema,
  lastPaymentDate: IsoDateSchema.nullable().optional(),
  claimedAmountArs: z.number().min(0).max(1_000_000_000).optional().default(0),
  hasReceivedCourtSummons: z.boolean().default(false),
  acknowledgedDebtRecently: z.boolean().optional().default(false),
  isHypervulnerable: z.boolean().optional().default(false),
  harassmentEvents: z.array(HarassmentEventSchema).max(15).default([]),
  freeTextDescription: z.string().max(2000).optional().default(''),
  postalCode: z
    .string()
    .regex(/^[A-Za-z]?\d{4}[A-Za-z]{0,3}$|^$/, 'Código postal argentino inválido.')
    .optional()
    .default('')
});

export type EvaluateRequestDto = z.infer<typeof EvaluateRequestSchema>;

export const CompileDocumentRequestSchema = z.object({
  templateType: z.enum(['CARTA_DOCUMENTO_PRESCRIPCION_Y_CESE', 'NOTA_STOP_DEBIT_BCRA_6909', 'RECLAMO_TRATO_DIGNO_ART8BIS']),
  humanReviewed: z.literal(true, {
    errorMap: () => ({ message: 'Debés confirmar la revisión humana antes de generar el borrador PDF.' })
  }),
  // Personal fields ONLY injected locally into PDF buffer in RAM and NEVER persisted or sent to LLM
  senderFullName: z.string().min(2).max(120).default('[TU NOMBRE Y APELLIDO]'),
  senderDni: z.string().min(6).max(20).default('[TU DNI]'),
  senderAddress: z.string().min(3).max(160).default('[TU DOMICILIO LEGAL]'),
  creditorName: z.string().min(2).max(120).default('[RAZÓN SOCIAL DEL ACREEDOR / ESTUDIO]'),
  creditorAddress: z.string().max(160).optional().default('[DOMICILIO LEGAL DEL DESTINATARIO]'),
  accountReference: z.string().max(80).optional().default('[N° DE CUENTA / RESUMEN / OPERACIÓN]'),
  contractualMoraDate: IsoDateSchema.optional(),
  claimedAmountArs: z.number().min(0).max(1_000_000_000).optional(),
  violatedStatutes: z.array(z.string().max(180)).max(10).default([]),
  prescriptionBasis: z.array(z.string().max(180)).max(10).default([]),
  summaryFacts: z.string().max(1000).optional().default('')
});

export type CompileDocumentRequestDto = z.infer<typeof CompileDocumentRequestSchema>;

/** Strict Zod schema for validating LLM structured JSON output (OWASP LLM05). */
export const LlmAuditOutputSchema = z.object({
  plainLanguageExplanation: z.string().min(20).max(900),
  recommendedNextSteps: z.array(z.string().min(5).max(220)).min(1).max(5),
  detectedToneRisk: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('LOW'),
  citedChunkCodes: z.array(z.string().max(60)).max(6).default([])
});

export type LlmAuditOutput = z.infer<typeof LlmAuditOutputSchema>;
