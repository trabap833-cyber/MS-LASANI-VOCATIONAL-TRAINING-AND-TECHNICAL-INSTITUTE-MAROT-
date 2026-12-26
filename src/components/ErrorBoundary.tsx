import React from 'react';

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
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#06070B] text-[#181613] dark:text-[#F6F4EE] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-2xl glass-card-gold p-8 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#8F620C] dark:text-[#F5DA81]">
              Application Notice
            </h2>
            <p className="text-sm text-[#4A453D] dark:text-[#CBC6BA] leading-relaxed">
              Something interrupted this operation. Please reload or sign in again with an authorized account.
            </p>
            <pre className="text-xs font-mono-num bg-[#F4EFE4] dark:bg-[#08090E] border border-black/10 dark:border-white/10 rounded-lg p-3 overflow-x-auto text-amber-800 dark:text-amber-300">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg btn-gold text-sm font-semibold"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
