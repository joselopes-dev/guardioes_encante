import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'menu';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'menu',
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Automatically suppress install UI when running as an installed standalone/fullscreen PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const label = isIOS
    ? 'Instalar no iPhone / iPad'
    : 'Instalar App (PWA)';

  return (
    <>
      {variant === 'topbar' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Instalar Guardiões do Encante como aplicativo PWA"
          className="min-h-[44px] px-3.5 py-2 flex items-center gap-2 rounded-lg border border-[#5ea87b]/45 bg-[#0f1d15]/90 text-xs font-medium text-[#d8f3e1] hover:border-[#62e6b8] hover:bg-[#16291e] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5ea87b]"
        >
          <Download className="w-4 h-4 text-[#62e6b8]" />
          <span className="hidden sm:inline">Instalar App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Instalar Guardiões do Encante como aplicativo PWA"
          className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#5ea87b]/45 bg-[#0f1c15]/90 hover:border-[#62e6b8]/70 hover:bg-[#15281e] text-xs sm:text-sm font-medium text-[#dcf5e4] flex items-center justify-between gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#5ea87b]"
        >
          <span className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#62e6b8] shrink-0" />
            <span>{label}</span>
          </span>
          <Download className="w-4 h-4 text-[#62e6b8] shrink-0" />
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#5ea87b]/40 bg-[#0d1511] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2
                id="pwa-install-guide-title"
                className="font-display text-lg text-[#f4efe2]"
              >
                Instalar Guardiões do Encante
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fechar instruções de instalação"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#a6a293] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-3 text-sm text-[#cfc8b6] leading-relaxed">
                <p>Para instalar no iPhone ou iPad pelo Safari:</p>
                <ol className="list-decimal list-inside space-y-1.5 text-[#e7e2d4]">
                  <li className="flex items-start gap-2">
                    <Share className="w-4 h-4 text-[#62e6b8] mt-1 shrink-0" />
                    <span>
                      Toque no botão <strong>Compartilhar</strong> na barra do
                      Safari.
                    </span>
                  </li>
                  <li>
                    Role para baixo e toque em{' '}
                    <strong>Adicionar à Tela de Início</strong>.
                  </li>
                  <li>
                    Confirme em <strong>Adicionar</strong> para jogar em tela
                    cheia e offline.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-[#cfc8b6] leading-relaxed">
                {isInIframe && (
                  <p className="rounded-lg border border-[#b58938]/35 bg-[#19150b] p-3 text-xs text-[#ebd29a]">
                    A pré-visualização está rodando dentro de um painel
                    incorporado. Abra o aplicativo diretamente na aba principal
                    do navegador para liberar o botão nativo de instalação.
                  </p>
                )}
                <p>
                  No Google Chrome, Microsoft Edge ou Android, abra o menu do
                  navegador (<strong>⋮</strong>) e selecione{' '}
                  <strong>Instalar aplicativo</strong> ou{' '}
                  <strong>Adicionar à tela inicial</strong>.
                </p>
                <p className="text-xs text-[#9c9684]">
                  Após instalado, o jogo abre como aplicativo nativo em tela
                  horizontal e com suporte offline.
                </p>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] font-semibold text-sm cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
