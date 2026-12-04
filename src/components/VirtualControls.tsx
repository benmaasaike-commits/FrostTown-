import React, { useRef, useState } from 'react';
import { AdventureState } from '../game/adventureSystem';
import { haptics } from '../game/haptics';

interface VirtualControlsProps {
  boostPct: number;
  adventure: AdventureState | null;
  onMove: (forward: number, steer: number) => void;
  onBoost: (boosting: boolean) => void;
  onAttack: () => void;
  onSnowball: () => void;
  onSpecial: () => void;
  onDodge: () => void;
  onContextInteract: () => void;
}

export const VirtualControls: React.FC<VirtualControlsProps> = ({
  boostPct,
  adventure,
  onMove,
  onBoost,
  onAttack,
  onSnowball,
  onSpecial,
  onDodge,
  onContextInteract,
}) => {
  const [stickPos, setStickPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const touchIdRef = useRef<number | null>(null);
  const baseCenterRef = useRef<{ x: number; y: number } | null>(null);

  const startDrag = (clientX: number, clientY: number, currentTarget: HTMLElement) => {
    const rect = currentTarget.getBoundingClientRect();
    baseCenterRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    setIsDragging(true);
    updateStick(clientX, clientY);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    touchIdRef.current = touch.identifier;
    startDrag(touch.clientX, touch.clientY, e.currentTarget);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        updateStick(touch.clientX, touch.clientY);
        break;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        touchIdRef.current = null;
        baseCenterRef.current = null;
        setIsDragging(false);
        setStickPos({ x: 0, y: 0 });
        onMove(0, 0);
        break;
      }
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    startDrag(e.clientX, e.clientY, e.currentTarget);
    const onMouseMove = (me: MouseEvent) => updateStick(me.clientX, me.clientY);
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      baseCenterRef.current = null;
      setIsDragging(false);
      setStickPos({ x: 0, y: 0 });
      onMove(0, 0);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const updateStick = (clientX: number, clientY: number) => {
    if (!baseCenterRef.current) return;
    const maxRadius = 40;
    const dx = clientX - baseCenterRef.current.x;
    const dy = clientY - baseCenterRef.current.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    let clampedX = dx;
    let clampedY = dy;
    if (dist > maxRadius) {
      clampedX = (dx / dist) * maxRadius;
      clampedY = (dy / dist) * maxRadius;
    }

    setStickPos({ x: clampedX, y: clampedY });
    onMove(-clampedY / maxRadius, -clampedX / maxRadius);
  };

  const specialCdPct = adventure?.specialCooldownPct ?? 0;
  const dodgeCdPct = adventure?.dodgeCooldownPct ?? 0;
  const nearby = adventure?.nearbyAction ?? null;

  return (
    <div className="absolute inset-0 pointer-events-none z-25 select-none touch-none">
      {/* LEFT THUMB ZONE: Virtual Analog Joystick */}
      <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-7 safe-bottom safe-left pointer-events-auto">
        <div
          className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 transition-colors flex items-center justify-center touch-none shadow-2xl ${
            isDragging
              ? 'bg-slate-900/90 border-amber-400 shadow-amber-500/20'
              : 'bg-slate-950/75 border-slate-700/70 shadow-black/60'
          }`}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
        >
          <div className="absolute inset-0 flex items-center justify-center opacity-25 pointer-events-none">
            <div className="w-full h-px bg-slate-400" />
            <div className="h-full w-px bg-slate-400 absolute" />
          </div>

          <div
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center font-black text-slate-950 shadow-xl border-2 transition-transform duration-75 ${
              isDragging
                ? 'bg-gradient-to-br from-amber-400 to-amber-500 border-amber-200 scale-105'
                : 'bg-gradient-to-br from-amber-500 to-amber-600 border-amber-300'
            }`}
            style={{
              transform: `translate(${stickPos.x}px, ${stickPos.y}px)`,
            }}
          >
            <svg className="w-5 h-5 text-slate-950" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l4 4h-3v12h3l-4 4-4-4h3V6H8l4-4z" />
            </svg>
          </div>
        </div>
      </div>

      {/* RIGHT THUMB ZONE: Contextual Interact + Ergonomic Combat & Boost Cluster */}
      <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-7 safe-bottom safe-right pointer-events-auto flex flex-col items-end gap-2">
        {/* Contextual Prompt Button (appears only when near Rescue / Barrier / Crate / Boss Shrine) */}
        {nearby && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onContextInteract();
            }}
            className="min-h-[46px] px-4 py-2 rounded-2xl border-2 border-emerald-300 bg-emerald-600/95 hover:bg-emerald-500 text-white shadow-2xl flex items-center gap-2 active:scale-95 cursor-pointer animate-bounce-gentle"
          >
            <span className="text-base">
              {nearby.type === 'rescue'
                ? '❤️'
                : nearby.type === 'barrier'
                ? '💥'
                : nearby.type === 'awaken_boss'
                ? '👑'
                : nearby.type === 'awaken_krampus'
                ? '🔔'
                : '📦'}
            </span>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-xs font-black tracking-wide">{nearby.label}</span>
              <span className="text-[10px] text-emerald-100">{nearby.sublabel}</span>
            </div>
          </button>
        )}

        {/* Action Grid + Hold Turbo Boost */}
        <div className="flex items-end gap-2">
          {/* 2x2 Combat & Dodge Buttons */}
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
            {/* Primary Melee Smash */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onAttack();
              }}
              className="min-w-[66px] min-h-[48px] sm:min-w-[76px] sm:min-h-[52px] rounded-2xl border border-amber-300/40 bg-slate-900/92 hover:bg-slate-800 px-2.5 py-1.5 text-white shadow-xl active:scale-92 transition-transform cursor-pointer flex flex-col items-center justify-center"
            >
              <span className="text-sm leading-none">❄️</span>
              <span className="text-[10px] font-black tracking-wide mt-0.5">SMASH</span>
            </button>

            {/* Ranged Snowball */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onSnowball();
              }}
              className="min-w-[66px] min-h-[48px] sm:min-w-[76px] sm:min-h-[52px] rounded-2xl border border-sky-300/40 bg-sky-950/92 hover:bg-sky-900 px-2.5 py-1.5 text-sky-100 shadow-xl active:scale-92 transition-transform cursor-pointer flex flex-col items-center justify-center"
            >
              <span className="text-sm leading-none">☃️</span>
              <span className="text-[10px] font-black tracking-wide mt-0.5">THROW</span>
            </button>

            {/* Dodge Dash with Cooldown Fill */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onDodge();
              }}
              disabled={dodgeCdPct > 0.05}
              className={`relative overflow-hidden min-w-[66px] min-h-[48px] sm:min-w-[76px] sm:min-h-[52px] rounded-2xl border px-2.5 py-1.5 shadow-xl active:scale-92 transition-transform cursor-pointer flex flex-col items-center justify-center ${
                dodgeCdPct > 0.05
                  ? 'border-slate-700 bg-slate-900/80 text-slate-400'
                  : 'border-emerald-300/40 bg-emerald-950/92 text-emerald-100'
              }`}
            >
              {dodgeCdPct > 0.02 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-slate-950/75 pointer-events-none"
                  style={{ height: `${Math.round(dodgeCdPct * 100)}%` }}
                />
              )}
              <span className="relative z-10 text-sm leading-none">💨</span>
              <span className="relative z-10 text-[10px] font-black tracking-wide mt-0.5">DODGE</span>
            </button>

            {/* Frostburst AoE Special with Cooldown Fill */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onSpecial();
              }}
              disabled={specialCdPct > 0.05}
              className={`relative overflow-hidden min-w-[66px] min-h-[48px] sm:min-w-[76px] sm:min-h-[52px] rounded-2xl border px-2.5 py-1.5 shadow-xl active:scale-92 transition-transform cursor-pointer flex flex-col items-center justify-center ${
                specialCdPct > 0.05
                  ? 'border-slate-700 bg-slate-900/80 text-slate-400'
                  : 'border-cyan-300/60 bg-cyan-950/92 text-cyan-100'
              }`}
            >
              {specialCdPct > 0.02 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-slate-950/75 pointer-events-none"
                  style={{ height: `${Math.round(specialCdPct * 100)}%` }}
                />
              )}
              <span className="relative z-10 text-sm leading-none">⚡</span>
              <span className="relative z-10 text-[10px] font-black tracking-wide mt-0.5">BURST</span>
            </button>
          </div>

          {/* Primary Hold Turbo Boost Button */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              haptics.boost();
              onBoost(true);
            }}
            onPointerUp={() => onBoost(false)}
            onPointerCancel={() => onBoost(false)}
            onPointerLeave={() => onBoost(false)}
            className={`w-[72px] h-[102px] sm:w-[82px] sm:h-[112px] rounded-3xl font-black flex flex-col items-center justify-center shadow-2xl border-2 transition-transform active:scale-92 cursor-pointer select-none touch-none ${
              boostPct > 10
                ? 'bg-gradient-to-t from-sky-600 via-sky-500 to-cyan-400 text-white border-sky-200'
                : 'bg-slate-800/90 text-slate-400 border-slate-700 opacity-75'
            }`}
          >
            <svg className="w-6 h-6 mb-1" viewBox="0 0 24 24" fill="currentColor">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            <span className="text-[11px] font-black tracking-wider">BOOST</span>
            <span className="text-[10px] font-mono tabular-nums opacity-90">{boostPct}%</span>
          </button>
        </div>
      </div>
    </div>
  );
};
