import React from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { CloudBallMascot } from './CloudBallMascot';

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Prevents blank white crashes if local storage or unexpected runtime errors occur.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Timora runtime error:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetCache = () => {
    try {
      localStorage.removeItem('timora-storage-v1');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full bg-[#F7F6F2] flex items-center justify-center p-6">
        <div className="w-full max-w-[360px] rounded-[32px] bg-white border border-neutral-200/80 p-7 text-center shadow-xl">
          <div className="flex justify-center">
            <CloudBallMascot variant="comfort" size={120} />
          </div>
          <h1 className="font-serif text-[26px] text-[#171717] mt-2">
            Oops, something paused
          </h1>
          <p className="text-[13px] text-neutral-600 mt-1.5 leading-relaxed">
            Timora hit an unexpected bump. Reloading usually fixes it instantly without losing your synced habits.
          </p>
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full h-12 rounded-full bg-[#171717] text-white text-[14.5px] font-bold flex items-center justify-center gap-2 active:scale-95 transition"
            >
              <RefreshCw className="w-4 h-4" />
              Reload App
            </button>
            <button
              type="button"
              onClick={this.handleResetCache}
              className="w-full h-11 rounded-full bg-neutral-100 text-neutral-700 text-[13px] font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Local Cache
            </button>
          </div>
        </div>
      </div>
    );
  }
}
