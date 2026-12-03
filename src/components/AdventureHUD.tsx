import React, { useEffect, useState } from 'react';
import { GameEngine } from '../game/gameEngine';

interface AdventureHUDProps {
  engineRef: React.MutableRefObject<GameEngine | null>;
  visible: boolean;
}

export const AdventureHUD: React.FC<AdventureHUDProps> = ({ engineRef, visible }) => {
  const [state, setState] = useState(() => engineRef.current?.adventure?.getState() ?? null);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setInterval(() => {
      const next = engineRef.current?.adventure?.getState() ?? null;
      setState(next);
    }, 220);
    return () => window.clearInterval(timer);
  }, [engineRef, visible]);

  if (!visible || !state) return null;

  const run = (action: 'attack' | 'snowball' | 'special' | 'rescue') => {
    const adventure = engineRef.current?.adventure;
    if (!adventure) return;
    if (action === 'attack') adventure.attack();
    if (action === 'snowball') adventure.throwSnowball();
    if (action === 'special') adventure.special();
    if (action === 'rescue') adventure.rescueNearest();
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      <div className="absolute left-3 right-3 top-3 max-w-2xl rounded-2xl border border-white/15 bg-slate-950/72 p-3 shadow-2xl backdrop-blur-md sm:left-5 sm:right-auto sm:w-[420px]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.22em] text-cyan-300">
              Frostpine Adventure
            </div>
            <div className="text-base font-black text-white">{state.missionTitle}</div>
          </div>
          <div className="rounded-full bg-white/10 px-2 py-1 text-[10px] font-bold text-slate-200">
            ☃️ {state.defeatedSnowmen} &nbsp; 👣 {state.defeatedBigfoots} &nbsp; ❤️ {state.rescuedNeighbors}/{state.totalNeighbors}
          </div>
        </div>

        <div className="mt-2">
          <div className="mb-1 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.18em] text-rose-200">
            <span>❤️ Health</span><span>{Math.ceil(state.playerHealth)}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-rose-400 transition-[width] duration-200" style={{ width: `${state.playerHealth}%` }} />
          </div>
        </div>
        <div className="mt-2 text-xs font-semibold text-slate-200">{state.objective}</div>
        <div className="mt-2 rounded-xl bg-cyan-400/10 px-3 py-2 text-[11px] leading-4 text-cyan-50">
          {state.storyBeat}
        </div>

        {state.bossVisible && (
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.18em] text-cyan-200">
              <span>
                {state.bossKind === 'krampus' ? '🔔 Krampus • Fun-Stealer' : '👑 Frost King'} • Phase {state.bossPhase}
              </span>
              <span>{Math.max(0, Math.ceil(state.bossHealth))}/{state.bossMaxHealth}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-[width] duration-200 ${state.bossKind === 'krampus' ? 'bg-rose-400' : 'bg-cyan-300'}`}
                style={{ width: `${state.bossMaxHealth ? (state.bossHealth / state.bossMaxHealth) * 100 : 0}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="pointer-events-auto absolute bottom-28 left-3 right-3 flex items-end justify-between gap-3 sm:left-auto sm:right-5 sm:w-[420px]">
        <button
          onPointerDown={() => run('rescue')}
          className="rounded-2xl border border-emerald-300/25 bg-emerald-400/15 px-4 py-3 text-xs font-black text-emerald-100 shadow-xl backdrop-blur-md active:scale-95"
        >
          ❤️ RESCUE
        </button>

        <div className="ml-auto grid grid-cols-2 gap-2">
          <button
            onPointerDown={() => run('attack')}
            className="min-h-14 min-w-24 rounded-2xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs font-black text-white shadow-xl backdrop-blur-md active:scale-95"
          >
            ❄️ SMASH
            <span className="hidden sm:block text-[9px] text-slate-400">Z</span>
          </button>
          <button
            onPointerDown={() => run('snowball')}
            className="min-h-14 min-w-24 rounded-2xl border border-sky-300/20 bg-sky-400/15 px-3 py-2 text-xs font-black text-sky-100 shadow-xl backdrop-blur-md active:scale-95"
          >
            ☃️ SNOWBALL
            <span className="hidden sm:block text-[9px] text-slate-400">X</span>
          </button>
          <button
            onPointerDown={() => run('special')}
            className="min-h-14 min-w-24 rounded-2xl border border-cyan-300/25 bg-cyan-400/20 px-3 py-2 text-xs font-black text-cyan-50 shadow-xl backdrop-blur-md active:scale-95"
          >
            ⚡ FROSTBURST
            <span className="hidden sm:block text-[9px] text-slate-400">B</span>
          </button>
        </div>
      </div>
    </div>
  );
};
