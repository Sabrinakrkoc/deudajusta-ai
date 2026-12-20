import type {
  CompilePdfPayload,
  DemoCaseItem,
  DiagnosisResponse,
  EvaluateRequestPayload
} from '../types/api';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export function getApiDocsUrl(): string {
  return API_BASE_URL ? `${API_BASE_URL}/api-docs` : '/api-docs';
}

export async function fetchDemoCases(): Promise<{ source: string; cases: DemoCaseItem[] }> {
  const res = await fetch(`${API_BASE_URL}/api/v1/demo-cases`);
  if (!res.ok) {
    throw new Error('No se pudieron cargar los casos de prueba.');
  }
  return (await res.json()) as { source: string; cases: DemoCaseItem[] };
}

export async function evaluateCase(
  payload: EvaluateRequestPayload,
  signal?: AbortSignal
): Promise<DiagnosisResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/diagnosis/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal
  });

  if (!res.ok) {
    let message = 'No pudimos completar la evaluación en este momento.';
    try {
      const errData = (await res.json()) as { message?: string };
      if (errData.message) message = errData.message;
    } catch {
      // Keep friendly generic message
    }
    throw new Error(message);
  }

  return (await res.json()) as DiagnosisResponse;
}

export async function downloadLegalPdf(
  payload: CompilePdfPayload,
  fileName: string
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/v1/documents/compile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    throw new Error('No se pudo generar el borrador PDF. Verificá los campos e intentá nuevamente.');
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
