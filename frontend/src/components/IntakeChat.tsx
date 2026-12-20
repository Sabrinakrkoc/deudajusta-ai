import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  AlertCircle,
  Loader2,
  XCircle,
  ArrowLeft,
  Send
} from 'lucide-react';
import { maskPiiInBrowser } from '../security/piiMasker';
import type {
  CreditorCategory,
  EvaluateRequestPayload,
  HarassmentChannel,
  TriagePreset
} from '../types/api';

const CATEGORY_OPTIONS: Array<{ value: CreditorCategory; label: string }> = [
  { value: 'TARJETA_CREDITO_BANCARIA', label: 'Tarjeta de crédito bancaria (1 año ejec. / 3 años ord.)' },
  { value: 'PRESTAMO_PERSONAL', label: 'Préstamo personal bancario (5 años)' },
  { value: 'FINTECH_MICROCREDITO', label: 'App / microcrédito fintech (5 años + Com. BCRA)' },
  { value: 'SERVICIO_PUBLICO', label: 'Servicio público (luz, gas, internet, tel. — 2 años)' },
  { value: 'EXPENSAS', label: 'Expensas comunes (2 años)' },
  { value: 'PAGARE_CONSUMO', label: 'Pagaré de consumo (Ley 24.240 Art. 36)' },
  { value: 'DESCONOCIDO', label: 'No estoy seguro / estudio de cobranza externo' }
];

const CHANNEL_OPTIONS: Array<{ value: HarassmentChannel; label: string }> = [
  { value: 'WHATSAPP', label: 'WhatsApp / SMS intimidatorio' },
  { value: 'PHONE_WORKPLACE', label: 'Llamados a mi lugar de trabajo' },
  { value: 'THIRD_PARTY', label: 'Llamados a familiares o vecinos' },
  { value: 'BANK_DEBIT', label: 'Débito automático no autorizado en sueldo/jubilación' },
  { value: 'FAKE_NOTICE', label: 'Carta o aviso con apariencia de orden judicial' },
  { value: 'SMS_EMAIL', label: 'Emails / mensajes fuera de horario hábil' }
];

interface IntakeChatProps {
  preset: TriagePreset;
  initialPayload?: EvaluateRequestPayload | null;
  isLoading: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onCancel: () => void;
  onSubmit: (payload: EvaluateRequestPayload) => void;
}

