import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('ORZEN UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#E5E5E5] bg-[#F6F6F4] p-8 text-center">
            <p className="text-xs tracking-[0.28em] uppercase text-[#767676] mb-3">
              ORZEN ATELIER
            </p>
            <h1 className="font-editorial text-2xl font-medium mb-3">
              Something interrupted your view
            </h1>
            <p className="text-sm text-[#5C5C5C] mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#0B0B0B] text-white text-xs tracking-[0.2em] uppercase hover:bg-[#1F1F1F] transition-colors"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
