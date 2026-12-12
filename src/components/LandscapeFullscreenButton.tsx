import React from 'react';
import { Maximize2, Minimize2, RotateCw } from 'lucide-react';
import { useLandscapeFullscreen } from '../hooks/useLandscapeFullscreen';

interface LandscapeFullscreenButtonProps {
  variant?: 'topbar' | 'hud' | 'menu';
}

export const LandscapeFullscreenButton: React.FC<
  LandscapeFullscreenButtonProps
> = ({ variant = 'topbar' }) => {
  const {
    isFullscreen,
    orientationNotice,
    toggleLandscapeFullscreen,
    dismissNotice,
  } = useLandscapeFullscreen();

  const label = isFullscreen
    ? 'Sair da Tela Cheia'
    : 'Tela Cheia Horizontal';

  const buttonNode =
    variant === 'hud' ? (
      <button
        type="button"
        onClick={toggleLandscapeFullscreen}
        aria-label={label}
        title={label}
        className={`min-h-[34px] md:min-h-[42px] px-2.5 md:px-3 py-1 md:py-2 rounded-lg border text-[11px] md:text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
          isFullscreen
            ? 'border-[#62e6b8]/60 bg-[#102219]/92 text-[#d8f4e4]'
            : 'border-white/15 bg-[#0b110e]/92 hover:border-[#c89b4b]/50 text-[#e7e2d4]'
        }`}
      >
        {isFullscreen ? (
          <Minimize2 className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#62e6b8] shrink-0" />
        ) : (
          <Maximize2 className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#c89b4b] shrink-0" />
        )}
        <span className="hidden xl:inline">{label}</span>
      </button>
    ) : variant === 'menu' ? (
      <button
        type="button"
        onClick={toggleLandscapeFullscreen}
        aria-label={label}
        className={`min-h-[44px] px-4 py-2.5 rounded-lg border text-xs sm:text-sm font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#c89b4b] ${
          isFullscreen
            ? 'border-[#62e6b8]/55 bg-[#102219]/90 text-[#dff7ea]'
            : 'border-[#b58938]/40 bg-[#0e1511]/90 hover:border-[#c89b4b] hover:bg-[#17211a] text-[#e7e2d4]'
        }`}
      >
        <span className="flex items-center gap-2">
          <RotateCw className="w-4 h-4 text-[#c89b4b] shrink-0" />
          <span>{label}</span>
        </span>
        {isFullscreen ? (
          <Minimize2 className="w-4 h-4 text-[#62e6b8] shrink-0" />
        ) : (
          <Maximize2 className="w-4 h-4 text-[#c89b4b] shrink-0" />
        )}
      </button>
    ) : (
      <button
        type="button"
        onClick={toggleLandscapeFullscreen}
        aria-label={label}
        title={label}
        className={`min-h-[44px] px-3.5 py-2 flex items-center gap-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#c89b4b] ${
          isFullscreen
            ? 'border-[#62e6b8]/60 bg-[#102419]/90 text-[#dff7ea]'
            : 'border-[#b58938]/35 bg-[#0d1410]/85 text-[#e7e2d4] hover:border-[#c89b4b] hover:bg-[#16201a]'
        }`}
      >
        {isFullscreen ? (
          <Minimize2 className="w-4 h-4 text-[#62e6b8]" />
        ) : (
          <Maximize2 className="w-4 h-4 text-[#c89b4b]" />
        )}
        <span className="hidden sm:inline">{label}</span>
      </button>
    );

  return (
    <>
      {buttonNode}
      {orientationNotice && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 max-w-xs rounded-lg border border-[#c89b4b]/60 bg-[#0d1410]/95 px-3.5 py-2.5 text-xs text-[#f4efe2] shadow-xl flex items-center gap-2.5"
        >
          <RotateCw className="w-4 h-4 text-[#c89b4b] shrink-0" />
          <span className="leading-snug">{orientationNotice}</span>
          <button
            type="button"
            onClick={dismissNotice}
            aria-label="Dispensar aviso de orientação"
            className="text-[#a6a293] hover:text-white text-xs font-semibold cursor-pointer px-1"
          >
            OK
          </button>
        </div>
      )}
    </>
  );
};
