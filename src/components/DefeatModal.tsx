import React from 'react';

interface DefeatModalProps {
  missionTitle: string;
  onRespawn: () => void;
  onReturnTitle: () => void;
}

export const DefeatModal: React.FC<DefeatModalProps> = ({ missionTitle, onRespawn, onReturnTitle }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/94 p-4 animate-fade-in">
    <div className="w-full max-w-md rounded-3xl border border-rose-400/35 bg-slate-900 p-6 text-center shadow-2xl">
      <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-3xl">❄️</div>
      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-rose-300">Frostpine setback</div>
      <h2 className="mt-1 text-2xl font-black text-white">The storm knocked you out</h2>
      <p className="mt-2 text-xs leading-5 text-slate-300">
        Your coins and upgrades are safe. Respawn in Frostpine Village and continue <strong>{missionTitle}</strong>.
      </p>
      <div className="mt-5 space-y-2.5">
        <button type="button" onClick={onRespawn} className="min-h-[48px] w-full rounded-2xl bg-amber-500 py-3 text-sm font-black text-slate-950 shadow-lg active:scale-[0.98]">
          Respawn at Village Square
        </button>
        <button type="button" onClick={onReturnTitle} className="min-h-[44px] w-full rounded-2xl bg-slate-800 py-2.5 text-xs font-bold text-slate-300 active:scale-[0.98]">
          Return to Title
        </button>
      </div>
    </div>
  </div>
);
