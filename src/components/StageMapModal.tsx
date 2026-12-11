import React from 'react';
import { ArrowRight, Compass, Lock, MapPin, Navigation, Unlock, X } from 'lucide-react';
import { CAMPAIGN_STAGES } from '../data/chapter3Data';
import { ChapterId } from '../types/game';

interface StageMapModalProps {
  currentChapter?: ChapterId;
  unlockedChapters?: ChapterId[];
  getBlockReason?: (targetChapter: ChapterId) => string | null;
  inGame: boolean;
  onSelectStage: (targetChapter: ChapterId) => void;
  onClose: () => void;
}

export const StageMapModal: React.FC<StageMapModalProps> = ({
  currentChapter,
  unlockedChapters = [1, 2, 3, 4, 5, 6],
  getBlockReason,
  inGame,
  onSelectStage,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stage-map-title"
    >
      <div className="w-full max-w-3xl rounded-xl border border-[#b58938]/40 bg-[#0d1410] p-5 sm:p-7 space-y-5 shadow-2xl my-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5 gap-3">
          <div>
            <p className="text-xs text-[#c89b4b] font-medium">
              Mapa da Campanha · Seis Fases Interligadas
            </p>
            <h2 id="stage-map-title" className="font-display text-xl sm:text-2xl text-[#f4efe2]">
              Fases e Passagens
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar mapa de fases"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#a6a293] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#cfc8b6] leading-relaxed">
          {inGame
            ? 'Viaje livremente entre todas as regiões já desbloqueadas preservando inventário, atributos, decisões e resgates. Novas passagens da campanha são liberadas ao concluir os objetivos principais.'
            : 'Acompanhe a rota completa da campanha de Seringal Velho até O Último Encante.'}
        </p>

        <div className="space-y-3">
          {CAMPAIGN_STAGES.map((stage, idx) => {
            const isCurrent = inGame && currentChapter === stage.chapter;
            const isUnlocked = !inGame || unlockedChapters.includes(stage.chapter);
            const blockMsg = inGame && getBlockReason ? getBlockReason(stage.chapter) : null;
            const locked = inGame && !isUnlocked;

            return (
              <div
                key={stage.chapter}
                className={`rounded-xl border p-4 sm:p-5 transition-colors ${
                  isCurrent
                    ? 'border-[#5ea87b] bg-[#122018]'
                    : locked
                    ? 'border-[#c45147]/30 bg-[#120e0e]'
                    : 'border-white/12 bg-[#101713]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#b9ab8a]">
                      <span className="font-semibold text-[#c89b4b]">{stage.badge}</span>
                      <span aria-hidden="true">·</span>
                      <span>{stage.location}</span>
                      {isCurrent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#7fd19e] font-semibold">Você está aqui</span>
                        </>
                      )}
                      {locked && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#e8938b] font-semibold">Bloqueada</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-lg sm:text-xl text-[#f4efe2]">
                      {stage.title} — {stage.subtitle}
                    </h3>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent || locked}
                    onClick={() => onSelectStage(stage.chapter)}
                    className={`min-h-[42px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                      isCurrent
                        ? 'border border-[#5ea87b]/40 bg-[#15291e] text-[#8fe0ae] cursor-default'
                        : locked
                        ? 'border border-white/10 bg-[#191514] text-[#8a7a75] cursor-not-allowed'
                        : 'bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] cursor-pointer'
                    }`}
                  >
                    {locked && <Lock className="w-3.5 h-3.5" />}
                    <span>
                      {isCurrent
                        ? 'Fase Atual'
                        : locked
                        ? 'Passagem Bloqueada'
                        : inGame
                        ? `Viajar para Fase ${stage.chapter}`
                        : `Jogar Fase ${stage.chapter}`}
                    </span>
                    {!isCurrent && !locked && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-[#cfc8b6] leading-relaxed mt-2.5">
                  {stage.description}
                </p>

                {locked && (
                  <p className="mt-2 text-xs font-semibold text-[#f2a882]">
                    {blockMsg ?? `PASSAGEM BLOQUEADA — ${stage.unlockRequirement.toUpperCase()}`}
                  </p>
                )}

                <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#a6a293]">
                  <span className="flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#c89b4b]" />
                    <span>Ameaça: {stage.threat}</span>
                  </span>
                  <span className="flex items-center gap-1.5 font-mono-tabular text-[#8cd9d9]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{stage.passageHint}</span>
                  </span>
                </div>

                {idx < CAMPAIGN_STAGES.length - 1 && (
                  <div className="sr-only">Passagem conectada à Fase {stage.chapter + 1}</div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 py-2 rounded-lg border border-white/15 bg-[#141d18] hover:bg-[#1c2821] text-xs sm:text-sm font-medium text-[#e7e2d4] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

interface PassageModalProps {
  fromChapter: ChapterId;
  toChapter: ChapterId;
  passageTitle: string;
  passageDescription: string;
  blockedReason?: string | null;
  readinessNote?: string;
  onConfirmTravel: (targetChapter: ChapterId) => void;
  onStay: () => void;
}

export const PassageModal: React.FC<PassageModalProps> = ({
  fromChapter,
  toChapter,
  passageTitle,
  passageDescription,
  blockedReason,
  readinessNote,
  onConfirmTravel,
  onStay,
}) => {
  const destStage = CAMPAIGN_STAGES.find((s) => s.chapter === toChapter) ?? null;
  const isBlocked = Boolean(blockedReason);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="passage-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#62d6f0]/45 bg-[#0d1413] p-6 sm:p-7 space-y-4 shadow-2xl">
        <div className="space-y-1 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#62d6f0]">
            {isBlocked ? <Lock className="w-4 h-4 text-[#f2a882]" /> : <Navigation className="w-4 h-4" />}
            <span>
              Passagem de Fase · Fase {fromChapter} para Fase {toChapter}
            </span>
          </div>
          <h2 id="passage-modal-title" className="font-display text-2xl text-[#f4efe2]">
            {passageTitle}
          </h2>
        </div>

        <p className="text-sm text-[#d6cfbd] leading-relaxed">{passageDescription}</p>

        {destStage && (
          <div className="rounded-lg border border-white/10 bg-[#111b19] p-3.5 space-y-1 text-xs text-[#cfc8b6]">
            <div className="font-semibold text-[#f4efe2]">
              Destino: {destStage.badge} — {destStage.title}
            </div>
            <div className="text-[#9eb0aa]">{destStage.subtitle}</div>
          </div>
        )}

        {isBlocked ? (
          <div className="rounded-lg border border-[#c45147]/55 bg-[#24100f] p-3.5 text-xs sm:text-sm font-semibold text-[#ffbeb8] flex items-start gap-2.5">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#f2a882]" />
            <span>{blockedReason}</span>
          </div>
        ) : (
          <div className="rounded-lg border border-[#5ea87b]/50 bg-[#102016] p-3.5 text-xs sm:text-sm font-semibold text-[#9de6b8] flex items-start gap-2.5">
            <Unlock className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {readinessNote ?? 'PASSAGEM DESBLOQUEADA — PREPARE-SE PARA A PRÓXIMA REGIÃO.'}
            </span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={onStay}
            className="min-h-[44px] px-4 py-2.5 rounded-lg border border-white/15 bg-[#141d18] hover:bg-[#1c2821] text-sm font-medium text-[#e7e2d4] cursor-pointer"
          >
            Continuar Aqui
          </button>
          <button
            type="button"
            disabled={isBlocked}
            onClick={() => onConfirmTravel(toChapter)}
            className={`flex-1 min-h-[46px] px-5 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap ${
              isBlocked
                ? 'border border-white/10 bg-[#1a1716] text-[#7a716c] cursor-not-allowed'
                : 'bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] cursor-pointer'
            }`}
          >
            {isBlocked && <Lock className="w-4 h-4" />}
            <span>
              {isBlocked ? 'Passagem Bloqueada' : `Atravessar para Fase ${toChapter}`}
            </span>
            {!isBlocked && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
