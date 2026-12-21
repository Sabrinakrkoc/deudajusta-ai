import React, { useState } from 'react';
import {
  FileDown,
  MapPin,
  Phone,
  Clock,
  ExternalLink,
  AlertCircle,
  Loader2,
  ArrowLeft,
  CheckCircle2
} from 'lucide-react';
import { downloadLegalPdf } from '../services/api';
import type { DiagnosisResponse, DocumentTemplateId } from '../types/api';

interface DocumentsReferralsProps {
  result: DiagnosisResponse;
  onBack: () => void;
}

export const DocumentsReferrals: React.FC<DocumentsReferralsProps> = ({ result, onBack }) => {
  const availableTemplates = result.recommendedActions.filter((a) => a.templateId);

  const [selectedTemplate, setSelectedTemplate] = useState<DocumentTemplateId>(
    availableTemplates[0]?.templateId ?? 'RECLAMO_TRATO_DIGNO_ART8BIS'
  );
  const [senderFullName, setSenderFullName] = useState('');
  const [senderDni, setSenderDni] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [creditorName, setCreditorName] = useState('');
  const [creditorAddress, setCreditorAddress] = useState('');
  const [accountReference, setAccountReference] = useState('');
  const [humanReviewed, setHumanReviewed] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setDownloadSuccess(null);

    if (!humanReviewed) {
      setErrorMessage('Confirmá que revisás este borrador antes de descargarlo (control humano).');
      return;
    }

    setIsDownloading(true);
    try {
      await downloadLegalPdf(
        {
          templateType: selectedTemplate,
          humanReviewed: true,
          senderFullName: senderFullName.trim() || '[TU NOMBRE Y APELLIDO]',
          senderDni: senderDni.trim() || '[TU DNI]',
          senderAddress: senderAddress.trim() || '[TU DOMICILIO LEGAL]',
          creditorName: creditorName.trim() || '[RAZÓN SOCIAL DEL ACREEDOR / ESTUDIO]',
          creditorAddress: creditorAddress.trim() || '[DOMICILIO LEGAL DEL DESTINATARIO]',
          accountReference: accountReference.trim() || '[N° DE CUENTA / OPERACIÓN]',
          contractualMoraDate: result.prescriptionDiagnostic.effectiveStartDate,
          violatedStatutes: result.harassmentDiagnostic.violatedStatutes,
          prescriptionBasis: result.prescriptionDiagnostic.prescriptionLegalBasis
        },
        `DeudaJusta_${selectedTemplate}.pdf`
      );
      setDownloadSuccess('Borrador PDF generado en memoria RAM y descargado. No quedó guardado en el servidor.');
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <section aria-labelledby="docs-heading" className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <button
          type="button"
          onClick={onBack}
          className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-civic-800 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Volver al diagnóstico
        </button>

        <h1 id="docs-heading" className="text-xl font-extrabold text-slate-900">
          Centro de borradores PDF y derivación gratuita
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Los campos opcionales se inyectan exclusivamente en un archivo PDF en memoria RAM y{' '}
          <strong>nunca se guardan en base de datos ni se envían a proveedores de IA</strong>.
          Si preferís dejarlos en blanco, el PDF saldrá con espacios para completar a mano.
        </p>

        {result.prescriptionDiagnostic.status === 'JUICIO_EN_TRAMITE' ? (
          <div className="mt-5 rounded-lg border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-900">
            <strong>Por seguridad procesal:</strong> no habilitamos borradores automáticos de oposición
            cuando existe una cédula judicial real. Utilizá los contactos gratuitos de abajo para recibir
            patrocinio letrado inmediato.
          </div>
        ) : (
          <form onSubmit={handleDownload} className="mt-6 space-y-4">
            <div>
              <label htmlFor="templateSelect" className="block text-sm font-semibold text-slate-800">
                Documento a generar
              </label>
              <select
                id="templateSelect"
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value as DocumentTemplateId)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="CARTA_DOCUMENTO_PRESCRIPCION_Y_CESE">
                  Carta Documento — Oposición por presunta prescripción y cese de acoso
                </option>
                <option value="NOTA_STOP_DEBIT_BCRA_6909">
                  Nota Bancaria de Stop Debit y reintegro 30 días (Com. BCRA &ldquo;A&rdquo; 6909)
                </option>
                <option value="RECLAMO_TRATO_DIGNO_ART8BIS">
                  Reclamo por violación al trato digno (Art. 8 bis Ley 24.240)
                </option>
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="senderName" className="block text-xs font-semibold text-slate-700">
                  Tu nombre (opcional — solo para el PDF)
                </label>
                <input
                  id="senderName"
                  type="text"
                  placeholder="Dejar vacío para completar a mano"
                  value={senderFullName}
                  onChange={(e) => setSenderFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="senderDni" className="block text-xs font-semibold text-slate-700">
                  Tu DNI (opcional — solo para el PDF)
                </label>
                <input
                  id="senderDni"
                  type="text"
                  placeholder="Dejar vacío para completar a mano"
                  value={senderDni}
                  onChange={(e) => setSenderDni(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="senderAddress" className="block text-xs font-semibold text-slate-700">
                  Tu domicilio (opcional)
                </label>
                <input
                  id="senderAddress"
                  type="text"
                  value={senderAddress}
                  onChange={(e) => setSenderAddress(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="creditorName" className="block text-xs font-semibold text-slate-700">
                  Acreedor / estudio de cobranza (opcional)
                </label>
                <input
                  id="creditorName"
                  type="text"
                  placeholder="Ej: Estudio Jurídico X / Banco Y"
                  value={creditorName}
                  onChange={(e) => setCreditorName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="creditorAddress" className="block text-xs font-semibold text-slate-700">
                  Domicilio del destinatario (opcional)
                </label>
                <input
                  id="creditorAddress"
                  type="text"
                  value={creditorAddress}
                  onChange={(e) => setCreditorAddress(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="accountRef" className="block text-xs font-semibold text-slate-700">
                  N° de cuenta / operación (opcional)
                </label>
                <input
                  id="accountRef"
                  type="text"
                  value={accountReference}
                  onChange={(e) => setAccountReference(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
              <input
                type="checkbox"
                checked={humanReviewed}
                onChange={(e) => setHumanReviewed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded"
              />
              <span>
                Comprendo que este archivo es un <strong>borrador orientativo</strong> sujeto a mi revisión humana
                y que, ante dudas o causas judiciales, debo consultar a un profesional o defensoría gratuita.
              </span>
            </label>

            {errorMessage && (
              <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                <AlertCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                {errorMessage}
              </div>
            )}

            {downloadSuccess && (
              <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <CheckCircle2 className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                {downloadSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={isDownloading || !humanReviewed}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Generando PDF en memoria...
                </>
              ) : (
                <>
                  <FileDown className="h-4 w-4" aria-hidden="true" />
                  Descargar borrador PDF
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Free legal aid directory */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-extrabold text-slate-900">
          Asistencia jurídica pública y gratuita recomendada
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Organismos oficiales sin costo para reclamos, mediaciones o patrocinio letrado.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {result.referrals.map((org) => (
            <article key={org.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">{org.name}</h3>
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  {org.cost}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-civic-800">{org.jurisdiction}</p>
              <div className="mt-2 space-y-1 text-xs text-slate-700">
                <p className="flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-500" aria-hidden="true" />
                  {org.address}
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 flex-shrink-0 text-slate-500" aria-hidden="true" />
                  {org.phone}
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 flex-shrink-0 text-slate-500" aria-hidden="true" />
                  {org.hours}
                </p>
              </div>
              <a
                href={org.website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-civic-800 hover:underline"
              >
                Abrir sitio oficial <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
