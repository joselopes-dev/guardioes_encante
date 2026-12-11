import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Erro inesperado durante a renderização.',
    };
  }

  override componentDidCatch(error: Error): void {
    console.error('[Guardiões do Encante] Erro capturado pelo ErrorBoundary:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetLocalData = () => {
    try {
      window.localStorage.removeItem('guardioes_do_encante_save_v1');
      window.localStorage.removeItem('guardioes_do_encante_save_backup_v1');
      window.localStorage.removeItem('guardioes_do_encante_settings_v1');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  override render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full bg-[#090d0b] text-[#e7e2d4] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl border border-[#b58938]/45 bg-[#0f1612] p-6 space-y-4 shadow-2xl">
          <p className="text-xs uppercase tracking-wider text-[#c89b4b] font-semibold">
            Guardiões do Encante
          </p>
          <h1 className="font-display text-xl text-[#f4efe2]">
            Não foi possível exibir a tela atual
          </h1>
          <p className="text-sm text-[#cfc8b6] leading-relaxed">
            Ocorreu uma falha inesperada ao carregar os dados da expedição. Você pode
            recarregar a página ou limpar o progresso salvo localmente para iniciar de forma limpa.
          </p>
          {this.state.errorMessage && (
            <p className="text-xs font-mono-tabular text-[#d97a6c] bg-black/35 border border-white/10 rounded-lg px-3 py-2 break-words">
              {this.state.errorMessage}
            </p>
          )}
          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Recarregar Jogo
            </button>
            <button
              type="button"
              onClick={this.handleResetLocalData}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-white/20 bg-[#141d18] hover:bg-[#1c2821] text-xs sm:text-sm text-[#e7e2d4] cursor-pointer"
            >
              Limpar Save Local e Reiniciar
            </button>
          </div>
        </div>
      </div>
    );
  }
}
