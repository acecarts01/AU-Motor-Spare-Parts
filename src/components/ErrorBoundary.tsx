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
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-16 max-w-lg border border-slate-200 bg-white p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Please refresh the page or return to the homepage. If this happened during an Admin action, ensure you are signed in with a verified Admin Google account.
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.href = '/';
            }}
            className="mt-5 rounded-sm bg-amber-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Return to Storefront
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
