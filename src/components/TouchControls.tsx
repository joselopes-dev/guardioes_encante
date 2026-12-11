import React, { useEffect, useRef, useState } from 'react';
import { VirtualInputState } from '../three/AmazonScene';
import { CharacterId } from '../types/game';

interface TouchControlsProps {
  visible: boolean;
  characterId: CharacterId;
  virtualInputRef: React.MutableRefObject<VirtualInputState>;
  nearbyActionLabel: string | null;
  arrowCount: number;
  onInteract: () => void;
  onShootArrow: () => void;
  onDodge: () => void;
  onTriggerAbility: (abilityId: string) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  characterId,
  virtualInputRef,
  nearbyActionLabel,
  arrowCount,
  onInteract,
  onShootArrow,
  onDodge,
  onTriggerAbility,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);
  const [crouching, setCrouching] = useState(false);
  const [aiming, setAiming] = useState(false);
  const [defending, setDefending] = useState(false);

  useEffect(() => {
    if (!visible) {
      pointerIdRef.current = null;
      setKnobOffset({ x: 0, y: 0 });
      setDefending(false);
      virtualInputRef.current.moveX = 0;
      virtualInputRef.current.moveY = 0;
      virtualInputRef.current.jumpRequested = false;
      virtualInputRef.current.defending = false;
    }
  }, [visible, virtualInputRef]);

  if (!visible) return null;

  const maxRadius = 40;

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    virtualInputRef.current.moveX = dx / maxRadius;
    virtualInputRef.current.moveY = -dy / maxRadius;
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    virtualInputRef.current.moveX = 0;
    virtualInputRef.current.moveY = 0;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    resetStick();
  };

  const toggleSprint = () => {
    const next = !sprinting;
    setSprinting(next);
    if (next && crouching) {
      setCrouching(false);
      virtualInputRef.current.crouching = false;
    }
    virtualInputRef.current.sprinting = next;
  };

  const toggleCrouch = () => {
    const next = !crouching;
    setCrouching(next);
    if (next && sprinting) {
      setSprinting(false);
      virtualInputRef.current.sprinting = false;
    }
    virtualInputRef.current.crouching = next;
  };

  const requestJump = () => {
    virtualInputRef.current.jumpRequested = true;
  };

  const toggleAim = () => {
    const next = !aiming;
    setAiming(next);
    virtualInputRef.current.aiming = next;
  };

  const toggleDefend = (active: boolean) => {
    setDefending(active);
    virtualInputRef.current.defending = active;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 sm:bottom-6 z-30 flex items-end justify-between px-4 sm:px-8">
      {/* Left Analog Stick + Sprint / Crouch / Jump */}
      <div className="pointer-events-auto flex flex-col items-start gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSprint}
            aria-pressed={sprinting}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
              sprinting
                ? 'bg-[#5ea87b] text-[#090d0b] border-[#5ea87b]'
                : 'bg-[#0b120e]/85 text-[#e7e2d4] border-white/20'
            }`}
          >
            {sprinting ? 'Correndo' : 'Correr'}
          </button>

          <button
            type="button"
            onClick={toggleCrouch}
            aria-pressed={crouching}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
              crouching
                ? 'bg-[#c89b4b] text-[#090d0b] border-[#c89b4b]'
                : 'bg-[#0b120e]/85 text-[#e7e2d4] border-white/20'
            }`}
          >
            {crouching ? 'Furtivo' : 'Agachar'}
          </button>

          <button
            type="button"
            onClick={requestJump}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-white/20 bg-[#0b120e]/85 active:bg-[#1a2820] text-[#e7e2d4] text-xs font-semibold whitespace-nowrap"
          >
            Pular
          </button>
        </div>

        <div
          ref={padRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="application"
          aria-label="Direcional tátil de movimento"
          className="relative w-26 h-26 sm:w-28 sm:h-28 rounded-full border border-[#b58938]/40 bg-[#0b120e]/80 flex items-center justify-center touch-none select-none"
        >
          <div className="w-14 h-14 rounded-full border border-white/10" />
          <div
            className="absolute w-10 h-10 rounded-full bg-[#b58938] border-2 border-[#f4efe2]/80 shadow-lg transition-transform duration-75"
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
      </div>

      {/* Right Context & Combat / Ritual Actions */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        {nearbyActionLabel && (
          <button
            type="button"
            onClick={onInteract}
            className="min-h-[46px] px-4 py-2 rounded-lg bg-[#b58938] active:bg-[#d1a44d] text-[#090d0b] font-semibold text-xs sm:text-sm shadow-lg whitespace-nowrap"
          >
            {nearbyActionLabel}
          </button>
        )}

        {characterId === 'taina' ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={toggleAim}
              aria-pressed={aiming}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                aiming
                  ? 'bg-[#c89b4b] text-[#090d0b] border-[#c89b4b]'
                  : 'bg-[#0b120e]/85 text-[#e7e2d4] border-white/20'
              }`}
            >
              {aiming ? 'Mirando' : 'Mirar'}
            </button>

            <button
              type="button"
              disabled={arrowCount <= 0}
              onClick={onShootArrow}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                arrowCount > 0
                  ? 'bg-[#a34329] active:bg-[#c45147] text-white border-[#d9674e]'
                  : 'bg-[#121614]/80 text-[#6d6a5f] border-white/10'
              }`}
            >
              Atirar ({arrowCount})
            </button>

            <button
              type="button"
              onClick={onDodge}
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-white/20 bg-[#0b120e]/85 active:bg-[#1a2820] text-[#e7e2d4] text-xs font-semibold whitespace-nowrap"
            >
              Esquivar
            </button>

            <button
              type="button"
              onPointerDown={() => toggleDefend(true)}
              onPointerUp={() => toggleDefend(false)}
              onPointerCancel={() => toggleDefend(false)}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                defending
                  ? 'bg-[#5ea87b] text-[#090d0b] border-[#5ea87b]'
                  : 'bg-[#0b120e]/85 text-[#e7e2d4] border-white/20'
              }`}
            >
              Defender
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onTriggerAbility('iara_fumaca')}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#5ea87b]/40 bg-[#0b120e]/85 active:bg-[#1a2f22] text-[#e7e2d4] text-xs font-semibold whitespace-nowrap"
            >
              Fumaça
            </button>
            <button
              type="button"
              onClick={() => onTriggerAbility('iara_barreira')}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#c89b4b]/40 bg-[#0b120e]/85 active:bg-[#2a2112] text-[#e7e2d4] text-xs font-semibold whitespace-nowrap"
            >
              Barreira
            </button>
            <button
              type="button"
              onClick={() => onTriggerAbility('iara_visao')}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-white/20 bg-[#0b120e]/85 active:bg-[#19241e] text-[#e7e2d4] text-xs font-semibold whitespace-nowrap"
            >
              Visão
            </button>
            <button
              type="button"
              onClick={() => onTriggerAbility('iara_cura')}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#5ea87b]/50 bg-[#13261a]/90 active:bg-[#1d3927] text-[#e7e2d4] text-xs font-semibold whitespace-nowrap"
            >
              Cura
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
