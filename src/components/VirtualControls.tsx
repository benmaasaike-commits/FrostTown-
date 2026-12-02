import React, { useRef, useState } from 'react';
import { soundManager } from '../audio/synthAudio';
import { haptics } from '../game/haptics';

interface VirtualControlsProps {
  boostPct: number;
  onMove: (forward: number, steer: number) => void;
  onBoost: (boosting: boolean) => void;
  onOpenGarage: () => void;
  onToggleCamera: () => void;
}

export const VirtualControls: React.FC<VirtualControlsProps> = ({
  boostPct,
  onMove,
  onBoost,
  onOpenGarage,
  onToggleCamera,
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

  // Mouse fallback for mobile device emulation in browser
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    startDrag(e.clientX, e.clientY, e.currentTarget);

    const onMouseMove = (me: MouseEvent) => {
      updateStick(me.clientX, me.clientY);
    };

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
    const maxRadius = 42;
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

    // Normalized values: forward is -clampedY, steer is -clampedX
    const normForward = -clampedY / maxRadius;
    const normSteer = -clampedX / maxRadius;
    onMove(normForward, normSteer);
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-20 select-none touch-none">
      {/* LEFT THUMB ZONE: Virtual Analog Joystick */}
      <div className="absolute bottom-6 left-5 sm:left-8 safe-bottom pointer-events-auto">
        <div
          className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 transition-colors flex items-center justify-center touch-none shadow-2xl ${
            isDragging
              ? 'bg-slate-900/80 border-amber-400 shadow-amber-500/20'
              : 'bg-slate-950/65 border-slate-700/60 shadow-black/60'
          }`}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
        >
          {/* Directional cross hair marks */}
          <div className="absolute inset-0 flex items-center justify-center opacity-30 pointer-events-none">
            <div className="w-full h-px bg-slate-400" />
            <div className="h-full w-px bg-slate-400 absolute" />
          </div>

          {/* Inner Analog Stick Knob */}
          <div
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center font-black text-slate-950 shadow-xl border-2 transition-transform duration-75 ${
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
        <div className="text-center text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
          Steer / Drive
        </div>
      </div>

      {/* RIGHT THUMB ZONE: Tactile Action Cluster */}
      <div className="absolute bottom-6 right-5 sm:right-8 safe-bottom pointer-events-auto flex items-end gap-3">
        {/* Aux buttons column (Horn, Workshop, Camera) */}
        <div className="flex flex-col gap-2.5">
          {/* Camera View button */}
          <button
            onClick={onToggleCamera}
            className="w-11 h-11 rounded-2xl bg-slate-900/85 hover:bg-slate-800 border border-slate-700/80 text-sky-300 shadow-xl flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            title="Switch Camera View"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </button>

          {/* Workshop Shop button */}
          <button
            onClick={onOpenGarage}
            className="w-11 h-11 rounded-2xl bg-slate-900/85 hover:bg-slate-800 border border-amber-500/60 text-amber-300 shadow-xl flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            title="Open Workshop"
          >
            <span className="text-lg">🛠️</span>
          </button>

          {/* Air Horn Button */}
          <button
            onClick={() => soundManager.playHorn()}
            className="w-11 h-11 rounded-2xl bg-slate-900/85 hover:bg-slate-800 border border-slate-700/80 text-amber-300 shadow-xl flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            title="Honk Air Horn"
          >
            <span className="text-lg">📯</span>
          </button>
        </div>

        {/* Primary Turbo Boost Button */}
        <div className="flex flex-col items-center">
          <button
            onTouchStart={() => {
              haptics.boost();
              onBoost(true);
            }}
            onTouchEnd={() => onBoost(false)}
            onMouseDown={() => {
              haptics.boost();
              onBoost(true);
            }}
            onMouseUp={() => onBoost(false)}
            className={`w-20 h-20 sm:w-24 sm:h-24 rounded-3xl font-black flex flex-col items-center justify-center shadow-2xl border-2 transition-all active:scale-90 cursor-pointer select-none touch-none ${
              boostPct > 10
                ? 'bg-gradient-to-t from-sky-600 via-sky-500 to-cyan-400 text-white border-sky-200 shadow-sky-500/50'
                : 'bg-slate-800 text-slate-400 border-slate-700 opacity-60'
            }`}
          >
            <svg className="w-6 h-6 mb-0.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            <span className="text-xs font-black tracking-wider">BOOST</span>
            <span className="text-[10px] font-mono opacity-80">{boostPct}%</span>
          </button>
          <span className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
            Hold Turbo
          </span>
        </div>
      </div>
    </div>
  );
};
