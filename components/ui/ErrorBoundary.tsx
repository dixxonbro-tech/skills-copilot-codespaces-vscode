'use client';

import { Component, type ReactNode } from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Optional custom fallback. Defaults to the full-page error UI. */
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
  eventId: string | null;
}

/**
 * ZyntunErrorBoundary
 *
 * Production error boundary for the Zyntune dashboard.
 * Captures unexpected render errors, logs them to the console
 * (and optionally to Sentry/Vercel Analytics when configured),
 * and shows a graceful recovery UI instead of a blank screen.
 *
 * Usage:
 *   <ZyntunErrorBoundary>
 *     <ComponentThatMightCrash />
 *   </ZyntunErrorBoundary>
 */
export class ZyntunErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { error: null, eventId: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error, eventId: `err_${Date.now().toString(36)}` };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    // Structured log for Vercel log drain / Sentry
    console.error('[ZyntunErrorBoundary]', {
      error: error.message,
      stack: error.stack,
      componentStack: info.componentStack,
      eventId: this.state.eventId,
      timestamp: new Date().toISOString(),
      url: typeof window !== 'undefined' ? window.location.href : 'SSR',
    });

    // Optional: send to external error tracker
    // import('@sentry/nextjs').then(Sentry => Sentry.captureException(error, { extra: info }));
  }

  handleReset = () => {
    this.setState({ error: null, eventId: null });
  };

  render() {
    const { error, eventId } = this.state;
    const { fallback, children } = this.props;

    if (error) {
      if (fallback) return fallback(error, this.handleReset);

      return (
        <div className="min-h-[400px] flex flex-col items-center justify-center p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-6">
            <AlertCircle className="w-8 h-8 text-rose-400" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
          <p className="text-zinc-400 text-sm max-w-sm mb-6 leading-relaxed">
            Zynn encountered an unexpected error in this component. Your data is safe — try refreshing or returning to the dashboard.
          </p>
          {process.env.NODE_ENV === 'development' && (
            <div className="mb-6 p-4 bg-rose-950/30 border border-rose-500/20 rounded-xl text-left max-w-lg w-full">
              <p className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-2">Dev Error Details</p>
              <p className="text-xs text-rose-300 font-mono break-all">{error.message}</p>
            </div>
          )}
          <div className="flex gap-3">
            <button
              onClick={this.handleReset}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all"
            >
              <RefreshCw className="w-4 h-4" /> Try Again
            </button>
            <a
              href="/dashboard"
              className="flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 text-zinc-300 rounded-xl text-sm font-medium transition-all"
            >
              <Home className="w-4 h-4" /> Dashboard
            </a>
          </div>
          {eventId && (
            <p className="mt-4 text-[10px] text-zinc-600 font-mono">Error ID: {eventId}</p>
          )}
        </div>
      );
    }

    return children;
  }
}

export default ZyntunErrorBoundary;