export const IntakeChat: React.FC<IntakeChatProps> = ({
  preset,
  initialPayload,
  isLoading,
  errorMessage,
  onBack,
  onCancel,
  onSubmit
}) => {
  const [creditorCategory, setCreditorCategory] = useState<CreditorCategory>(
    initialPayload?.creditorCategory ?? preset.defaultCategory
  );
  const [contractualMoraDate, setContractualMoraDate] = useState(
    initialPayload?.contractualMoraDate ?? '2021-05-10'
  );
  const [hasPaidAfterMora, setHasPaidAfterMora] = useState(
    Boolean(initialPayload?.acknowledgedDebtRecently || initialPayload?.lastPaymentDate)
  );
  const [lastPaymentDate, setLastPaymentDate] = useState(
    initialPayload?.lastPaymentDate ?? ''
  );
  const [claimedAmountArs, setClaimedAmountArs] = useState(
    initialPayload?.claimedAmountArs ? String(initialPayload.claimedAmountArs) : ''
  );
  const [hasReceivedCourtSummons, setHasReceivedCourtSummons] = useState(
    Boolean(initialPayload?.hasReceivedCourtSummons)
  );
  const [isHypervulnerable, setIsHypervulnerable] = useState(
    Boolean(initialPayload?.isHypervulnerable)
  );
  const [selectedChannels, setSelectedChannels] = useState<HarassmentChannel[]>(
    initialPayload?.harassmentEvents?.length
      ? Array.from(new Set(initialPayload.harassmentEvents.map((e) => e.channel)))
      : preset.defaultChannels
  );
  const [outOfHours, setOutOfHours] = useState(
    Boolean(initialPayload?.harassmentEvents?.some((e) => Boolean(e.timestamp)))
  );
  const [freeText, setFreeText] = useState(initialPayload?.freeTextDescription ?? '');
  const [postalCode, setPostalCode] = useState(initialPayload?.postalCode ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Live Edge (client-side) PII masking preview
  const edgeMask = useMemo(() => maskPiiInBrowser(freeText), [freeText]);

  const toggleChannel = (ch: HarassmentChannel) => {
    setSelectedChannels((prev) =>
      prev.includes(ch) ? prev.filter((item) => item !== ch) : [...prev, ch]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(contractualMoraDate)) {
      setValidationError('Ingresá una fecha aproximada válida (AAAA-MM-DD).');
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    if (contractualMoraDate > todayStr) {
      setValidationError('La fecha de mora no puede ser futura.');
      return;
    }

    if (hasPaidAfterMora && lastPaymentDate && lastPaymentDate > todayStr) {
      setValidationError('La fecha del último pago no puede ser futura.');
      return;
    }

    if (postalCode && !/^[A-Za-z]?\d{4}[A-Za-z]{0,3}$/.test(postalCode.trim())) {
      setValidationError('El código postal debe tener 4 dígitos (ej. 1870 o C1000).');
      return;
    }

    // Build payload using ONLY the already-masked text from Edge NLP
    const maskedDescription = edgeMask.maskedText;
    const timestamp = outOfHours ? '2026-12-19T22:45:00-03:00' : undefined;

    const payload: EvaluateRequestPayload = {
      creditorCategory,
      contractualMoraDate,
      lastPaymentDate: hasPaidAfterMora && lastPaymentDate ? lastPaymentDate : null,
      claimedAmountArs: claimedAmountArs ? Number(claimedAmountArs) : 0,
      hasReceivedCourtSummons,
      acknowledgedDebtRecently: hasPaidAfterMora,
      isHypervulnerable,
      harassmentEvents: selectedChannels.map((channel) => ({
        channel,
        messageSnippet: maskedDescription || undefined,
        timestamp
      })),
      freeTextDescription: maskedDescription,
      postalCode: postalCode.trim()
    };

    onSubmit(payload);
  };

  return (
    <section aria-labelledby="intake-heading" className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-civic-800 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Cambiar motivo
          </button>
          <h1 id="intake-heading" className="text-xl font-extrabold text-slate-900">
            Contanos brevemente tu situación
          </h1>
          <p className="text-xs text-slate-600">Caso elegido: {preset.title}</p>
        </div>

        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900"
          role="status"
        >
          <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          PII Masking Local Activo
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="creditorCategory" className="block text-sm font-semibold text-slate-800">
              Tipo de deuda o acreedor
            </label>
            <select
              id="creditorCategory"
              value={creditorCategory}
              onChange={(e) => setCreditorCategory(e.target.value as CreditorCategory)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="contractualMoraDate" className="block text-sm font-semibold text-slate-800">
              ¿Desde cuándo dejaste de pagar? (aprox.)
            </label>
            <input
              id="contractualMoraDate"
              type="date"
              required
              value={contractualMoraDate}
              onChange={(e) => setContractualMoraDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="claimedAmountArs" className="block text-sm font-semibold text-slate-800">
              Monto aproximado reclamado (ARS, opcional)
            </label>
            <input
              id="claimedAmountArs"
              type="number"
              min="0"
              placeholder="Ej: 450000"
              value={claimedAmountArs}
              onChange={(e) => setClaimedAmountArs(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="postalCode" className="block text-sm font-semibold text-slate-800">
              Código postal (para derivación gratuita, opcional)
            </label>
            <input
              id="postalCode"
              type="text"
              maxLength={8}
              placeholder="Ej: 1870, 1425, 5000"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        {/* Critical safety checkboxes */}
        <fieldset className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <legend className="px-1 text-sm font-bold text-slate-900">
            Verificaciones clave de seguridad legal
          </legend>

          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={hasReceivedCourtSummons}
              onChange={(e) => setHasReceivedCourtSummons(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-400"
            />
            <span>
              <strong>Recibí una cédula judicial real</strong> (con número de expediente, juzgado y sello oficial).
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={hasPaidAfterMora}
              onChange={(e) => setHasPaidAfterMora(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-400"
            />
            <span>
              Hice un <strong>pago parcial o acepté un acuerdo/promesa de pago</strong> después de la mora inicial (Art. 2545 CCCN).
            </span>
          </label>

          {hasPaidAfterMora && (
            <div className="ml-6 max-w-xs">
              <label htmlFor="lastPaymentDate" className="block text-xs font-semibold text-slate-700">
                Fecha aproximada de ese último pago
              </label>
              <input
                id="lastPaymentDate"
                type="date"
                value={lastPaymentDate}
                onChange={(e) => setLastPaymentDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
          )}

          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={isHypervulnerable}
              onChange={(e) => setIsHypervulnerable(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-400"
            />
            <span>
              Soy persona <strong>hipervulnerable</strong> (jubilado/a, adulto mayor, asignación social o vulnerabilidad económica grave — Art. 1094 CCCN).
            </span>
          </label>
        </fieldset>

        {/* Harassment channels */}
        <fieldset>
          <legend className="text-sm font-semibold text-slate-800">
            ¿Qué prácticas de cobro sufriste? (marcá todas las que correspondan)
          </legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {CHANNEL_OPTIONS.map((ch) => {
              const checked = selectedChannels.includes(ch.value);
              return (
                <label
                  key={ch.value}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                    checked
                      ? 'border-civic-700 bg-blue-50 text-civic-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleChannel(ch.value)}
                    className="h-4 w-4 rounded"
                  />
                  {ch.label}
                </label>
              );
            })}
          </div>
          <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={outOfHours}
              onChange={(e) => setOutOfHours(e.target.checked)}
              className="h-3.5 w-3.5 rounded"
            />
            Me contactaron de noche (antes de las 8 / después de las 20 hs) o fines de semana.
          </label>
        </fieldset>

        {/* Free text evidence with live Edge PII masking */}
        <div>
          <label htmlFor="freeTextDescription" className="block text-sm font-semibold text-slate-800">
            Pegá el mensaje recibido o contanos qué pasó (opcional, máx. 2000 caracteres)
          </label>
          <textarea
            id="freeTextDescription"
            rows={4}
            maxLength={2000}
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            placeholder='Ej: "Me llamaron al trabajo y me dijeron que si no pago hoy embargan a mi suegra. Soy Juan Pérez, DNI 30.111.222."'
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />

          {edgeMask.redactionCount > 0 && (
            <div
              role="status"
              aria-live="polite"
              className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
            >
              <p className="font-bold">
                Protección PII activa: se ocultaron {edgeMask.redactionCount} dato(s) ({edgeMask.categories.join(', ')}) antes de salir de tu dispositivo.
              </p>
              <p className="mt-1 font-mono text-[11px] text-emerald-800 break-words">
                Texto que realmente se envía: {edgeMask.maskedText}
              </p>
            </div>
          )}
        </div>

        {(validationError || errorMessage) && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-700" aria-hidden="true" />
            <span>{validationError ?? errorMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          {isLoading ? (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-50"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              Cancelar solicitud
            </button>
          ) : (
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Volver
            </button>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-civic-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-civic-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Auditando normativa vigente...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                Evaluar mi caso gratis
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
};
