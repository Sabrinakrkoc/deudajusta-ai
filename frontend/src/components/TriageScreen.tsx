import React from 'react';
import {
  PhoneOff,
  CreditCard,
  Landmark,
  Scale,
  AlertTriangle,
  Lock,
  ArrowRight
} from 'lucide-react';
import type { TriagePreset } from '../types/api';

const PRESETS: TriagePreset[] = [
  {
    id: 'acoso',
    title: 'Me llaman o amenazan a mí, mi familia o mi trabajo',
    subtitle: 'Posible violación al Art. 8 bis Ley 24.240 y Com. BCRA "A" 7097.',
    defaultCategory: 'TARJETA_CREDITO_BANCARIA',
    defaultChannels: ['PHONE_WORKPLACE', 'WHATSAPP']
  },
  {
    id: 'vieja',
    title: 'Me cobran una deuda de tarjeta o préstamo muy vieja',
    subtitle: 'Auditamos prescripción: 1/3 años (tarjetas), 2 años (servicios) o 5 años (préstamos).',
    defaultCategory: 'TARJETA_CREDITO_BANCARIA',
    defaultChannels: ['WHATSAPP']
  },
  {
    id: 'debito',
    title: 'Me descuentan dinero del sueldo o jubilación sin permiso',
    subtitle: 'Derecho a Stop Debit y reintegro en 30 días (Com. BCRA "A" 6909).',
    defaultCategory: 'PRESTAMO_PERSONAL',
    defaultChannels: ['BANK_DEBIT']
  },
  {
    id: 'judicial',
    title: 'Recibí una carta intimidatoria o cédula judicial',
    subtitle: 'Te orientamos a verificar si es real y te derivamos a asistencia pública gratuita.',
    defaultCategory: 'PAGARE_CONSUMO',
    defaultChannels: ['FAKE_NOTICE']
  }
];

const ICONS: Record<string, React.ReactNode> = {
  acoso: <PhoneOff className="h-6 w-6 text-red-700" aria-hidden="true" />,
  vieja: <CreditCard className="h-6 w-6 text-civic-800" aria-hidden="true" />,
  debito: <Landmark className="h-6 w-6 text-amber-700" aria-hidden="true" />,
  judicial: <Scale className="h-6 w-6 text-slate-800" aria-hidden="true" />
};

interface TriageScreenProps {
  onSelectPreset: (preset: TriagePreset) => void;
}

export const TriageScreen: React.FC<TriageScreenProps> = ({ onSelectPreset }) => {
  return (
    <section aria-labelledby="triage-heading" className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1
          id="triage-heading"
          className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
        >
          ¿Qué situación de deuda o cobranza necesitás revisar hoy?
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-base">
          Elegí una opción para recibir orientación clara bajo la legislación vigente de Argentina,
          generar borradores descargables y encontrar atención jurídica pública gratuita cerca de tu domicilio.
        </p>

        {/* Critical preventive alert (Art. 2545 CCCN) */}
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-lg border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-700" aria-hidden="true" />
          <div>
            <p className="font-bold">Advertencia preventiva importante (Art. 2545 CCCN)</p>
            <p className="mt-0.5">
              Antes de hacer un pago parcial &ldquo;simbólico&rdquo; o aceptar una refinanciación telefónica
              por una deuda vieja, auditá su antigüedad: reconocer la deuda puede reiniciar el plazo de
              prescripción desde cero.
            </p>
          </div>
        </div>

        {/* Emergency triage cards */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5 text-left transition hover:border-civic-700 hover:bg-blue-50"
            >
              <div>
                <div className="mb-3 inline-flex rounded-lg bg-white p-2.5 shadow-sm ring-1 ring-slate-200">
                  {ICONS[preset.id]}
                </div>
                <h2 className="text-base font-bold text-slate-900 group-hover:text-civic-900">
                  {preset.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">{preset.subtitle}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-civic-800">
                Iniciar diagnóstico
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Trust & privacy summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Lock className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            Privacidad en tu navegador
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Tu DNI, CUIT, CBU, email y teléfono se enmascaran localmente antes de enviar la consulta.
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-sm font-bold text-slate-900">Lógica verificable</div>
          <p className="mt-1 text-xs text-slate-600">
            Los plazos legales se calculan con reglas exactas en código, nunca con aproximaciones de IA.
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-sm font-bold text-slate-900">Sin registros ni costos</div>
          <p className="mt-1 text-xs text-slate-600">
            No pedimos contraseñas, no consultamos Veraz/Nosis y los datos temporales expiran en 15 minutos.
          </p>
        </div>
      </div>
    </section>
  );
};
