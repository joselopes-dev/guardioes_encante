import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  Lock,
  RotateCcw,
  Shield,
  Sparkles,
  Trees,
  Users,
  X,
} from 'lucide-react';
import {
  CHAPTER6_MISSIONS,
  CHAPTER6_SIDE_OBJECTIVES,
  ENDING_CATALOG,
} from '../data/chapter6Data';
import { CAMPAIGN_STAGES } from '../data/chapter3Data';
import { CHARACTERS } from '../data/gameData';
import {
  CampaignContinuity,
  Chapter6Progress,
  CharacterId,
  EndingId,
  SurvivalStats,
} from '../types/game';

interface CampaignEndingModalProps {
  endingId: EndingId;
  characterId: CharacterId;
  stats: SurvivalStats;
  continuity: CampaignContinuity;
  chapter6Progress: Chapter6Progress;
  unlockedEndings: EndingId[];
  inGame?: boolean;
  initialTab?: 'desfecho' | 'finais' | 'missoes';
  onExplorePostGame: () => void;
  onStartNewCampaignRequest: () => void;
  onSaveAndReturnTitle: () => void;
}

const ENDING_ORDER: EndingId[] = [
  'equilibrio_restaurado',
  'sacrificio_floresta',
  'encante_perdido',
];

export const CampaignEndingModal: React.FC<CampaignEndingModalProps> = ({
  endingId,
  characterId,
  stats,
  continuity,
  chapter6Progress,
  unlockedEndings,
  inGame = true,
  initialTab = 'desfecho',
  onExplorePostGame,
  onStartNewCampaignRequest,
  onSaveAndReturnTitle,
}) => {
  const [activeTab, setActiveTab] = useState<'desfecho' | 'finais' | 'missoes'>(initialTab);
  const ending = ENDING_CATALOG[endingId];
  const char = CHARACTERS[characterId];

  const formatDuration = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
    return `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  };

  const totalSideDone = continuity.completedSideMissions.length;
  const totalRescued = Math.max(
    continuity.rescuedCharacters.length,
    chapter6Progress.workersFreed
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="campaign-ending-title"
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-xl border bg-[#09120e] p-6 sm:p-8 space-y-5 shadow-2xl"
        style={{ borderColor: `${ending.accentColor}70` }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#c89b4b]">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>GUARDIÕES DO ENCANTE · ENCERRAMENTO DA CAMPANHA</span>
            </div>
            <h2
              id="campaign-ending-title"
              className="font-display text-2xl sm:text-3xl text-[#f4efe2]"
            >
              {ending.title}
            </h2>
            <p className="text-xs sm:text-sm font-medium" style={{ color: ending.accentColor }}>
              {ending.badge} — {ending.subtitle}
            </p>
          </div>
          {!inGame && (
            <button
              type="button"
              onClick={onExplorePostGame}
              aria-label="Fechar encerramento"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#a6a293] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Exact Campaign Quote */}
        <blockquote className="rounded-lg border border-[#c89b4b]/35 bg-[#101913] px-4 py-3 text-xs sm:text-sm italic text-[#efe7d1] leading-relaxed">
          “A floresta guarda suas memórias. Os rios guardam seus segredos. E os encantados jamais esquecem.”
        </blockquote>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('desfecho')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'desfecho'
                ? 'bg-[#b58938] text-[#090d0b]'
                : 'border border-white/15 bg-[#101814] text-[#cfc8b6] hover:bg-[#17231d]'
            }`}
          >
            <Trees className="w-3.5 h-3.5" />
            <span>Desfecho</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('finais')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'finais'
                ? 'bg-[#b58938] text-[#090d0b]'
                : 'border border-white/15 bg-[#101814] text-[#cfc8b6] hover:bg-[#17231d]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>
              Finais Desbloqueados ({unlockedEndings.length}/3)
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('missoes')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'missoes'
                ? 'bg-[#b58938] text-[#090d0b]'
                : 'border border-white/15 bg-[#101814] text-[#cfc8b6] hover:bg-[#17231d]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Missões Concluídas</span>
          </button>
        </div>

        {/* Tab 1: Desfecho */}
        {activeTab === 'desfecho' && (
          <div className="space-y-4">
            <p className="text-sm text-[#ddd6c4] leading-relaxed">{ending.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="rounded-lg border border-white/10 bg-[#0e1712] p-3.5 space-y-1">
                <div className="font-semibold text-[#c89b4b] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Destino de Iara e Tainá ({char.name})</span>
                </div>
                <p className="text-[#cfc8b6] leading-relaxed text-xs">
                  {ending.protagonistsFate}
                </p>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#0e1712] p-3.5 space-y-1">
                <div className="font-semibold text-[#62e6b8] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Mapinguari & Cobra Grande</span>
                </div>
                <p className="text-[#cfc8b6] leading-relaxed text-xs">
                  {ending.guardiansFate}
                </p>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#0e1712] p-3.5 space-y-1">
                <div className="font-semibold text-[#62d6f0] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Aliados e Sobreviventes</span>
                </div>
                <p className="text-[#cfc8b6] leading-relaxed text-xs">
                  {ending.alliesFate}
                </p>
                {continuity.rescuedCharacters.length > 0 && (
                  <p className="text-[11px] text-[#9de6b8] pt-1">
                    Resgatados registrados: {continuity.rescuedCharacters.join(', ')}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-white/10 bg-[#0e1712] p-3.5 space-y-1">
                <div className="font-semibold text-[#7fd19e] flex items-center gap-1.5">
                  <Trees className="w-3.5 h-3.5" />
                  <span>Estado Final da Floresta</span>
                </div>
                <p className="text-[#cfc8b6] leading-relaxed text-xs">
                  {ending.forestState}
                </p>
              </div>
            </div>

            {/* Stats Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1 text-center">
              <div className="rounded-lg border border-white/10 bg-[#0d1511] p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#9c9684]">
                  Tempo Total
                </div>
                <div className="font-mono-tabular text-sm font-semibold text-[#f4efe2] mt-0.5">
                  {formatDuration(stats.elapsedSeconds)}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0d1511] p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#9c9684]">
                  Evolução
                </div>
                <div className="font-mono-tabular text-sm font-semibold text-[#c89b4b] mt-0.5">
                  Nível {continuity.evolutionLevel}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0d1511] p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#9c9684]">
                  Sítios Restaurados
                </div>
                <div className="font-mono-tabular text-sm font-semibold text-[#62e6b8] mt-0.5">
                  {chapter6Progress.protectionSitesRestored} / 3
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0d1511] p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#9c9684]">
                  Resgatados
                </div>
                <div className="font-mono-tabular text-sm font-semibold text-[#62d6f0] mt-0.5">
                  {totalRescued}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0d1511] p-2.5 col-span-2 sm:col-span-1">
                <div className="text-[10px] uppercase tracking-wider text-[#9c9684]">
                  Secundárias
                </div>
                <div className="font-mono-tabular text-sm font-semibold text-[#7fd19e] mt-0.5">
                  {totalSideDone}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Finais Desbloqueados */}
        {activeTab === 'finais' && (
          <div className="space-y-3">
            {ENDING_ORDER.map((id) => {
              const meta = ENDING_CATALOG[id];
              const isUnlocked = unlockedEndings.includes(id) || id === endingId;
              const isCurrent = id === endingId;
              return (
                <div
                  key={id}
                  className={`rounded-lg border p-4 space-y-1.5 ${
                    isCurrent
                      ? 'border-[#c89b4b] bg-[#131d16]'
                      : isUnlocked
                      ? 'border-[#5ea87b]/40 bg-[#0e1712]'
                      : 'border-white/10 bg-[#0d1210]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isUnlocked ? (
                        <CheckCircle2
                          className="w-4 h-4 shrink-0"
                          style={{ color: meta.accentColor }}
                        />
                      ) : (
                        <Lock className="w-4 h-4 text-[#7c786a] shrink-0" />
                      )}
                      <h3 className="font-display text-base text-[#f4efe2]">{meta.title}</h3>
                    </div>
                    <span className="text-[11px] font-semibold text-[#b9ab8a]">
                      {isCurrent
                        ? 'Final Atual'
                        : isUnlocked
                        ? 'Desbloqueado'
                        : 'Bloqueado'}
                    </span>
                  </div>
                  <p className="text-xs text-[#cfc8b6] leading-relaxed">
                    {isUnlocked
                      ? meta.description
                      : id === 'equilibrio_restaurado'
                      ? 'Dica: restaure os 3 Sítios de Proteção, detenha a sabotagem, liberte os trabalhadores, recupere os documentos e escolha restaurar o Pacto Vivo.'
                      : id === 'sacrificio_floresta'
                      ? 'Dica: sele a entrada sagrada no Coração do Encante para proteger a floresta fechando os caminhos exteriores.'
                      : 'Dica: descarregue o núcleo drasticamente ou alcance o altar sem restaurar a proteção do território.'}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 3: Missões Concluídas */}
        {activeTab === 'missoes' && (
          <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#c89b4b] uppercase tracking-wider">
                Regiões da Campanha (Capítulos I a VI)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {CAMPAIGN_STAGES.map((stage) => {
                  const unlocked = continuity.unlockedChapters.includes(stage.chapter);
                  return (
                    <div
                      key={stage.chapter}
                      className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 ${
                        unlocked
                          ? 'border-[#5ea87b]/40 bg-[#0e1812] text-[#dff2e4]'
                          : 'border-white/10 bg-[#0d1210] text-[#7c786a]'
                      }`}
                    >
                      <span className="truncate">
                        {stage.badge} · {stage.title}
                      </span>
                      <span className="font-mono-tabular text-[11px] shrink-0">
                        {stage.chapter === 6
                          ? chapter6Progress.chapter6Completed
                            ? 'Concluída'
                            : 'Em Curso'
                          : unlocked
                          ? 'Desbloqueada'
                          : 'Pendente'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#62e6b8] uppercase tracking-wider">
                Missões do Capítulo VI · O Último Encante
              </h3>
              <ul className="space-y-1.5 text-xs">
                {CHAPTER6_MISSIONS.map((m) => {
                  const done = m.objectives.every((o) =>
                    chapter6Progress.completedObjectives.includes(o.id)
                  );
                  return (
                    <li
                      key={m.id}
                      className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 ${
                        done
                          ? 'border-[#5ea87b]/40 bg-[#0e1812] text-[#9de6b8]'
                          : 'border-white/10 bg-[#0d1210] text-[#cfc8b6]'
                      }`}
                    >
                      <span>{m.title}</span>
                      <span className="font-mono-tabular text-[11px]">
                        {done ? 'OK' : 'Parcial'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#b9ab8a] uppercase tracking-wider">
                Missões Secundárias do Último Encante
              </h3>
              <ul className="space-y-1 text-xs">
                {CHAPTER6_SIDE_OBJECTIVES.map((s) => {
                  const done = chapter6Progress.sideObjectives.includes(s.id);
                  return (
                    <li
                      key={s.id}
                      className={`flex items-center justify-between gap-2 px-2 py-1 ${
                        done ? 'text-[#9de6b8]' : 'text-[#9c9684]'
                      }`}
                    >
                      <span>{s.label}</span>
                      <span className="font-mono-tabular text-[10px] shrink-0">
                        {done ? 'Concluída' : 'Opcional'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          {inGame ? (
            <>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onSaveAndReturnTitle}
                  className="min-h-[42px] px-3.5 py-2 rounded-lg border border-white/15 bg-[#121a16] hover:bg-[#19241e] text-xs text-[#cfc8b6] hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Salvar e Menu Principal</span>
                </button>
                <button
                  type="button"
                  onClick={onStartNewCampaignRequest}
                  className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[#c89b4b]/40 bg-[#17150e] hover:bg-[#221e14] text-xs font-medium text-[#e8c67d] cursor-pointer"
                >
                  Iniciar Nova Campanha
                </button>
              </div>
              <button
                type="button"
                onClick={onExplorePostGame}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Explorar Livremente (Pós-Jogo)
              </button>
            </>
          ) : (
            <div className="w-full flex justify-end">
              <button
                type="button"
                onClick={onExplorePostGame}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Fechar Galeria de Finais
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
