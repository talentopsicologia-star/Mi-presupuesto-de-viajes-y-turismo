import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocurrió un error inesperado.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let friendly =
        'Ocurrió un problema al sincronizar los datos de tu cuenta.';
      if (this.state.errorMessage.includes('Quota exceeded')) {
        friendly =
          'Se alcanzó el límite diario gratuito de Firestore. La cuota se restablece a medianoche (hora del Pacífico).';
      } else if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendly =
          'No tienes permisos suficientes para realizar esta operación en la base de datos.';
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0B0F1A] p-4 text-slate-100">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-[#131A2B] p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-lg font-bold text-white">
              Algo salió mal
            </h1>
            <p className="mt-2 text-sm text-slate-300">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#5B3DF5] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4B2EE0]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Recargar aplicación</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
