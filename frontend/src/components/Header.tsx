import React from 'react';
import { ShieldCheck, Info, RotateCcw, FileCode2 } from 'lucide-react';
import { getApiDocsUrl } from '../services/api';

interface HeaderProps {
  onOpenEthics: () => void;
  onReset: () => void;
  showReset: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onOpenEthics, onReset, showReset }) => {
  return (
    <header className="border-b border-slate-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-2.5 text-left"
          aria-label="Volver al inicio de DeudaJusta AI"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-civic-900 text-white">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-slate-900">
              DeudaJusta AI
            </span>
            <span className="block text-xs font-medium text-slate-600">
              Orientación Legal Gratuita · Argentina
            </span>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-2" aria-label="Navegación principal">
          <button
            type="button"
            onClick={onOpenEthics}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Info className="h-4 w-4 text-civic-700" aria-hidden="true" />
            Privacidad y Ética
          </button>

          <a
            href={getApiDocsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileCode2 className="h-4 w-4 text-slate-600" aria-hidden="true" />
            API OpenAPI
          </a>

          {showReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-md bg-civic-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-civic-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Nueva consulta
            </button>
          )}
        </nav>
      </div>

      {/* Mandatory ethical transparency bar */}
      <div
        role="note"
        className="border-t border-blue-100 bg-blue-50 px-4 py-1.5 text-center text-xs font-medium text-civic-900"
      >
        Herramienta cívica informativa y anónima · <strong>NO sustituye patrocinio letrado matriculado</strong> · Demo académica con datos sintéticos / cero PII en servidor (Ley 25.326).
      </div>
    </header>
  );
};
