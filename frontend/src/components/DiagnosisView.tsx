import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  OctagonAlert,
  ExternalLink,
  ShieldCheck,
  FileText,
  Cpu,
  ChevronRight
} from 'lucide-react';
import type { DiagnosisResponse } from '../types/api';

interface DiagnosisViewProps {
  result: DiagnosisResponse;
  onProceedToDocs: () => void;
  onBackToIntake: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  PRESUNCION_PRESCRIPTO_TOTAL: 'Presunción de prescripción total',
  EJECUTIVA_VENCIDA_ORDINARIA_VIGENTE: 'Acción ejecutiva vencida · ordinaria vigente',
  INTERRUPCION_DETECTADA: 'Alerta: posible interrupción (Art. 2545 CCCN)',
  JUICIO_EN_TRAMITE: 'Urgente: causa judicial en trámite',
  DEUDA_VIGENTE: 'Obligación dentro del plazo legal vigente',
  REVISION_MANUAL: 'Requiere revisión profesional'
};

export const DiagnosisView: React.FC<DiagnosisViewProps> = ({
  result,
  onProceedToDocs,
  onBackToIntake
}) => {
  const { prescriptionDiagnostic: rx, harassmentDiagnostic: hd, executionMetrics: metrics } = result;

  const bannerStyle =
    rx.severityColor === 'GREEN'
      ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
      : rx.severityColor === 'RED'
        ? 'border-red-600 bg-red-50 text-red-950'
        : 'border-amber-500 bg-amber-50 text-amber-950';

  const BannerIcon =
    rx.severityColor === 'GREEN' ? (
      <CheckCircle2 className="h-7 w-7 text-emerald-700" aria-hidden="true" />
    ) : rx.severityColor === 'RED' ? (
      <OctagonAlert className="h-7 w-7 text-red-700" aria-hidden="true" />
    ) : (
      <AlertTriangle className="h-7 w-7 text-amber-700" aria-hidden="true" />
    );

  return (
    <section aria-labelledby="diagnosis-heading" className="space-y-6">
      {/* Main traffic-light verdict */}
      <div className={`rounded-xl border-l-8 p-6 shadow-sm ${bannerStyle}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {BannerIcon}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                Resultado del diagnóstico orientativo
              </p>
              <h1 id="diagnosis-heading" className="text-xl font-extrabold sm:text-2xl">
                {STATUS_LABELS[rx.status] ?? rx.status}
              </h1>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-slate-800 ring-1 ring-slate-300">
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            {metrics.inferenceMode} · {metrics.totalLatencyMs} ms
          </span>
        </div>

        <p className="mt-4 text-sm leading-relaxed">
          {result.aiExplanation.plainLanguageExplanation}
        </p>

        {rx.preventiveWarning && (
          <div className="mt-4 rounded-lg bg-white/70 p-3 text-xs font-semibold text-slate-900 ring-1 ring-slate-300">
            ⚠️ {rx.preventiveWarning}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Next concrete steps */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Pasos recomendados</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            {result.aiExplanation.recommendedNextSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onProceedToDocs}
              className="inline-flex items-center gap-2 rounded-lg bg-civic-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-civic-800"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Ir a borradores y Defensorías
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onBackToIntake}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Ajustar datos
            </button>
          </div>
        </div>

        {/* Harassment / Art. 8 bis findings */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Análisis de trato digno (Art. 8 bis / BCRA)
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                hd.infractionSeverity === 'GRAVE'
                  ? 'bg-red-100 text-red-800'
                  : hd.infractionSeverity === 'MODERADA'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-700'
              }`}
            >
              {hd.infractionDetected ? `Infracción ${hd.infractionSeverity}` : 'Sin señales'}
            </span>
          </div>

          {hd.findings.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">
              No se detectaron patrones explícitos de hostigamiento en los datos cargados.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {hd.findings.map((f, idx) => (
                <li key={idx} className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs">
                  <p className="font-bold text-red-900">{f.description}</p>
                  <p className="mt-0.5 text-red-800">{f.legalBasis}</p>
                </li>
              ))}
            </ul>
          )}

          {/* Privacy summary */}
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-900">
            <ShieldCheck className="h-4 w-4 flex-shrink-0 text-emerald-700" aria-hidden="true" />
            <span>
              Datos enmascarados: <strong>{result.privacyReport.redactionsApplied}</strong> · PII almacenada: <strong>NO</strong> · Purga TTL: {Math.round(result.privacyReport.ttlSeconds / 60)} min.
            </span>
          </div>
        </div>
      </div>

      {/* Cited official norms with SHA-256 prefix */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">
          Fuentes normativas verificadas (corpus cerrado SHA-256)
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {result.citedNorms.map((norm) => (
            <div key={norm.chunkCode} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-slate-900">
                  {norm.cuerpoLegal} — {norm.articulo}
                </p>
                <a
                  href={norm.fuenteOficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-shrink-0 items-center gap-1 font-semibold text-civic-800 hover:underline"
                >
                  Fuente <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
              <p className="mt-1 text-slate-700">{norm.titulo}</p>
              <p className="mt-1 font-mono text-[10px] text-slate-500">
                SHA-256: {norm.sha256Prefix}…
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Expandable transparency trace of 5 agents + metrics */}
      <details className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <summary className="cursor-pointer text-sm font-bold text-slate-900">
          Auditoría técnica: traza de los 5 agentes, tokens y fallback ({metrics.tokensConsumed} tokens · USD ${metrics.estimatedCostUsd.toFixed(5)})
        </summary>
        <div className="mt-4 space-y-2">
          {result.agentTrace.map((step, i) => (
            <div
              key={i}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              <span className="font-bold text-slate-900">{step.agent}</span>
              <span className="text-slate-700">{step.note}</span>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                  step.status === 'OK'
                    ? 'bg-emerald-100 text-emerald-800'
                    : step.status === 'FALLBACK'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-red-100 text-red-800'
                }`}
              >
                {step.status}
              </span>
            </div>
          ))}
          <p className="pt-2 font-mono text-[11px] text-slate-500">
            eval_id={result.evaluationId} | modelo={metrics.providerModel} | fallback={String(metrics.fallbackTriggered)} {metrics.fallbackReason ? `(${metrics.fallbackReason})` : ''} | latencia={metrics.totalLatencyMs}ms
          </p>
        </div>
      </details>
    </section>
  );
};
