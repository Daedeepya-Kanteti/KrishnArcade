import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('KrishnArcade runtime error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="courtyard-bg min-h-screen w-full flex items-center justify-center p-6 text-cream">
          <div className="max-w-md w-full rounded-2xl border border-amber-300/40 bg-[#1a103b]/95 p-6 text-center shadow-2xl">
            <h1 className="font-display text-2xl font-bold text-amber-200">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-cream-muted break-words">
              {this.state.error.message || 'An unexpected error occurred while loading KrishnArcade.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="arcade-btn arcade-btn-gold mt-5 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              Reload KrishnArcade
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}
