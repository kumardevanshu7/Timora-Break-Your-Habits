import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  confirmingReset: boolean;
}

/**
 * Prevents blank white crashes if local storage or unexpected runtime errors occur.
 * Uses zero-dependency inline SVG so the fallback itself can never double-crash.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, confirmingReset: false };

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('Timora runtime error:', error, info.componentStack);
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleConfirmWipe = () => {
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
          <div className="w-16 h-16 mx-auto rounded-full bg-amber-50 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-amber-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
              />
            </svg>
          </div>
          <h1 className="font-serif text-[26px] text-[#171717] mt-3">
            Oops, something paused
          </h1>
          <p className="text-[13px] text-neutral-600 mt-1.5 leading-relaxed">
            Timora hit an unexpected bump. Reloading usually fixes it without touching your habits.
          </p>
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full h-12 rounded-full bg-[#171717] text-white text-[14.5px] font-bold flex items-center justify-center gap-2 active:scale-95 transition"
            >
              Reload App
            </button>

            {!this.state.confirmingReset ? (
              <button
                type="button"
                onClick={() => this.setState({ confirmingReset: true })}
                className="w-full h-11 rounded-full bg-neutral-100 text-rose-700 text-[13px] font-semibold flex items-center justify-center active:scale-95 transition"
              >
                Erase Local Data &amp; Restart…
              </button>
            ) : (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 space-y-2">
                <p className="text-[11.5px] font-semibold text-rose-800 leading-snug">
                  Warning: This permanently deletes unsynced local habits &amp; streaks on this device.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => this.setState({ confirmingReset: false })}
                    className="flex-1 h-10 rounded-full bg-white border border-neutral-200 text-[12px] font-bold text-neutral-700 active:scale-95 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={this.handleConfirmWipe}
                    className="flex-1 h-10 rounded-full bg-rose-600 text-white text-[12px] font-bold active:scale-95 transition"
                  >
                    Yes, Erase
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}
