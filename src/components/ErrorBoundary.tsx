import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { localizeKnownMessage, translations } from '../i18n/translations';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let display = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(display) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        display = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'op'} on ${parsed.path})` : ''}`;
      }
    } catch {
      // plain error message
    }
    return { hasError: true, message: display };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Gen Z Events ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const lang =
        typeof document !== 'undefined' && document.documentElement.lang === 'ar' ? 'ar' : 'en';
      const dict = translations[lang];
      const localizedMessage =
        this.state.message === 'An unexpected error occurred.'
          ? dict.errorUnexpected
          : localizeKnownMessage(this.state.message, lang);
      return (
        <div
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          className="min-h-screen bg-[#08090C] text-[#F5F6F8] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-[#101218] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="text-lg font-display font-bold text-white">{dict.errorTitle}</h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed break-words">{localizedMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-neutral-200 text-[#08090C] text-sm font-semibold transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              {dict.errorReload}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
