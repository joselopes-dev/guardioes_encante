import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Leaf, Shield } from 'lucide-react';
import { CHARACTERS } from '../data/gameData';
import { ChapterId, CharacterId, CharacterProfile } from '../types/game';

interface CharacterSelectScreenProps {
  selectedId: CharacterId;
  selectedChapter: ChapterId;
  onSelect: (id: CharacterId) => void;
  onSelectChapter: (chapter: ChapterId) => void;
  onConfirm: (id: CharacterId, chapter: ChapterId) => void;
  onBack: () => void;
}

export const CharacterSelectScreen: React.FC<CharacterSelectScreenProps> = ({
  selectedId,
  selectedChapter,
  onSelect,
  onSelectChapter,
  onConfirm,
  onBack,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const characters: CharacterProfile[] = [CHARACTERS.iara, CHARACTERS.taina];
  const active = CHARACTERS[selectedId];

  const statRows: { label: string; value: number }[] = [
    { label: 'Vigor Físico', value: active.attributes.vigor },
    { label: 'Sabedoria Botânica', value: active.attributes.botany },
    { label: 'Agilidade na Mata', value: active.attributes.agility },
    { label: 'Resistência Espiritual', value: active.attributes.spirit },
  ];

  return (
    <div className="min-h-screen w-full bg-[#090d0b] text-[#e7e2d4] flex flex-col">
      {/* Header */}
      <header className="px-5 sm:px-10 py-5 border-b border-white/10 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2 rounded-lg border border-white/15 bg-[#101713] hover:bg-[#18231d] text-sm font-medium text-[#e7e2d4] flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar</span>
        </button>

        <div className="text-right">
          <p className="text-xs text-[#9c9684]">Seleção de Guardião</p>
          <h1 className="font-display text-lg sm:text-2xl text-[#f4efe2]">
            Escolha seu Caminho na Floresta
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left: Two Selectable Character Cards + Chapter Selection */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {characters.map((char) => {
              const isSelected = char.id === selectedId;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => onSelect(char.id)}
                  className={`group text-left rounded-xl border p-4 flex items-center gap-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#c89b4b] ${
                    isSelected
                      ? 'border-[#c89b4b] bg-[#141e18]'
                      : 'border-white/10 bg-[#0e1411] hover:border-white/25 hover:bg-[#121a16]'
                  }`}
                >
                  <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-lg overflow-hidden bg-[#16201a] shrink-0 border border-white/10">
                    {!failedImages[char.id] ? (
                      <img
                        src={char.portraitUrl}
                        alt={`Retrato de ${char.name}, ${char.title}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [char.id]: true }))
                        }
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#9c9684]">
                        {char.name}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-xl text-[#f4efe2]">{char.name}</h2>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#c89b4b]">
                          <Check className="w-3.5 h-3.5" />
                          Selecionada
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-[#b9ab8a]">{char.title}</p>
                    <p className="text-xs text-[#9c9684] line-clamp-2 leading-relaxed">
                      {char.shortDescription}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0e1411] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#b9ab8a]">Fase de Início (Campanha de 6 Capítulos)</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSelectChapter(1)}
                className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                  selectedChapter === 1
                    ? 'border-[#c89b4b] bg-[#16201a] text-[#f4efe2]'
                    : 'border-white/10 bg-[#101713] text-[#9c9684] hover:border-white/25'
                }`}
              >
                <div className="font-semibold">Fase 1 · Cap. I</div>
                <div className="text-[11px] opacity-85">Seringal Velho</div>
              </button>
              <button
                type="button"
                onClick={() => onSelectChapter(2)}
                className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                  selectedChapter === 2
                    ? 'border-[#5ea87b] bg-[#13221a] text-[#f4efe2]'
                    : 'border-white/10 bg-[#101713] text-[#9c9684] hover:border-white/25'
                }`}
              >
                <div className="font-semibold">Fase 2 · Cap. II</div>
                <div className="text-[11px] opacity-85">Rio das Almas</div>
              </button>
              <button
                type="button"
                onClick={() => onSelectChapter(3)}
                className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                  selectedChapter === 3
                    ? 'border-[#62d6f0] bg-[#122224] text-[#f4efe2]'
                    : 'border-white/10 bg-[#101713] text-[#9c9684] hover:border-white/25'
                }`}
              >
                <div className="font-semibold">Fase 3 · Cap. III</div>
                <div className="text-[11px] opacity-85">Coração da Mata</div>
              </button>
              <button
                type="button"
                onClick={() => onSelectChapter(4)}
                className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                  selectedChapter === 4
                    ? 'border-[#d66e3a] bg-[#211510] text-[#f4efe2]'
                    : 'border-white/10 bg-[#101713] text-[#9c9684] hover:border-white/25'
                }`}
              >
                <div className="font-semibold">Fase 4 · Cap. IV</div>
                <div className="text-[11px] opacity-85">A Cidade da Borracha</div>
              </button>
              <button
                type="button"
                onClick={() => onSelectChapter(5)}
                className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                  selectedChapter === 5
                    ? 'border-[#62d9b8] bg-[#10221d] text-[#f4efe2]'
                    : 'border-white/10 bg-[#101713] text-[#9c9684] hover:border-white/25'
                }`}
              >
                <div className="font-semibold">Fase 5 · Cap. V</div>
                <div className="text-[11px] opacity-85">Terra dos Encantados</div>
              </button>
              <button
                type="button"
                onClick={() => onSelectChapter(6)}
                className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                  selectedChapter === 6
                    ? 'border-[#62e6b8] bg-[#11241a] text-[#f4efe2]'
                    : 'border-white/10 bg-[#101713] text-[#9c9684] hover:border-white/25'
                }`}
              >
                <div className="font-semibold">Fase 6 · Cap. VI</div>
                <div className="text-[11px] opacity-85">O Último Encante</div>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Detailed Dossier of Selected Character */}
        <section className="lg:col-span-7 rounded-xl border border-white/10 bg-[#101713] overflow-hidden flex flex-col justify-between">
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Portrait Panel */}
            <div className="md:col-span-5 relative min-h-[280px] md:min-h-full bg-[#0c120f]">
              {!failedImages[`detail_${active.id}`] ? (
                <img
                  src={active.portraitUrl}
                  alt={`Retrato detalhado de ${active.name}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({
                      ...prev,
                      [`detail_${active.id}`]: true,
                    }))
                  }
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm text-[#9c9684]">
                  {active.name} · {active.title}
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#101713] to-transparent" />
            </div>

            {/* Info & Attributes */}
            <div className="md:col-span-7 p-6 space-y-5">
              <div>
                <p className="text-xs text-[#9c9684]">{active.origin}</p>
                <h2 className="font-display text-3xl text-[#f4efe2] mt-1">
                  {active.name}
                </h2>
                <p className="text-sm font-medium text-[#c89b4b]">{active.title}</p>
              </div>

              <p className="text-sm text-[#cfc8b6] leading-relaxed">{active.backstory}</p>

              {/* Attributes */}
              <div className="space-y-2.5 pt-1">
                {statRows.map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#b9ab8a]">{row.label}</span>
                      <span className="font-mono-tabular text-[#f4efe2]">{row.value}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${row.value}%`,
                          backgroundColor: active.accentColor,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Signature Trait & Tool */}
              <div className="border-t border-white/10 pt-4 space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5">
                  <Leaf className="w-4 h-4 text-[#5ea87b] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-[#f4efe2]">
                      {active.signatureSkillName}
                    </div>
                    <div className="text-[#a6a293] leading-relaxed">
                      {active.signatureSkillDesc}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Shield className="w-4 h-4 text-[#c89b4b] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-[#f4efe2]">Equipamento Inicial</div>
                    <div className="text-[#a6a293]">{active.startingTool}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 px-6 py-4 bg-[#0d1310] flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-[#9c9684]">
              Destino inicial:{' '}
              {selectedChapter === 6
                ? 'Santuário Ancestral · O Último Encante'
                : selectedChapter === 5
                ? 'Margem Luminosa · A Terra dos Encantados'
                : selectedChapter === 4
                ? 'Porto de Vila Esperança · A Cidade da Borracha'
                : selectedChapter === 3
                ? 'Santuário Primordial · O Coração da Mata'
                : selectedChapter === 2
                ? 'São Miguel das Águas · Rio das Almas'
                : 'Clareira do Seringal Velho'}
            </span>
            <button
              type="button"
              onClick={() => onConfirm(selectedId, selectedChapter)}
              className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Iniciar com {active.name}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
