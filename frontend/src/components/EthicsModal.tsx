import React from 'react';
import { X, Shield, Scale, Lock, Eye } from 'lucide-react';

interface EthicsModalProps {
  open: boolean;
  onClose: () => void;
}

export const EthicsModal: React.FC<EthicsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ethics-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
          <h2 id="ethics-title" className="text-lg font-extrabold text-slate-900">
            Seguridad, Privacidad y Ética de IA
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Cerrar ventana de privacidad y ética"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm text-slate-700">
          <div className="flex items-start gap-3">
            <Scale className="mt-0.5 h-5 w-5 flex-shrink-0 text-civic-800" aria-hidden="true" />
            <div>
              <h3 className="font-bold text-slate-900">Alcance ético y control humano</h3>
              <p className="mt-0.5 text-xs leading-relaxed">
                DeudaJusta AI ofrece orientación ciudadana y borradores tipo. No reemplaza a un
                abogado matriculado ni envía intimaciones de forma autónoma (human-in-the-loop).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <h3 className="font-bold text-slate-900">Ley 25.326, GDPR y minimización de datos</h3>
              <p className="mt-0.5 text-xs leading-relaxed">
                Los identificadores personales (DNI, CUIT, CBU, teléfonos, emails, nombres) se
                enmascaran localmente en tu navegador y nuevamente en el servidor. No guardamos PII
                en base de datos ni en logs. Las sesiones anónimas expiran en 15 minutos (TTL).
                Los borradores PDF se generan solo en memoria RAM.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <h3 className="font-bold text-slate-900">Defensa OWASP LLM &amp; API</h3>
              <p className="mt-0.5 text-xs leading-relaxed">
                Validación estricta con Zod, delimitadores XML y bloqueo de Prompt Injection (LLM01),
                enmascaramiento PII (LLM02), salidas tipadas (LLM05), corpus cerrado verificado por
                hash SHA-256 (LLM09), rate limiting y circuit breaker financiero (API4), y cabeceras
                Helmet/CORS estricto (API8).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Eye className="mt-0.5 h-5 w-5 flex-shrink-0 text-slate-700" aria-hidden="true" />
            <div>
              <h3 className="font-bold text-slate-900">Transparencia de IA y accesibilidad</h3>
              <p className="mt-0.5 text-xs leading-relaxed">
                Cada resultado muestra qué modo se usó (IA en la nube, SLM local o motor determinista
                de respaldo), los tokens consumidos y los enlaces a Infoleg/BCRA. Interfaz diseñada
                bajo criterios WCAG 2.1 AA para personas hipervulnerables.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-civic-900 px-4 py-2 text-sm font-bold text-white hover:bg-civic-800"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
