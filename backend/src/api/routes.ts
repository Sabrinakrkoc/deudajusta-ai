import { Router, type Request, type Response } from 'express';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { generateLegalDraftPdf } from '../docs/pdfGenerator.js';
import { NORMATIVE_CORPUS, verifyChunkIntegrity } from '../domain/normativeCorpus.js';
import { findReferralsByPostalCode } from '../domain/referrals.js';
import { runDeudaJustaGraph } from '../domain/stateGraph.js';
import { dbService } from '../persistence/database.js';
import { ephemeralStore } from '../persistence/redisStore.js';
import {
  CompileDocumentRequestSchema,
  EvaluateRequestSchema
} from '../security/schemas.js';
import { rateLimiter } from './middleware.js';

export const apiRouter = Router();

const metrics = {
  totalEvaluations: 0,
  totalDocumentsCompiled: 0,
  totalFallbacks: 0,
  totalTokensConsumed: 0,
  totalLatencyMs: 0,
  promptInjectionsBlocked: 0
};

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'deudajusta-ai-backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    dependencies: {
      postgres: dbService.isConnected() ? 'connected' : 'ephemeral-memory-fallback',
      redis: ephemeralStore.isRedisConnected() ? 'connected' : 'ephemeral-memory-ttl',
      aiProvider: env.AI_PROVIDER,
      aiKeyConfigured:
        env.AI_PROVIDER === 'gemini'
          ? Boolean(env.GEMINI_API_KEY)
          : env.AI_PROVIDER === 'anthropic'
            ? Boolean(env.ANTHROPIC_API_KEY)
            : env.AI_PROVIDER === 'ollama'
    }
  });
});

apiRouter.get('/api/v1/metrics', async (_req: Request, res: Response) => {
  const dailySpendUsd = await ephemeralStore.getDailyCostUsd();
  res.status(200).json({
    totalEvaluations: metrics.totalEvaluations,
    totalDocumentsCompiled: metrics.totalDocumentsCompiled,
    totalFallbacks: metrics.totalFallbacks,
    promptInjectionsBlocked: metrics.promptInjectionsBlocked,
    totalTokensConsumed: metrics.totalTokensConsumed,
    averageLatencyMs:
      metrics.totalEvaluations > 0
        ? Math.round(metrics.totalLatencyMs / metrics.totalEvaluations)
        : 0,
    dailySpendUsd,
    dailyBudgetUsd: env.AI_DAILY_BUDGET_USD,
    sessionTtlSeconds: env.SESSION_TTL_SECONDS,
    persistedCasesCount: dbService.getLocalCaseCount(),
    corpusChunksVerified: NORMATIVE_CORPUS.filter(verifyChunkIntegrity).length
  });
});

