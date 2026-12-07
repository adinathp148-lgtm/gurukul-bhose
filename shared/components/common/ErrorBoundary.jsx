import React from 'react';
import { RefreshCw, Home, AlertTriangle } from 'lucide-react';

const isChunkLoadError = (error) => {
  const msg = String(error?.message || error || '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('Loading CSS chunk') ||
    msg.includes('Unable to preload CSS')
  );
};

/**
 * Wraps React.lazy imports so stale chunk errors after a fresh Vercel deploy
 * automatically reload the page once to fetch the latest bundle instead of
 * crashing to a blank white screen.
 */
export const lazyWithRetry = (importFn) =>
  React.lazy(async () => {
    const storageKey = 'gurukul_chunk_reload_at';
    try {
      const mod = await importFn();
      try {
        sessionStorage.removeItem(storageKey);
      } catch (e) {}
      return mod;
    } catch (error) {
      if (typeof window !== 'undefined' && isChunkLoadError(error)) {
        try {
          const lastReload = Number(sessionStorage.getItem(storageKey) || '0');
          if (!lastReload || Date.now() - lastReload > 15000) {
            sessionStorage.setItem(storageKey, String(Date.now()));
            window.location.reload();
            return new Promise(() => {});
          }
        } catch (e) {
          window.location.reload();
          return new Promise(() => {});
        }
      }
      throw error;
    }
  });

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('App ErrorBoundary caught:', error, info);
    if (typeof window !== 'undefined' && isChunkLoadError(error)) {
      const storageKey = 'gurukul_chunk_reload_at';
      try {
        const lastReload = Number(sessionStorage.getItem(storageKey) || '0');
        if (!lastReload || Date.now() - lastReload > 15000) {
          sessionStorage.setItem(storageKey, String(Date.now()));
          window.location.reload();
        }
      } catch (e) {}
    }
  }

  handleReload = () => {
    try {
      sessionStorage.removeItem('gurukul_chunk_reload_at');
    } catch (e) {}
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-slate-200 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-gurukul-saffron-600 flex items-center justify-center mx-auto border border-orange-200">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-gurukul-navy-900">
                पृष्ठ लोड करताना अडचण आली
              </h2>
              <p className="text-xs text-slate-500">
                नवीन अपडेटमुळे पृष्ठ पुन्हा लोड करणे आवश्यक आहे. कृपया खालील बटण दाबा.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gurukul-saffron-600 hover:bg-gurukul-saffron-700 text-white text-xs font-bold shadow-md transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>पृष्ठ पुन्हा लोड करा (Reload)</span>
              </button>
              <a
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>मुख्यपृष्ठ</span>
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
