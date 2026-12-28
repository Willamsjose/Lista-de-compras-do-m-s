import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { FIREBASE_CONSOLE_QUOTA_URL, isQuotaExceededError } from '../firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  isQuota: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
    isQuota: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    const quota = isQuotaExceededError(error);
    let friendly = 'Ocorreu um erro inesperado ao sincronizar a lista.';
    if (quota) {
      friendly =
        'O limite diário gratuito do banco de dados foi atingido. A cota é renovada automaticamente à meia-noite (horário do Pacífico).';
    } else if (error.message.toLowerCase().includes('insufficient permissions')) {
      friendly = 'Você não tem permissão para acessar esta lista com a conta atual.';
    }
    return {
      hasError: true,
      message: friendly,
      isQuota: quota,
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary capturou erro:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#F6F6F3] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2E4DD] p-6 text-center shadow-sm">
            <h1 className="text-lg font-bold text-[#1F2421]">Não foi possível carregar a lista</h1>
            <p className="text-sm text-[#565E57] mt-2 leading-relaxed">{this.state.message}</p>

            <div className="mt-5 flex flex-col gap-2">
              {this.state.isQuota && (
                <a
                  href={FIREBASE_CONSOLE_QUOTA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 rounded-xl border border-[#D4D8D0] text-sm font-semibold text-[#1F2421] hover:bg-[#F3F4F0] inline-flex items-center justify-center"
                >
                  Ver uso no console Firebase
                </a>
              )}
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[46px] px-5 rounded-xl bg-[#1F2421] hover:bg-[#313834] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Tentar novamente</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