apiRouter.post('/api/v1/diagnosis/evaluate', rateLimiter, async (req: Request, res: Response) => {
  const parsed = EvaluateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Revisá los campos ingresados antes de evaluar tu caso.',
      details: parsed.error.issues.map((i) => ({
        field: i.path.join('.'),
        issue: i.message
      }))
    });
    return;
  }

  try {
    const diagnosis = await runDeudaJustaGraph(parsed.data, env.SESSION_TTL_SECONDS);

    // Update safe aggregated telemetry (zero PII)
    metrics.totalEvaluations += 1;
    metrics.totalLatencyMs += diagnosis.executionMetrics.totalLatencyMs;
    metrics.totalTokensConsumed += diagnosis.executionMetrics.tokensConsumed;
    if (diagnosis.executionMetrics.fallbackTriggered) metrics.totalFallbacks += 1;
    if (diagnosis.agentTrace.some((s) => s.status === 'BLOCKED')) {
      metrics.promptInjectionsBlocked += 1;
    }

    // Store ONLY anonymized metadata with 15-min TTL
    await dbService.saveAnonymizedCase({
      idCaso: diagnosis.caseUuid,
      tipoAcreedor: parsed.data.creditorCategory,
      fechaMoraDeclarada: parsed.data.contractualMoraDate,
      fechaUltimoPago: parsed.data.lastPaymentDate ?? null,
      montoReclamadoArs: parsed.data.claimedAmountArs ?? 0,
      tieneDemandaJudicial: parsed.data.hasReceivedCourtSummons,
      estadoPrescripcion: diagnosis.prescriptionDiagnostic.status,
      interrupcionDetectada: diagnosis.prescriptionDiagnostic.interruptionRiskDetected,
      infraccionArt8bis: diagnosis.harassmentDiagnostic.infractionDetected,
      codigoPostalArea: parsed.data.postalCode ? parsed.data.postalCode.slice(0, 4) : null,
      modoInferencia: diagnosis.executionMetrics.inferenceMode,
      latenciaMs: diagnosis.executionMetrics.totalLatencyMs,
      tokensConsumidos: diagnosis.executionMetrics.tokensConsumed
    });

    // Save ephemeral session summary in Redis TTL (15 min)
    await ephemeralStore.setWithTtl(
      `case:${diagnosis.caseUuid}`,
      JSON.stringify({
        evaluationId: diagnosis.evaluationId,
        status: diagnosis.prescriptionDiagnostic.status,
        inferenceMode: diagnosis.executionMetrics.inferenceMode
      }),
      env.SESSION_TTL_SECONDS
    );

    logger.info(
      {
        evaluationId: diagnosis.evaluationId,
        status: diagnosis.prescriptionDiagnostic.status,
        inferenceMode: diagnosis.executionMetrics.inferenceMode,
        latencyMs: diagnosis.executionMetrics.totalLatencyMs,
        tokensConsumed: diagnosis.executionMetrics.tokensConsumed,
        piiRedactions: diagnosis.privacyReport.redactionsApplied
      },
      'Diagnosis evaluated'
    );

    res.status(200).json(diagnosis);
  } catch (err) {
    logger.warn({ err: (err as Error).message }, 'Diagnosis business error');
    res.status(400).json({
      error: 'DIAGNOSIS_ERROR',
      message: (err as Error).message
    });
  }
});

apiRouter.post('/api/v1/documents/compile', rateLimiter, async (req: Request, res: Response) => {
  const parsed = CompileDocumentRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Los datos para generar el borrador PDF no son válidos.',
      details: parsed.error.issues.map((i) => ({
        field: i.path.join('.'),
        issue: i.message
      }))
    });
    return;
  }

  // Strictly in-memory PDF compilation — zero PII written to disk or logs
  const pdfBuffer = await generateLegalDraftPdf(parsed.data);
  metrics.totalDocumentsCompiled += 1;

  const fileNameMap: Record<string, string> = {
    CARTA_DOCUMENTO_PRESCRIPCION_Y_CESE: 'DeudaJusta_Carta_Documento_Borrador.pdf',
    NOTA_STOP_DEBIT_BCRA_6909: 'DeudaJusta_Nota_Stop_Debit_BCRA_6909.pdf',
    RECLAMO_TRATO_DIGNO_ART8BIS: 'DeudaJusta_Reclamo_Trato_Digno_Art8bis.pdf'
  };

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${fileNameMap[parsed.data.templateType] ?? 'DeudaJusta_Borrador.pdf'}"`
  );
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.status(200).send(pdfBuffer);
});

apiRouter.get('/api/v1/referrals', (req: Request, res: Response) => {
  const postalCode = typeof req.query.postalCode === 'string' ? req.query.postalCode : '';
  const referrals = findReferralsByPostalCode(postalCode);
  res.status(200).json({
    postalCodeQuery: postalCode.replace(/[^A-Za-z0-9]/g, '').slice(0, 8),
    count: referrals.length,
    referrals
  });
});

apiRouter.get('/api/v1/demo-cases', async (_req: Request, res: Response) => {
  const result = await dbService.listDemoCases();
  res.status(200).json({
    source: result.source,
    syntheticOnly: true,
    count: result.cases.length,
    cases: result.cases
  });
});

apiRouter.get('/api/v1/corpus', (_req: Request, res: Response) => {
  res.status(200).json({
    totalChunks: NORMATIVE_CORPUS.length,
    allVerifiedSha256: NORMATIVE_CORPUS.every(verifyChunkIntegrity),
    chunks: NORMATIVE_CORPUS.map((c) => ({
      chunkCode: c.chunkCode,
      cuerpoLegal: c.cuerpoLegal,
      articulo: c.articulo,
      titulo: c.titulo,
      fuenteOficialUrl: c.fuenteOficialUrl,
      hashSha256: c.hashSha256,
      vigente: c.vigente
    }))
  });
});
