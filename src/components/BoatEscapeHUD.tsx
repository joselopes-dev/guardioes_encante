import React from 'react';
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  Compass,
  RotateCcw,
  Shield,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  BoatEscapeControlRef,
  BoatEscapeTelemetry,
} from '../three/RiverEscapeScene';
import { EscapeDifficulty, EscapeSequenceConfig } from '../types/game';

interface BoatEscapeHUDProps {
  config: EscapeSequenceConfig;
  telemetry: BoatEscapeTelemetry;
  difficulty: EscapeDifficulty;
  repairStock: number;
  controlRef: React.MutableRefObject<BoatEscapeControlRef>;
  onChangeDifficulty: (d: EscapeDifficulty) => void;
  onRequestRepair: () => void;
  onRestartCheckpoint: () => void;
  onAbortToStage: () => void;
}

export const BoatEscapeHUD: React.FC<BoatEscapeHUDProps> = ({
  config,
  telemetry,
  difficulty,
  repairStock,
  controlRef,
  onChangeDifficulty,
  onRequestRepair,
  onRestartCheckpoint,
  onAbortToStage,
}) => {
  const pct = Math.min(
    100,
    Math.round((telemetry.distanceMeters / Math.max(1, telemetry.distanceGoal)) * 100)
  );
  const hullPct = Math.max(0, Math.min(100, telemetry.hull));

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar: Escape Progress, Hull Meter & Difficulty */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-xl border border-[#c89b4b]/45 bg-[#0b110e]/94 p-3.5 sm:p-4 max-w-md w-full space-y-2.5 shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#c89b4b] truncate">
                {config.vesselName} · A bordo: {config.passengerNames.join(', ')}
              </div>
              <h2 className="font-display text-base sm:text-lg text-[#f4efe2] truncate">
                {config.title}
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-[#62e6b8] shrink-0">
              {telemetry.distanceMeters}/{telemetry.distanceGoal}m
            </span>
          </div>

          {/* River Progress */}
          <div className="space-y-1">
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#62e6b8] transition-all duration-150"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#a6a293] font-mono-tabular">
              <span>{telemetry.checkpointReached ? 'Ponto de Apoio (50%) Salvo' : 'Travessia Inicial'}</span>
              <span>{pct}%</span>
            </div>
          </div>

          {/* Hull Integrity */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-[#e7e2d4]">
                <Shield className="w-3.5 h-3.5 text-[#c89b4b]" />
                <span>Integridade do Casco</span>
              </span>
              <span
                className={`font-mono-tabular font-semibold ${
                  hullPct < 35 ? 'text-[#ff8a7a]' : 'text-[#f4efe2]'
                }`}
              >
                {hullPct}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  hullPct < 35 ? 'bg-[#c45147]' : 'bg-[#c89b4b]'
                }`}
                style={{ width: `${hullPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right Controls: Difficulty & Return */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="rounded-lg border border-white/15 bg-[#0b110e]/94 p-1 flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeDifficulty('normal')}
              className={`min-h-[36px] px-3 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                difficulty === 'normal'
                  ? 'bg-[#5ea87b] text-[#090d0b]'
                  : 'text-[#b9ab8a] hover:text-white'
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => onChangeDifficulty('desafiador')}
              className={`min-h-[36px] px-3 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                difficulty === 'desafiador'
                  ? 'bg-[#d66e3a] text-[#090d0b]'
                  : 'text-[#b9ab8a] hover:text-white'
              }`}
            >
              Desafiador
            </button>
          </div>

          <button
            type="button"
            onClick={onAbortToStage}
            className="min-h-[42px] px-3.5 py-2 rounded-lg border border-white/15 bg-[#0b110e]/94 hover:bg-[#17221c] text-xs font-medium text-[#e7e2d4] cursor-pointer whitespace-nowrap"
          >
            Voltar à Margem
          </button>
        </div>
      </div>

      {/* Center Dynamic Banner */}
      {telemetry.bannerText && !telemetry.failed && (
        <div className="pointer-events-none self-center max-w-lg rounded-lg border border-[#c89b4b]/45 bg-[#0b110e]/94 px-5 py-2.5 text-center text-xs sm:text-sm text-[#f4efe2] shadow-lg">
          {telemetry.bannerText}
        </div>
      )}

      {/* Checkpoint Retry Overlay when Hull Hits 0 */}
      {telemetry.failed && (
        <div className="pointer-events-auto self-center max-w-md w-full rounded-xl border border-[#c45147]/55 bg-[#120d0c]/96 p-6 space-y-4 text-center shadow-2xl">
          <Compass className="w-8 h-8 text-[#e89b4b] mx-auto" />
          <h3 className="font-display text-2xl text-[#f4efe2]">
            Casco Avariado na Correnteza
          </h3>
          <p className="text-sm text-[#d6cfbd] leading-relaxed">
            {telemetry.checkpointReached
              ? 'Os passageiros mantiveram a embarcação à tona até o banco de areia. Você pode retomar imediatamente do Ponto de Apoio (50%) com o casco reparado!'
              : 'A correnteza jogou a embarcação contra os troncos. Recomece da margem com segurança.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={onAbortToStage}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-white/15 bg-[#191d1a] text-xs sm:text-sm text-[#e7e2d4] cursor-pointer"
            >
              Voltar à Fase
            </button>
            <button
              type="button"
              onClick={onRestartCheckpoint}
              className="flex-1 min-h-[44px] px-5 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                {telemetry.checkpointReached ? 'Retomar do Apoio (50%)' : 'Tentar Novamente'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Controls: Steer + Throttle + Repair (works great on both Desktop & Touch!) */}
      <div className="pointer-events-auto flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => {
              controlRef.current.steer = -1;
            }}
            onPointerUp={() => {
              if (controlRef.current.steer < 0) controlRef.current.steer = 0;
            }}
            onPointerLeave={() => {
              if (controlRef.current.steer < 0) controlRef.current.steer = 0;
            }}
            className="min-h-[52px] min-w-[68px] px-4 rounded-xl border border-white/20 bg-[#0b110e]/92 active:bg-[#1e2c24] text-[#f4efe2] flex items-center justify-center gap-1.5 cursor-pointer select-none"
            aria-label="Virar embarcação à esquerda"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-xs font-semibold">Esq</span>
          </button>

          <button
            type="button"
            onPointerDown={() => {
              controlRef.current.steer = 1;
            }}
            onPointerUp={() => {
              if (controlRef.current.steer > 0) controlRef.current.steer = 0;
            }}
            onPointerLeave={() => {
              if (controlRef.current.steer > 0) controlRef.current.steer = 0;
            }}
            className="min-h-[52px] min-w-[68px] px-4 rounded-xl border border-white/20 bg-[#0b110e]/92 active:bg-[#1e2c24] text-[#f4efe2] flex items-center justify-center gap-1.5 cursor-pointer select-none"
            aria-label="Virar embarcação à direita"
          >
            <span className="text-xs font-semibold">Dir</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        <div className="hidden md:block text-xs text-[#cfc8b6] bg-[#0b110e]/90 border border-white/15 rounded-lg px-4 py-2">
          <strong className="text-white">A / D</strong> ou <strong className="text-white">Setas</strong>: Leme ·{' '}
          <strong className="text-white">W / S</strong>: Remar / Frear ·{' '}
          <strong className="text-white">R</strong>: Reparar Casco
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRequestRepair}
            disabled={hullPct >= 99}
            className={`min-h-[52px] px-4 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              hullPct >= 99
                ? 'border-white/10 bg-[#121714]/85 text-[#6d6a5f] cursor-not-allowed'
                : 'border-[#5ea87b]/60 bg-[#13261a]/95 hover:bg-[#1b3625] text-[#f4efe2]'
            }`}
          >
            <Wrench className="w-4 h-4 text-[#5ea87b]" />
            <span>[R] Reparar ({repairStock > 0 ? repairStock : 'Emergência'})</span>
          </button>

          <button
            type="button"
            onPointerDown={() => {
              controlRef.current.throttle = -0.6;
            }}
            onPointerUp={() => {
              controlRef.current.throttle = 0;
            }}
            onPointerLeave={() => {
              controlRef.current.throttle = 0;
            }}
            className="min-h-[52px] px-3.5 rounded-xl border border-white/20 bg-[#0b110e]/92 active:bg-[#1f2924] text-[#e7e2d4] flex items-center gap-1.5 cursor-pointer select-none"
          >
            <Anchor className="w-4 h-4 text-[#c89b4b]" />
            <span className="text-xs font-semibold">Frear</span>
          </button>

          <button
            type="button"
            onPointerDown={() => {
              controlRef.current.throttle = 1;
            }}
            onPointerUp={() => {
              controlRef.current.throttle = 0;
            }}
            onPointerLeave={() => {
              controlRef.current.throttle = 0;
            }}
            className="min-h-[52px] px-4 rounded-xl bg-[#b58938] active:bg-[#d1a44d] text-[#090d0b] text-xs font-semibold flex items-center gap-1.5 cursor-pointer select-none"
          >
            <Zap className="w-4 h-4" />
            <span>Acelerar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
