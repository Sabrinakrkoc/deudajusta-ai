import { useRef, useState } from 'react';
import { DiagnosisView } from './components/DiagnosisView';
import { DocumentsReferrals } from './components/DocumentsReferrals';
import { EthicsModal } from './components/EthicsModal';
import { Header } from './components/Header';
import { IntakeChat } from './components/IntakeChat';
import { TriageScreen } from './components/TriageScreen';
import { evaluateCase } from './services/api';
import type {
  DemoCaseItem,
  DiagnosisResponse,
  EvaluateRequestPayload,
  TriagePreset
} from './types/api';

type Step = 'TRIAGE' | 'INTAKE' | 'DIAGNOSIS' | 'DOCS';

export default function App() {
  const [step, setStep] = useState<Step>('TRIAGE');
  const [preset, setPreset] = useState<TriagePreset | null>(null);
  const [initialPayload, setInitialPayload] = useState<EvaluateRequestPayload | null>(null);
  const [result, setResult] = useState<DiagnosisResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ethicsOpen, setEthicsOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleReset = () => {
    abortRef.current?.abort();
    setStep('TRIAGE');
    setPreset(null);
    setInitialPayload(null);
    setResult(null);
    setIsLoading(false);
    setErrorMessage(null);
  };

  const handleSelectPreset = (selected: TriagePreset) => {
    setPreset(selected);
    setInitialPayload(null);
    setErrorMessage(null);
    setStep('INTAKE');
  };

  const handleSelectDemoCase = (demo: DemoCaseItem) => {
    setPreset({
      id: demo.id,
      title: `[Caso Demo Sintético] ${demo.title} — ${demo.locationLabel}`,
      subtitle: demo.shortDescription,
      defaultCategory: demo.payload.creditorCategory,
      defaultChannels: demo.payload.harassmentEvents.map((e) => e.channel)
    });
    setInitialPayload(demo.payload);
    setErrorMessage(null);
    setStep('INTAKE');
  };

  const handleCancelRequest = () => {
    abortRef.current?.abort();
    setIsLoading(false);
    setErrorMessage('Solicitud cancelada por el usuario.');
  };

  const handleSubmitIntake = async (payload: EvaluateRequestPayload) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await evaluateCase(payload, controller.signal);
      setResult(response);
      setStep('DIAGNOSIS');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setErrorMessage((err as Error).message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header
        onOpenEthics={() => setEthicsOpen(true)}
        onReset={handleReset}
        showReset={step !== 'TRIAGE'}
      />

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {step === 'TRIAGE' && (
          <TriageScreen
            onSelectPreset={handleSelectPreset}
            onSelectDemoCase={handleSelectDemoCase}
          />
        )}

        {step === 'INTAKE' && preset && (
          <IntakeChat
            key={preset.id}
            preset={preset}
            initialPayload={initialPayload}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onBack={handleReset}
            onCancel={handleCancelRequest}
            onSubmit={handleSubmitIntake}
          />
        )}

        {step === 'DIAGNOSIS' && result && (
          <DiagnosisView
            result={result}
            onProceedToDocs={() => setStep('DOCS')}
            onBackToIntake={() => setStep('INTAKE')}
          />
        )}

        {step === 'DOCS' && result && (
          <DocumentsReferrals
            result={result}
            onBack={() => setStep('DIAGNOSIS')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-600">
        DeudaJusta AI · Proyecto de Ingeniería Co-Work (UTN FRBA — Entrega 2, Nivel 2) · Demo con datos sintéticos · Normativa verificada: Ley 24.240, Ley 25.065, CCCN, BCRA &amp; Ley 25.326.
      </footer>

      <EthicsModal open={ethicsOpen} onClose={() => setEthicsOpen(false)} />
    </div>
  );
}
