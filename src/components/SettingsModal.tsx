import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../data/gameData';
import { GameSettings, GraphicsQuality, TouchControlsMode } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onClose,
}) => {
  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const qualityOptions: { id: GraphicsQuality; label: string }[] = [
    { id: 'low', label: 'Baixo' },
    { id: 'medium', label: 'Médio' },
    { id: 'high', label: 'Alto' },
  ];

  const touchOptions: { id: TouchControlsMode; label: string }[] = [
    { id: 'auto', label: 'Automático' },
    { id: 'always', label: 'Sempre Visível' },
    { id: 'hidden', label: 'Oculto' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#b58938]/30 bg-[#101713] p-5 sm:p-7 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 id="settings-title" className="font-display text-xl sm:text-2xl text-[#f4efe2]">
              Configurações
            </h2>
            <p className="text-xs text-[#9c9684] mt-0.5">
              Ajustes aplicados imediatamente e salvos neste dispositivo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#a6a293] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Audio Section */}
        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-[#c89b4b]">Áudio e Atmosfera</h3>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="mute-toggle" className="text-sm text-[#e7e2d4]">
              Silenciar todo o áudio
            </label>
            <button
              id="mute-toggle"
              type="button"
              role="switch"
              aria-checked={settings.muted}
              onClick={() => update('muted', !settings.muted)}
              className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                settings.muted
                  ? 'bg-[#8f382e] text-white'
                  : 'bg-[#1c2921] text-[#cfc8b6] border border-white/15'
              }`}
            >
              {settings.muted ? 'Silenciado' : 'Som Ativo'}
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-[#cfc8b6]">
              <label htmlFor="master-vol">Volume Geral</label>
              <span className="font-mono-tabular">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              id="master-vol"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => update('masterVolume', Number(e.target.value))}
              className="w-full accent-[#c89b4b] cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-[#cfc8b6]">
              <label htmlFor="ambient-vol">Som da Floresta e Chuva</label>
              <span className="font-mono-tabular">{Math.round(settings.ambientVolume * 100)}%</span>
            </div>
            <input
              id="ambient-vol"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.ambientVolume}
              onChange={(e) => update('ambientVolume', Number(e.target.value))}
              className="w-full accent-[#5ea87b] cursor-pointer"
            />
          </div>
        </section>

        {/* Graphics Section */}
        <section className="space-y-4 border-t border-white/10 pt-4">
          <h3 className="text-sm font-semibold text-[#c89b4b]">Gráficos e Clima</h3>

          <div className="space-y-2">
            <span className="block text-sm text-[#e7e2d4]">Qualidade de Renderização</span>
            <div className="grid grid-cols-3 gap-2">
              {qualityOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('graphicsQuality', opt.id)}
                  className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    settings.graphicsQuality === opt.id
                      ? 'bg-[#b58938] text-[#090d0b] border-[#b58938] font-semibold'
                      : 'bg-[#151e19] text-[#cfc8b6] border-white/10 hover:border-white/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="rain-toggle" className="text-sm text-[#e7e2d4]">
              Chuva e partículas ambientais
            </label>
            <button
              id="rain-toggle"
              type="button"
              role="switch"
              aria-checked={settings.rainEnabled}
              onClick={() => update('rainEnabled', !settings.rainEnabled)}
              className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                settings.rainEnabled
                  ? 'bg-[#2c5e43] text-white'
                  : 'bg-[#1c2921] text-[#9c9684] border border-white/15'
              }`}
            >
              {settings.rainEnabled ? 'Ativada' : 'Desativada'}
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-[#cfc8b6]">
              <label htmlFor="fog-density">Densidade da Neblina</label>
              <span className="font-mono-tabular">{settings.fogDensity.toFixed(1)}x</span>
            </div>
            <input
              id="fog-density"
              type="range"
              min={0.5}
              max={1.5}
              step={0.1}
              value={settings.fogDensity}
              onChange={(e) => update('fogDensity', Number(e.target.value))}
              className="w-full accent-[#c89b4b] cursor-pointer"
            />
          </div>
        </section>

        {/* Controls Section */}
        <section className="space-y-4 border-t border-white/10 pt-4">
          <h3 className="text-sm font-semibold text-[#c89b4b]">Controles</h3>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-[#cfc8b6]">
              <label htmlFor="cam-sens">Sensibilidade da Câmera</label>
              <span className="font-mono-tabular">{settings.cameraSensitivity.toFixed(1)}x</span>
            </div>
            <input
              id="cam-sens"
              type="range"
              min={0.4}
              max={2.0}
              step={0.1}
              value={settings.cameraSensitivity}
              onChange={(e) => update('cameraSensitivity', Number(e.target.value))}
              className="w-full accent-[#c89b4b] cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-sm text-[#e7e2d4]">Controles na Tela (Toque)</span>
            <div className="grid grid-cols-3 gap-2">
              {touchOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('touchControlsMode', opt.id)}
                  className={`min-h-[42px] px-2 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    settings.touchControlsMode === opt.id
                      ? 'bg-[#b58938] text-[#090d0b] border-[#b58938] font-semibold'
                      : 'bg-[#151e19] text-[#cfc8b6] border-white/10 hover:border-white/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_SETTINGS })}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#cfc8b6] hover:text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Padrões</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] font-semibold text-sm cursor-pointer whitespace-nowrap"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
