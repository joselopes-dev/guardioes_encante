import React from 'react';

interface GameLogoProps {
  size?: 'hero' | 'compact';
}

export const GameLogo: React.FC<GameLogoProps> = ({ size = 'hero' }) => {
  const isHero = size === 'hero';

  return (
    <div className={`flex flex-col ${isHero ? 'items-start gap-3' : 'items-center gap-1.5'}`}>
      <div className="flex items-center gap-3.5">
        <svg
          viewBox="0 0 64 64"
          className={isHero ? 'w-12 h-12 sm:w-14 sm:h-14 shrink-0' : 'w-8 h-8 shrink-0'}
          fill="none"
          aria-hidden="true"
        >
          {/* Outer brass compass/ring */}
          <circle cx="32" cy="32" r="29" stroke="#b58938" strokeWidth="1.5" strokeOpacity="0.65" />
          <circle cx="32" cy="32" r="24" stroke="#5ea87b" strokeWidth="1" strokeOpacity="0.35" />
          {/* Seringueira leaf & flame silhouette */}
          <path
            d="M32 10C22 20 18 30 22 42C24.5 48.5 29 52 32 54C35 52 39.5 48.5 42 42C46 30 42 20 32 10Z"
            fill="#14231a"
            stroke="#c89b4b"
            strokeWidth="1.6"
          />
          {/* Central vein / spirit spark */}
          <path d="M32 14V51" stroke="#c89b4b" strokeWidth="1.2" strokeOpacity="0.7" />
          <path d="M32 27L24 22M32 34L40 29M32 41L25 36" stroke="#5ea87b" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="32" cy="24" r="3.2" fill="#e5a94c" />
        </svg>

        <div>
          <p className="text-xs tracking-wider text-[#b9ab8a] font-medium">
            Amazônia · Ciclo da Borracha · 1894
          </p>
          <h1
            className={`font-display font-bold tracking-wide text-[#f4efe2] leading-tight ${
              isHero ? 'text-3xl sm:text-5xl lg:text-6xl' : 'text-lg sm:text-xl'
            }`}
          >
            Guardiões do Encante
          </h1>
        </div>
      </div>
    </div>
  );
};
