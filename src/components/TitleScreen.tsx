import React, { useState } from 'react';
import { Award, BookOpen, History, Map, Play, RotateCcw, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { CHARACTERS, GAME_ASSETS } from '../data/gameData';
import { EndingId, SaveGameData } from '../types/game';
import { GameLogo } from './GameLogo';
import { LandscapeFullscreenButton } from './LandscapeFullscreenButton';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  savedGame: SaveGameData | null;
  unlockedEndings?: EndingId[];
  hasBackupSave?: boolean;
  muted: boolean;
  onNewGame: () => void;
  onContinueGame: () => void;
  onRestoreBackup?: () => void;
  onOpenEndingsArchive?: () => void;
  onOpenStages: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedGame,
  unlockedEndings = [],
  hasBackupSave = false,
  muted,
  onNewGame,
  onContinueGame,
  onRestoreBackup,
  onOpenEndingsArchive,
  onOpenStages,
  onOpenSettings,
  onToggleMute,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [showManual, setShowManual] = useState(false);

  const savedCharacter = savedGame ? CHARACTERS[savedGame.characterId] : null;

  const formatSaveTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#080d0a] flex flex-col justify-between">
      {/* Cinematic Background Image with Fallback */}
      <div className="absolute inset-0">
        {!imgFailed ? (
          <img
            src={GAME_ASSETS.titleBackdrop}
            alt="Clareira amazônica sombria durante o Ciclo da Borracha"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-70 scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#0c1a13] via-[#09100c] to-[#1a140c]" />
        )}
        {/* Atmospheric mist & contrast scrims */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#070b09]/95 via-[#080d0a]/75 to-[#080d0a]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b09] via-transparent to-[#070b09]/65" />
        <div
          className="absolute inset-0 pointer-events-none animate-mist opacity-30"
          style={{
            background:
              'radial-gradient(circle at 65% 65%, rgba(120, 156, 134, 0.24), transparent 55%)',
          }}
        />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between px-5 sm:px-10 py-5">
        <div className="text-xs sm:text-sm text-[#a6a293] tracking-wide">
          <span>RPG de Sobrevivência e Mistério</span>
          <span className="mx-2 text-[#696559]" aria-hidden="true">
            ·
          </span>
          <span>Seringal Esperança</span>
        </div>

        <div className="flex items-center gap-2">
          <LandscapeFullscreenButton variant="topbar" />
          <PWAInstallButton variant="topbar" />
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Ativar som ambiente' : 'Silenciar som ambiente'}
            className="min-h-[44px] px-3.5 py-2 flex items-center gap-2 rounded-lg border border-[#b58938]/30 bg-[#0d1410]/85 text-xs font-medium text-[#e7e2d4] hover:border-[#c89b4b] hover:bg-[#16201a] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#c89b4b]"
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#c89b4b]" /> : <Volume2 className="w-4 h-4 text-[#c89b4b]" />}
            <span className="hidden sm:inline">{muted ? 'Som Desativado' : 'Som Ativo'}</span>
          </button>
        </div>
      </header>

      {/* Main Focal Content */}
      <main className="relative z-10 flex-1 flex items-center px-5 sm:px-10 lg:px-16 py-3">
        <div className="max-w-2xl w-full space-y-5">
          <GameLogo size="hero" />

          <p className="text-sm sm:text-base text-[#cfc8b6] leading-relaxed max-w-xl">
            No crepúsculo de 1894, seringueiros desaparecem sob a névoa fechada da Amazônia.
            Sobreviva à floresta hostil, decifre os sinais do Encante e enfrente a lenda viva
            do Mapinguari.
          </p>

          {/* Primary Menu Actions */}
          <nav
            aria-label="Menu principal"
            className="flex flex-col gap-3 max-w-sm w-full"
          >
            <button
              type="button"
              onClick={onNewGame}
              className="min-h-[48px] px-6 py-3.5 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] font-semibold text-sm sm:text-base flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4efe2]"
            >
              <span>Novo Jogo</span>
              <Play className="w-4 h-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onContinueGame}
              disabled={!savedGame}
              className={`min-h-[48px] px-5 py-3 rounded-lg border text-left flex items-center justify-between transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#c89b4b] ${
                savedGame
                  ? 'border-[#b58938]/50 bg-[#101814]/90 hover:bg-[#18241d] text-[#f4efe2] cursor-pointer'
                  : 'border-[#ffffff]/10 bg-[#0d1310]/60 text-[#6e6b60] cursor-not-allowed'
              }`}
            >
              <div className="min-w-0 pr-3">
                <div className="text-sm sm:text-base font-medium">Continuar</div>
                <div className="text-xs text-[#9c9684] truncate">
                  {savedGame && savedCharacter
                    ? `${savedCharacter.name} · ${savedGame.locationName} · ${formatSaveTime(savedGame.savedAt)}`
                    : 'Nenhuma expedição salva'}
                </div>
              </div>
              <RotateCcw className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onOpenStages}
              className="min-h-[46px] px-5 py-3 rounded-lg border border-[#5ea87b]/45 bg-[#101c16]/90 hover:bg-[#172920] text-[#e7e2d4] text-sm font-medium flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#5ea87b]"
            >
              <span>Fases e Passagens (Capítulos I ao VI)</span>
              <Map className="w-4 h-4 text-[#5ea87b]" />
            </button>

            {unlockedEndings.length > 0 && onOpenEndingsArchive && (
              <button
                type="button"
                onClick={onOpenEndingsArchive}
                className="min-h-[44px] px-5 py-2.5 rounded-lg border border-[#c89b4b]/45 bg-[#16140c]/90 hover:bg-[#221d10] text-[#f2d692] text-sm font-medium flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Finais Desbloqueados ({unlockedEndings.length}/3)</span>
                <Award className="w-4 h-4 text-[#c89b4b]" />
              </button>
            )}

            {hasBackupSave && onRestoreBackup && (
              <button
                type="button"
                onClick={onRestoreBackup}
                className="min-h-[42px] px-4 py-2 rounded-lg border border-[#62d6f0]/35 bg-[#0e1717]/90 hover:bg-[#142222] text-xs font-medium text-[#b8eaf6] flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>Restaurar Campanha Anterior (Cópia de Segurança)</span>
                <History className="w-4 h-4 text-[#62d6f0]" />
              </button>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenSettings}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-white/15 bg-[#0e1511]/85 hover:border-[#b58938]/50 hover:bg-[#16201a] text-sm font-medium text-[#e7e2d4] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#c89b4b]"
              >
                <Settings className="w-4 h-4 text-[#c89b4b]" />
                <span>Configurações</span>
              </button>

              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-white/15 bg-[#0e1511]/85 hover:border-[#5ea87b]/50 hover:bg-[#16201a] text-sm font-medium text-[#e7e2d4] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#5ea87b]"
              >
                <BookOpen className="w-4 h-4 text-[#5ea87b]" />
                <span>Guia e Controles</span>
              </button>
            </div>

            <div className="flex flex-col gap-2.5 pt-0.5">
              <LandscapeFullscreenButton variant="menu" />
              <PWAInstallButton variant="menu" />
            </div>
          </nav>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 px-5 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#888374]">
        <span>Campanha Conectada · Capítulos I ao VI · Encerramento Alternativo</span>
        <span>Computador · Tablet · Celular</span>
      </footer>

      {/* Field Guide & Controls Modal */}
      {showManual && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#b58938]/30 bg-[#101713] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 id="manual-title" className="font-display text-xl text-[#f4efe2]">
                Guia de Sobrevivência e Controles
              </h2>
              <button
                type="button"
                onClick={() => setShowManual(false)}
                aria-label="Fechar guia"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#a6a293] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-[#cfc8b6]">
              <div>
                <h3 className="font-semibold text-[#c89b4b] mb-1">Computador (Teclado e Mouse)</h3>
                <p className="leading-relaxed">
                  Use <strong className="text-white">WASD</strong> ou <strong className="text-white">Setas</strong> para
                  caminhar, <strong className="text-white">Shift</strong> para correr, <strong className="text-white">Espaço</strong> para
                  pular, <strong className="text-white">Z</strong> para agachar em furtividade, <strong className="text-white">E</strong> para
                  interagir, <strong className="text-white">L</strong> para alternar a lamparina e <strong className="text-white">I</strong> para
                  abrir o inventário. Com Tainá, mire com o <strong className="text-white">Botão Direito / V</strong>, dispare com <strong className="text-white">Clique / F</strong>, esquive com <strong className="text-white">C</strong> e defenda com <strong className="text-white">B</strong>. Com Iara, use os rituais pelas teclas <strong className="text-white">1 a 4</strong>.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#5ea87b] mb-1">Celulares e Tablets (Toque)</h3>
                <p className="leading-relaxed">
                  Use o controle analógico à esquerda para se mover, arraste o dedo sobre a tela para girar a câmera e
                  toque nos botões à direita para interagir, mirar, disparar flechas, esquivar, defender ou canalizar rituais.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#e7e2d4] mb-1">Enfrentando o Mapinguari</h3>
                <p className="leading-relaxed">
                  Flechas não matam a criatura diretamente: acerte tigelinhas metálicas para distraí-la ou colmeias e potes
                  de resina para atordoá-la. Use troncos, Fumaça Protetora ou a Barreira Mística para escapar.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowManual(false)}
                className="min-h-[44px] px-5 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] font-semibold text-sm cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
