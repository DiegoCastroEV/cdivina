import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Conversa Divina boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F4EE] flex items-center justify-center p-6">
          <div className="sanctuary-paper max-w-md w-full rounded-2xl p-8 text-center border border-[#18253F]/10">
            <h1 className="font-serif text-3xl text-[#18253F] mb-3">
              Um momento de pausa
            </h1>
            <p className="text-sm text-[#5A6070] leading-relaxed mb-6">
              Encontramos uma instabilidade inesperada ao carregar esta página. Você pode tentar
              novamente com calma.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.reload();
              }}
              className="px-5 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] transition-colors cursor-pointer"
            >
              Recarregar o espaço
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
