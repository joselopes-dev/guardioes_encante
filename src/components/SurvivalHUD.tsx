import React, { useState } from 'react';
import {
  AlertTriangle,
  Backpack,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Droplets,
  Flame,
  Heart,
  Map as MapIcon,
  Menu,
  Pause,
  Save,
  Settings,
  ShieldAlert,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { LandscapeFullscreenButton } from './LandscapeFullscreenButton';
import { PWAInstallButton } from './PWAInstallButton';
import {
  CHAPTER2_MISSIONS,
  CHAPTER2_SIDE_OBJECTIVES,
  CHAPTER2_WORLD_POINTS,
} from '../data/chapter2Data';
import {
  CHAPTER3_MISSIONS,
  CHAPTER3_SIDE_OBJECTIVES,
  CHAPTER3_WORLD_POINTS,
} from '../data/chapter3Data';
import {
  CHAPTER4_MISSIONS,
  CHAPTER4_SIDE_OBJECTIVES,
  CHAPTER4_WORLD_POINTS,
} from '../data/chapter4Data';
import {
  CHAPTER5_MISSIONS,
  CHAPTER5_SIDE_OBJECTIVES,
  CHAPTER5_WORLD_POINTS,
} from '../data/chapter5Data';
import {
  CHAPTER6_MISSIONS,
  CHAPTER6_SIDE_OBJECTIVES,
  CHAPTER6_WORLD_POINTS,
} from '../data/chapter6Data';
import {
  CHAPTER1_MISSIONS,
  CHAPTER1_SIDE_OBJECTIVES,
  CHARACTERS,
  IARA_ABILITIES,
  MAX_CARRY_WEIGHT,
  TAINA_ABILITIES,
  WORLD_POINTS,
} from '../data/gameData';
import { getInventoryWeight, getItemCount } from '../storage/inventoryLogic';
import {
  ActivityLogEntry,
  AnimationStateName,
  CampaignContinuity,
  Chapter1Progress,
  Chapter2Progress,
  Chapter3Progress,
  Chapter4Progress,
  Chapter5Progress,
  Chapter6Progress,
  ChapterId,
  CharacterId,
  FacialExpression,
  InventorySlot,
  SurvivalStats,
  ThreatTelemetry,
  WorldPoint,
} from '../types/game';

interface SurvivalHUDProps {
  chapter?: ChapterId;
  characterId: CharacterId;
  stats: SurvivalStats;
  inventory: InventorySlot[];
  playerPosition: [number, number, number];
  nearbyPoint: WorldPoint | null;
  interactedIds: string[];
  chapter1Progress?: Chapter1Progress;
  chapter2Progress?: Chapter2Progress;
  chapter3Progress?: Chapter3Progress;
  chapter4Progress?: Chapter4Progress;
  chapter5Progress?: Chapter5Progress;
  chapter6Progress?: Chapter6Progress;
  continuity?: CampaignContinuity;
  activityLog: ActivityLogEntry[];
  threat: ThreatTelemetry;
  cooldowns: Record<string, number>;
  aiming: boolean;
  expression?: FacialExpression;
  animState?: AnimationStateName;
  muted: boolean;
  paused: boolean;
  touchControlsActive?: boolean;
  onInteract: (point: WorldPoint) => void;
  onTriggerAbility: (abilityId: string) => void;
  onOpenInventory: () => void;
  onOpenStages: () => void;
  onOpenEndingModal?: () => void;
  onToggleLantern: () => void;
  onToggleMute: () => void;
  onSaveGame: () => void;
  onOpenSettings: () => void;
  onTogglePause: () => void;
  onExitToTitle: () => void;
}

export const SurvivalHUD: React.FC<SurvivalHUDProps> = ({
  chapter = 1,
  characterId,
  stats,
  inventory,
  playerPosition,
  nearbyPoint,
  interactedIds,
  chapter1Progress,
  chapter2Progress,
  chapter3Progress,
  chapter4Progress,
  chapter5Progress,
  chapter6Progress,
  continuity,
  activityLog,
  threat,
  cooldowns,
  aiming,
  expression = 'neutro',
  animState = 'idle',
  muted,
  paused,
  touchControlsActive = false,
  onInteract,
  onTriggerAbility,
  onOpenInventory,
  onOpenStages,
  onOpenEndingModal,
  onToggleLantern,
  onToggleMute,
  onSaveGame,
  onOpenSettings,
  onTogglePause,
  onExitToTitle,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showObjectives, setShowObjectives] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const character = CHARACTERS[characterId];
  const abilities = characterId === 'iara' ? IARA_ABILITIES : TAINA_ABILITIES;
  const arrowCount = getItemCount(inventory, 'flecha_taquara');
  const herbCount = getItemCount(inventory, 'ervas_medicinais');
  const latexCount = getItemCount(inventory, 'latex_bruto');
  const carryWeight = getInventoryWeight(inventory);
  const activeCh1Mission =
    chapter === 1 && chapter1Progress
      ? CHAPTER1_MISSIONS.find((m) => m.id === chapter1Progress.activeMissionId) ??
        CHAPTER1_MISSIONS[0]
      : CHAPTER1_MISSIONS[0];
  const activeMission =
    chapter === 2 && chapter2Progress
      ? CHAPTER2_MISSIONS.find((m) => m.id === chapter2Progress.activeMissionId) ??
        CHAPTER2_MISSIONS[0]
      : null;
  const activeCh3Mission =
    chapter === 3 && chapter3Progress
      ? CHAPTER3_MISSIONS.find((m) => m.id === chapter3Progress.activeMissionId) ??
        CHAPTER3_MISSIONS[0]
      : null;
  const activeCh4Mission =
    chapter === 4 && chapter4Progress
      ? CHAPTER4_MISSIONS.find((m) => m.id === chapter4Progress.activeMissionId) ??
        CHAPTER4_MISSIONS[0]
      : null;
  const activeCh5Mission =
    chapter === 5 && chapter5Progress
      ? CHAPTER5_MISSIONS.find((m) => m.id === chapter5Progress.activeMissionId) ??
        CHAPTER5_MISSIONS[0]
      : null;
  const activeCh6Mission =
    chapter === 6 && chapter6Progress
      ? CHAPTER6_MISSIONS.find((m) => m.id === chapter6Progress.activeMissionId) ??
        CHAPTER6_MISSIONS[0]
      : null;

  const stageLabel =
    chapter === 6
      ? 'Fase 6/6 · O Último Encante'
      : chapter === 5
      ? 'Fase 5/6 · Terra dos Encantados'
      : chapter === 4
      ? 'Fase 4/6 · Cidade da Borracha'
      : chapter === 3
      ? 'Fase 3/6 · Coração da Mata'
      : chapter === 2
      ? 'Fase 2/6 · Rio das Almas'
      : 'Fase 1/6 · Seringal Velho';

  const objectiveGuidance =
    chapter === 6
      ? chapter6Progress?.chapter6Completed
        ? 'Campanha Concluída · Exploração Livre pelo Último Encante (Coração em 0, 0)'
        : activeCh6Mission
        ? activeCh6Mission.id === 'c6_m1_chegada'
          ? `${activeCh6Mission.title} · Conselho (-9, 4) · Coração (0, 0)`
          : activeCh6Mission.id === 'c6_m2_ultimos_guardioes'
          ? `${activeCh6Mission.title} · Sítios ${chapter6Progress?.protectionSitesRestored ?? 0}/3 · Ponte (6, -1)`
          : activeCh6Mission.id === 'c6_m3_exercito_coronel'
          ? `${activeCh6Mission.title} · Acampamento Leste (18, -14)`
          : activeCh6Mission.id === 'c6_m4_ultima_defesa'
          ? chapter6Progress?.confrontationStage === 'inactive'
            ? `${activeCh6Mission.title} · Etapa A: Ponte do Santuário (X: 6, Z: -1)`
            : chapter6Progress?.confrontationStage === 'etapa_a_invasao'
            ? `${activeCh6Mission.title} · Etapa A (Onda ${chapter6Progress?.defenseWave ?? 1}/3) · Ponte (X: 6, Z: -1)`
            : `${activeCh6Mission.title} · Etapa B Concluída · Firmino (X: 11, Z: 2)`
          : !chapter6Progress?.firminoConfronted
          ? `${activeCh6Mission.title} · Confrontar Coronel Firmino (X: 11, Z: 2)`
          : `${activeCh6Mission.title} · Decisão Final no Coração (X: 0, Z: 0)`
        : 'O Coração do Encante (X: 0, Z: 0)'
      : chapter === 5
      ? activeCh5Mission
        ? activeCh5Mission.id === 'c5_m5_ultimo_encante'
          ? !chapter5Progress?.completedObjectives.includes('c5_registros_antigos')
            ? `${activeCh5Mission.title} · Registros Antigos (X: 16, Z: -13)`
            : !chapter5Progress?.completedObjectives.includes('c5_fuga_rio_subterraneo')
            ? `${activeCh5Mission.title} · Fuga pelo Rio Subterrâneo (X: 19, Z: -17)`
            : `${activeCh5Mission.title} · Passagem O Último Encante (X: 24, Z: 4)`
          : `${activeCh5Mission.title} · Pedras ${chapter5Progress?.memoryStonesInvestigated ?? 0}/3 · Passagem (X: 24, Z: 4)`
        : 'Passagem O Último Encante (X: 24, Z: 4)'
      : chapter === 4
      ? activeCh4Mission
        ? `${activeCh4Mission.title} · Barco do Porto (X: 22, Z: 14)`
        : 'Porto Fluvial (X: 22, Z: 14)'
      : chapter === 3
      ? activeCh3Mission
        ? `${activeCh3Mission.title} · Passagem Cidade (X: 20, Z: 12)`
        : 'Altar da Sumaúma-Mãe (X: 0, Z: 0)'
      : chapter === 2
      ? activeMission
        ? `${activeMission.title} · Barco de Fuga (X: 14, Z: 16)`
        : 'Passagem Fase 3 (X: 25, Z: 16)'
      : `${activeCh1Mission.title} · Pistas ${stats.cluesFound}/${stats.totalClues} · Canoa (X: 14, Z: 8)`;

  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = Math.floor(sec % 60);
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const pct = (val: number, max: number) =>
    Math.max(0, Math.min(100, Math.round((val / Math.max(1, max)) * 100)));

  const statMeters = [
    {
      label: 'Saúde',
      value: Math.round(stats.health),
      max: stats.maxHealth,
      color: '#c45147',
      icon: Heart,
    },
    {
      label: 'Fôlego',
      value: Math.round(stats.stamina),
      max: stats.maxStamina,
      color: '#c89b4b',
      icon: Wind,
    },
    {
      label: 'Água',
      value: Math.round(stats.hydration),
      max: stats.maxHydration,
      color: '#4e91a8',
      icon: Droplets,
    },
    {
      label: 'Lucidez',
      value: Math.round(stats.sanity),
      max: stats.maxSanity,
      color: '#5ea87b',
      icon: Compass,
    },
  ];

  const dangerMeta: Record<
    ThreatTelemetry['dangerLevel'],
    { label: string; border: string; bg: string; text: string }
  > = {
    seguro: {
      label: 'Mata Calma',
      border: 'border-white/15',
      bg: 'bg-[#0b110e]/92',
      text: 'text-[#a6a293]',
    },
    alerta: {
      label: 'Presença na Névoa',
      border: 'border-[#c89b4b]/50',
      bg: 'bg-[#1a160c]/92',
      text: 'text-[#e8c67d]',
    },
    perigo: {
      label: 'Perigo Iminente',
      border: 'border-[#d66e3a]/60',
      bg: 'bg-[#21120c]/94',
      text: 'text-[#f2a882]',
    },
    perseguicao: {
      label: 'Em Perseguição',
      border: 'border-[#c45147]/75',
      bg: 'bg-[#260e0d]/95',
      text: 'text-[#ffbcb6]',
    },
  };

  const dStyle = dangerMeta[threat.dangerLevel];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Center Bow Aim Reticle (only when Tainá is aiming) */}
      {aiming && !paused && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 flex items-center justify-center z-10"
        >
          <div className="relative flex items-center justify-center">
            <Crosshair className="w-7 h-7 text-[#f4efe2]/90 drop-shadow" />
          </div>
        </div>
      )}

      {/* TOP BAR */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3">
        {/* Top-Left Character & Survival Vitals */}
        <section
          aria-label="Estado de sobrevivência"
          className="pointer-events-auto rounded-xl border border-white/15 bg-[#0b110e]/92 p-2 sm:p-2.5 md:p-3.5 sm:w-[215px] md:w-auto md:min-w-[270px] max-w-[335px] w-full shrink-0 shadow-lg"
        >
          <div className="flex items-center gap-2 md:gap-3 mb-1.5 md:mb-2.5">
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg overflow-hidden border border-[#c89b4b]/50 bg-[#151e19] shrink-0">
              {!portraitFailed ? (
                <img
                  src={character.portraitUrl}
                  alt={character.name}
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-[#c89b4b]">
                  {character.name[0]}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 md:gap-3">
                <span className="font-display text-xs md:text-sm font-semibold text-[#f4efe2] truncate">
                  {character.name}
                </span>
                <span className="font-mono-tabular text-[10px] md:text-[11px] text-[#9c9684]">
                  {formatTime(stats.elapsedSeconds)}
                </span>
              </div>
              <div className="text-[10px] md:text-[11px] text-[#a6a293] truncate font-mono-tabular">
                {continuity && continuity.evolutionLevel > 1
                  ? `Nível ${continuity.evolutionLevel} · `
                  : ''}
                Óleo {Math.round(stats.lanternOil)}%
                {characterId === 'taina' ? ` · Flechas ${arrowCount}` : ` · Ervas ${herbCount}`}
                {chapter === 2 && typeof stats.nourishment === 'number'
                  ? ` · Sustento ${Math.round(stats.nourishment)}%`
                  : ''}
                {chapter2Progress?.inCanoe ? ' · Canoa' : ''}
                {chapter5Progress?.inSubBoat ? ' · Barco Subterrâneo' : ''}
                {animState === 'stealth' || animState === 'crouch'
                  ? chapter2Progress?.inCanoe || chapter5Progress?.inSubBoat
                    ? ''
                    : ' · Furtivo'
                  : ''}
                {expression !== 'neutro' ? ` · ${expression}` : ''}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-2 md:gap-x-3 gap-y-1 md:gap-y-2">
            {statMeters.map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.label} className="space-y-0.5 md:space-y-1">
                  <div className="flex items-center justify-between text-[10px] md:text-[11px]">
                    <span className="flex items-center gap-1 text-[#cfc8b6]">
                      <Icon className="w-3 h-3 shrink-0" style={{ color: m.color }} />
                      <span>{m.label}</span>
                    </span>
                    <span className="font-mono-tabular text-[#f4efe2]">{m.value}</span>
                  </div>
                  <div className="h-1 md:h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${pct(m.value, m.max)}%`,
                        backgroundColor: m.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Top-Right Threat State, Inventory & Expedition Menu */}
        <div className="pointer-events-auto order-first sm:order-none w-full sm:w-auto sm:flex-1 min-w-0 flex flex-wrap items-center justify-end gap-1.5 md:gap-2">
          {/* Danger Status + Justified Threat Distance */}
          <div
            className={`min-h-[34px] md:min-h-[42px] px-2.5 md:px-3.5 py-1 md:py-2 rounded-lg border text-[11px] md:text-xs font-medium flex items-center gap-1.5 md:gap-2 whitespace-nowrap ${dStyle.border} ${dStyle.bg} ${dStyle.text}`}
          >
            {threat.dangerLevel === 'perseguicao' ? (
              <ShieldAlert className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
            )}
            <span>{threat.sourceLabel ?? dStyle.label}</span>
            {threat.showDistance && (
              <span className="font-mono-tabular text-[#f4efe2]">
                · {threat.distance}m
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenStages}
            className="min-h-[34px] md:min-h-[42px] px-2.5 md:px-3 py-1 md:py-2 rounded-lg border border-[#62d6f0]/40 bg-[#0b1414]/92 hover:border-[#62d6f0]/75 text-[11px] md:text-xs font-medium text-[#d8f4fa] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <MapIcon className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#62d6f0] shrink-0" />
            <span className="md:hidden">Fase {chapter}/6</span>
            <span className="hidden md:inline">{stageLabel}</span>
            <span className="hidden lg:inline text-[#8ccad8]">· Fases e Passagens</span>
          </button>

          <button
            type="button"
            onClick={onOpenInventory}
            className="min-h-[34px] md:min-h-[42px] px-2.5 md:px-3.5 py-1 md:py-2 rounded-lg border border-white/15 bg-[#0b110e]/92 hover:border-[#c89b4b]/50 text-[11px] md:text-xs font-medium text-[#e7e2d4] flex items-center gap-1.5 md:gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Backpack className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#c89b4b]" />
            <span className="hidden md:inline">Inventário</span>
            <span className="font-mono-tabular text-[#b9ab8a]">
              {carryWeight.toFixed(1)}/{MAX_CARRY_WEIGHT}kg
            </span>
          </button>

          {chapter === 6 && chapter6Progress?.chapter6Completed && onOpenEndingModal && (
            <button
              type="button"
              onClick={onOpenEndingModal}
              className="min-h-[34px] md:min-h-[42px] px-2.5 md:px-3 py-1 md:py-2 rounded-lg border border-[#c89b4b]/60 bg-[#18140b]/92 hover:bg-[#241d0f] text-[11px] md:text-xs font-semibold text-[#f2d084] cursor-pointer whitespace-nowrap shrink-0"
            >
              Ver Epílogo Final
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowObjectives((prev) => !prev)}
            className="min-h-[34px] md:min-h-[42px] px-2.5 md:px-3 py-1 md:py-2 rounded-lg border border-white/15 bg-[#0b110e]/92 hover:border-[#c89b4b]/50 text-[11px] md:text-xs font-medium text-[#e7e2d4] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Compass className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#c89b4b]" />
            <span className="font-mono-tabular">
              {chapter === 6 && chapter6Progress
                ? `M${activeCh6Mission?.number ?? 1}/5`
                : chapter === 5 && chapter5Progress
                ? `M${activeCh5Mission?.number ?? 1}/5`
                : chapter === 4 && chapter4Progress
                ? `M${activeCh4Mission?.number ?? 1}/4`
                : chapter === 3 && chapter3Progress
                ? `M${activeCh3Mission?.number ?? 1}/4`
                : chapter === 2 && chapter2Progress
                ? `M${activeMission?.number ?? 1}/4`
                : `M${activeCh1Mission.number}/3 · ${stats.cluesFound}/${stats.totalClues}`}
            </span>
          </button>

          <LandscapeFullscreenButton variant="hud" />

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            className="min-h-[34px] min-w-[34px] md:min-h-[42px] md:min-w-[42px] flex items-center justify-center rounded-lg border border-white/15 bg-[#0b110e]/92 hover:border-white/30 text-[#e7e2d4] cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#c89b4b]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#c89b4b]" />
            )}
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Abrir menu de pausa"
            className="min-h-[34px] md:min-h-[42px] px-2.5 md:px-3 py-1 md:py-2 rounded-lg border border-white/15 bg-[#0b110e]/92 hover:border-[#c89b4b]/50 text-[11px] md:text-xs font-medium text-[#e7e2d4] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            {paused ? <Menu className="w-3.5 h-3.5 md:w-4 md:h-4" /> : <Pause className="w-3.5 h-3.5 md:w-4 md:h-4" />}
            <span className="hidden md:inline">Menu</span>
          </button>
        </div>
      </div>

      {/* Persistent Objective & Passage Guidance Line */}
      {!paused && (
        <div className="pointer-events-none self-start mt-1.5 px-3 py-1 rounded-md border border-white/10 bg-[#0b110e]/85 text-[11px] text-[#d5cebc] font-mono-tabular max-w-3xl whitespace-normal leading-snug">
          {objectiveGuidance} · Pos X:{Math.round(playerPosition[0])} Z:{Math.round(playerPosition[2])}
        </div>
      )}

      {/* Activity Feed Toast */}
      {activityLog.length > 0 && !paused && (
        <div className="pointer-events-none self-center max-w-lg w-full flex flex-col items-center gap-1.5 my-2">
          {activityLog.slice(0, 2).map((entry) => (
            <div
              key={entry.id}
              className={`px-4 py-2 rounded-lg border text-xs sm:text-sm text-center shadow-md ${
                entry.tone === 'positive'
                  ? 'border-[#5ea87b]/40 bg-[#0d1912]/92 text-[#d8f0e0]'
                  : entry.tone === 'warning'
                  ? 'border-[#c45147]/50 bg-[#1c100f]/92 text-[#f7d8d5]'
                  : 'border-[#b58938]/35 bg-[#0b110e]/92 text-[#ebe5d6]'
              }`}
            >
              {entry.text}
            </div>
          ))}
        </div>
      )}

      {/* Objectives Drawer */}
      {showObjectives && !paused && (
        <div className="pointer-events-auto self-end rounded-xl border border-[#b58938]/30 bg-[#0b110e]/95 p-4 max-w-xs w-full space-y-2.5 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h2 className="font-display text-sm text-[#f4efe2]">
              {chapter === 6
                ? activeCh6Mission?.title ?? 'O Último Encante'
                : chapter === 5
                ? activeCh5Mission?.title ?? 'A Terra dos Encantados'
                : chapter === 4
                ? activeCh4Mission?.title ?? 'A Cidade da Borracha'
                : chapter === 3
                ? activeCh3Mission?.title ?? 'O Coração da Mata'
                : chapter === 2
                ? activeMission?.title ?? 'São Miguel das Águas'
                : activeCh1Mission.title}
            </h2>
            <span className="font-mono-tabular text-[11px] text-[#9c9684]">
              X:{Math.round(playerPosition[0])} Z:{Math.round(playerPosition[2])}
            </span>
          </div>
          {(() => {
            const activeObjList =
              chapter === 6
                ? activeCh6Mission?.objectives ?? []
                : chapter === 5
                ? activeCh5Mission?.objectives ?? []
                : chapter === 4
                ? activeCh4Mission?.objectives ?? []
                : chapter === 3
                ? activeCh3Mission?.objectives ?? []
                : chapter === 2
                ? activeMission?.objectives ?? []
                : activeCh1Mission.objectives;
            const summaryText =
              chapter === 6
                ? activeCh6Mission?.summary
                : chapter === 5
                ? activeCh5Mission?.summary
                : chapter === 4
                ? activeCh4Mission?.summary
                : chapter === 3
                ? activeCh3Mission?.summary
                : chapter === 2
                ? activeMission?.summary
                : activeCh1Mission.summary;
            const completedMain =
              chapter === 6
                ? chapter6Progress?.completedObjectives ?? []
                : chapter === 5
                ? chapter5Progress?.completedObjectives ?? []
                : chapter === 4
                ? chapter4Progress?.completedObjectives ?? []
                : chapter === 3
                ? chapter3Progress?.completedObjectives ?? []
                : chapter === 2
                ? chapter2Progress?.completedObjectives ?? []
                : chapter1Progress?.completedObjectives ?? [];
            const sideDefs =
              chapter === 6
                ? CHAPTER6_SIDE_OBJECTIVES
                : chapter === 5
                ? CHAPTER5_SIDE_OBJECTIVES
                : chapter === 4
                ? CHAPTER4_SIDE_OBJECTIVES
                : chapter === 3
                ? CHAPTER3_SIDE_OBJECTIVES
                : chapter === 2
                ? CHAPTER2_SIDE_OBJECTIVES
                : CHAPTER1_SIDE_OBJECTIVES;
            const completedSide =
              chapter === 6
                ? chapter6Progress?.sideObjectives ?? []
                : chapter === 5
                ? chapter5Progress?.sideObjectives ?? []
                : chapter === 4
                ? chapter4Progress?.sideObjectives ?? []
                : chapter === 3
                ? chapter3Progress?.sideObjectives ?? []
                : chapter === 2
                ? chapter2Progress?.sideObjectives ?? []
                : chapter1Progress?.sideObjectives ?? [];
            const worldPts =
              chapter === 6
                ? CHAPTER6_WORLD_POINTS
                : chapter === 5
                ? CHAPTER5_WORLD_POINTS
                : chapter === 4
                ? CHAPTER4_WORLD_POINTS
                : chapter === 3
                ? CHAPTER3_WORLD_POINTS
                : chapter === 2
                ? CHAPTER2_WORLD_POINTS
                : WORLD_POINTS;
            const regionLabel =
              chapter === 6
                ? 'Locais do Último Encante'
                : chapter === 5
                ? 'Locais da Terra dos Encantados'
                : chapter === 4
                ? 'Locais da Cidade da Borracha'
                : chapter === 3
                ? 'Locais do Santuário'
                : chapter === 2
                ? 'Locais do Rio das Almas'
                : 'Locais do Seringal Velho';

            return (
              <div className="space-y-2.5">
                {summaryText && (
                  <p className="text-[11px] text-[#b9ab8a] leading-snug">{summaryText}</p>
                )}
                <ul className="space-y-1.5 text-xs">
                  {activeObjList.map((obj) => {
                    const done = completedMain.includes(obj.id);
                    return (
                      <li
                        key={obj.id}
                        className={`flex items-start justify-between gap-2 ${
                          done ? 'text-[#7fd19e] line-through' : 'text-[#e5dec9]'
                        }`}
                      >
                        <span>{obj.label}</span>
                        <span className="font-mono-tabular text-[10px] shrink-0">
                          {done ? 'OK' : 'Pendente'}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="border-t border-white/10 pt-2">
                  <div className="text-[10px] uppercase tracking-wider text-[#9c9684] mb-1">
                    Missões Secundárias
                  </div>
                  <ul className="space-y-1 text-[11px]">
                    {sideDefs.map((s) => {
                      const done = completedSide.includes(s.id);
                      return (
                        <li
                          key={s.id}
                          className={`flex items-start justify-between gap-2 ${
                            done ? 'text-[#7fd19e] line-through' : 'text-[#cfc8b6]'
                          }`}
                        >
                          <span>{s.label}</span>
                          <span className="font-mono-tabular text-[10px] shrink-0">
                            {done ? 'OK' : 'Opcional'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="border-t border-white/10 pt-2">
                  <div className="text-[10px] uppercase tracking-wider text-[#9c9684] mb-1">
                    {regionLabel}
                  </div>
                  <ul className="space-y-1 text-[11px] max-h-28 overflow-y-auto">
                    {worldPts.map((wp) => {
                      const done = !wp.repeatable && interactedIds.includes(wp.id);
                      return (
                        <li
                          key={wp.id}
                          className={`flex justify-between gap-2 ${
                            done
                              ? 'text-[#6e776f] line-through'
                              : wp.category === 'passage' || wp.category === 'canoe'
                              ? 'text-[#62d6f0]'
                              : 'text-[#b5b0a1]'
                          }`}
                        >
                          <span className="truncate">{wp.name}</span>
                          <span className="font-mono-tabular text-[10px]">
                            ({Math.round(wp.position[0])},{Math.round(wp.position[1])})
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* BOTTOM BAR: Nearby Interaction + Collapsible Desktop Keyboard Dock (hidden when TouchControls are active) */}
      {!touchControlsActive && (
        <div className="flex flex-col items-center gap-2">
          {nearbyPoint && !paused && (
            <div className="pointer-events-auto rounded-lg border border-[#c89b4b]/60 bg-[#0d1410]/95 px-4 py-2 flex items-center gap-3 shadow-xl">
              <div className="text-left">
                <div className="text-xs font-semibold text-[#f4efe2]">
                  {nearbyPoint.name}
                </div>
                <div className="text-[11px] text-[#b9ab8a]">
                  {nearbyPoint.actionLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onInteract(nearbyPoint)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-md bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                [E] Interagir
              </button>
            </div>
          )}

          <div className="pointer-events-auto flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="px-3 py-1 rounded-t-lg border border-b-0 border-white/15 bg-[#0b110e]/92 text-[11px] text-[#a6a293] hover:text-white flex items-center gap-1 cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Mostrar Ações</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Ocultar Ações</span>
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="rounded-xl border border-white/15 bg-[#0b110e]/94 px-2.5 sm:px-3.5 py-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5 shadow-xl max-w-[96vw]">
                {abilities.map((ab) => {
                  const cd = Math.ceil(cooldowns[ab.id] ?? 0);
                  const missingItem = ab.costItems
                    ? ab.costItems.some(
                        (ci) => getItemCount(inventory, ci.itemId) < ci.quantity
                      )
                    : ab.costItemId
                    ? getItemCount(inventory, ab.costItemId) < (ab.costQty ?? 1)
                    : false;
                  const disabled = cd > 0 || missingItem;
                  return (
                    <button
                      key={ab.id}
                      type="button"
                      disabled={disabled}
                      title={ab.description}
                      onClick={() => onTriggerAbility(ab.id)}
                      className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
                        disabled
                          ? 'border-white/10 bg-[#111714] text-[#6d6a5f] cursor-not-allowed'
                          : 'border-[#b58938]/40 bg-[#141d18] hover:bg-[#1c2922] text-[#f4efe2] cursor-pointer'
                      }`}
                    >
                      <span className="font-mono-tabular text-[11px] text-[#c89b4b]">
                        [{ab.keyHint}]
                      </span>
                      <span>{ab.shortName}</span>
                      {cd > 0 && (
                        <span className="font-mono-tabular text-[#d9847b]">{cd}s</span>
                      )}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={onToggleLantern}
                  className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    stats.lanternOn && stats.lanternOil > 0
                      ? 'border-[#c89b4b]/60 bg-[#221b10] text-[#f4efe2]'
                      : 'border-white/15 bg-[#101613] text-[#a6a293]'
                  }`}
                >
                  <Flame
                    className={`w-3.5 h-3.5 ${
                      stats.lanternOn && stats.lanternOil > 0
                        ? 'text-[#f0ad42]'
                        : 'text-[#6e6b60]'
                    }`}
                  />
                  <span className="hidden sm:inline">[L] Lamparina</span>
                </button>

                <div className="hidden lg:flex items-center gap-2 pl-1 text-[11px] text-[#9c9684] font-mono-tabular">
                  <span>Látex {latexCount}</span>
                  <span aria-hidden="true">·</span>
                  <span>Ervas {herbCount}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PAUSE MENU */}
      {paused && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#b58938]/35 bg-[#101713] p-6 space-y-4 shadow-2xl">
            <div className="border-b border-white/10 pb-3">
              <p className="text-xs text-[#9c9684]">Expedição Pausada</p>
              <h2 id="pause-title" className="font-display text-2xl text-[#f4efe2]">
                Guardiões do Encante
              </h2>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] font-semibold text-sm cursor-pointer"
              >
                Retomar Exploração
              </button>

              <button
                type="button"
                onClick={onOpenStages}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#62d6f0]/35 bg-[#111c1c] hover:bg-[#172828] text-sm font-medium text-[#d8f4fa] flex items-center justify-center gap-2 cursor-pointer"
              >
                <MapIcon className="w-4 h-4 text-[#62d6f0]" />
                <span>Fases e Passagens</span>
              </button>

              <button
                type="button"
                onClick={onOpenInventory}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-white/15 bg-[#151f19] hover:bg-[#1c2921] text-sm font-medium text-[#e7e2d4] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Backpack className="w-4 h-4 text-[#c89b4b]" />
                <span>Abrir Inventário</span>
              </button>

              <button
                type="button"
                onClick={onSaveGame}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-white/15 bg-[#151f19] hover:bg-[#1c2921] text-sm font-medium text-[#e7e2d4] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#5ea87b]" />
                <span>Salvar Progresso</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-white/15 bg-[#151f19] hover:bg-[#1c2921] text-sm font-medium text-[#e7e2d4] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Settings className="w-4 h-4 text-[#c89b4b]" />
                <span>Configurações</span>
              </button>

              <LandscapeFullscreenButton variant="menu" />
              <PWAInstallButton variant="menu" />

              <button
                type="button"
                onClick={onExitToTitle}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#c45147]/40 bg-[#1c1211] hover:bg-[#2a1816] text-sm font-medium text-[#f2cbc7] cursor-pointer"
              >
                Voltar ao Menu Principal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
