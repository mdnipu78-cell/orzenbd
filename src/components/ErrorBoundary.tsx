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
        <div className="min-h-screen bg-[#F5EFE8] text-[#33080E] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#D8C9BA] bg-[#EAE0D4] p-8 text-center">
            <p className="text-xs tracking-[0.28em] uppercase text-[#4A0D15] font-semibold mb-3">
              ORZEN ATELIER
            </p>
            <h1 className="font-editorial text-2xl font-medium mb-3">
              Something interrupted your view
            </h1>
            <p className="text-sm text-[#5D413E] mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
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
