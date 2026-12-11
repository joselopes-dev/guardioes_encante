import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, SkipForward } from 'lucide-react';
import { CHAPTER2_NARRATIVE_BEATS } from '../data/chapter2Data';
import { CHAPTER3_NARRATIVE_BEATS } from '../data/chapter3Data';
import { CHAPTER4_NARRATIVE_BEATS } from '../data/chapter4Data';
import { CHAPTER5_NARRATIVE_BEATS } from '../data/chapter5Data';
import { CHAPTER6_NARRATIVE_BEATS } from '../data/chapter6Data';
import { CHARACTERS, NARRATIVE_BEATS } from '../data/gameData';
import { ChapterId, CharacterId } from '../types/game';

interface NarrativeIntroScreenProps {
  characterId: CharacterId;
  chapter?: ChapterId;
  onComplete: () => void;
  onBack: () => void;
}

export const NarrativeIntroScreen: React.FC<NarrativeIntroScreenProps> = ({
  characterId,
  chapter = 1,
  onComplete,
  onBack,
}) => {
  const [beatIndex, setBeatIndex] = useState(0);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const beats =
    chapter === 6
      ? CHAPTER6_NARRATIVE_BEATS
      : chapter === 5
      ? CHAPTER5_NARRATIVE_BEATS
      : chapter === 4
      ? CHAPTER4_NARRATIVE_BEATS
      : chapter === 3
      ? CHAPTER3_NARRATIVE_BEATS
      : chapter === 2
      ? CHAPTER2_NARRATIVE_BEATS
      : NARRATIVE_BEATS;
  const beat = beats[Math.min(beatIndex, beats.length - 1)];
  const character = CHARACTERS[characterId];
  const isLast = beatIndex === beats.length - 1;

  const handleNext = () => {
    if (isLast) {
      onComplete();
    } else {
      setBeatIndex((prev) => prev + 1);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#070b09] text-[#e7e2d4] flex flex-col justify-between overflow-hidden">
      {/* Cinematic Illustration Layer */}
      <div className="absolute inset-0">
        {!imgFailed[beat.id] ? (
          <img
            key={beat.id}
            src={beat.imageUrl}
            alt={beat.imageAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed((p) => ({ ...p, [beat.id]: true }))}
            className="w-full h-full object-cover object-center opacity-55 transition-opacity duration-500"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#0b1811] to-[#070a08]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b09] via-[#070b09]/70 to-[#070b09]/65" />
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 px-5 sm:px-10 py-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2 rounded-lg border border-white/15 bg-[#0e1511]/85 hover:bg-[#17221c] text-xs sm:text-sm font-medium text-[#e7e2d4] flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Personagens</span>
        </button>

        <div className="text-xs text-[#b9ab8a] font-mono-tabular">
          {beatIndex + 1} / {beats.length}
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="min-h-[44px] px-4 py-2 rounded-lg border border-white/15 bg-[#0e1511]/85 hover:bg-[#17221c] text-xs sm:text-sm font-medium text-[#cfc8b6] hover:text-white flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Pular Prólogo</span>
          <SkipForward className="w-4 h-4" />
        </button>
      </header>

      {/* Narrative Text Card */}
      <main className="relative z-10 flex-1 flex items-end sm:items-center justify-center px-5 sm:px-10 py-8">
        <article className="max-w-2xl w-full rounded-xl border border-[#b58938]/25 bg-[#0b110e]/92 p-6 sm:p-9 space-y-5 shadow-2xl">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#c89b4b] tracking-wide">
              {beat.chapterLabel} · {character.name} ({character.title})
            </p>
            <h1 className="font-display text-2xl sm:text-4xl text-[#f4efe2] leading-tight">
              {beat.title}
            </h1>
          </div>

          <div className="space-y-4 text-sm sm:text-base text-[#d5cebc] leading-relaxed">
            {beat.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={beatIndex === 0}
              onClick={() => setBeatIndex((i) => Math.max(0, i - 1))}
              className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium flex items-center gap-2 whitespace-nowrap ${
                beatIndex === 0
                  ? 'border-white/5 text-[#5c5a51] cursor-not-allowed'
                  : 'border-white/15 text-[#e7e2d4] hover:bg-white/10 cursor-pointer'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>
                {isLast
                  ? chapter === 6
                    ? 'Entrar no Último Encante'
                    : chapter === 5
                    ? 'Entrar na Terra dos Encantados'
                    : chapter === 4
                    ? 'Entrar na Cidade da Borracha'
                    : chapter === 3
                    ? 'Entrar no Coração da Mata'
                    : chapter === 2
                    ? 'Entrar em São Miguel das Águas'
                    : 'Entrar na Floresta'
                  : 'Continuar'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      </main>
    </div>
  );
};
