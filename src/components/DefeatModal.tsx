import React from 'react';

interface DefeatModalProps {
  missionTitle: string;
  onRespawn: () => void;
  onReturnTitle: () => void;
}

export const DefeatModal: React.FC<DefeatModalProps> = ({
  missionTitle,
  onRespawn,
  onReturnTitle,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-slate-950/92 flex items-center justify-center p-4 select-none animate-fade-in">
      <div className="bg-slate-900 border border-rose-500/40 rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col text-center">
        <div className="w-14 h-14 rounded-3xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center mx-auto mb-3 text-3xl">
          ❄️
        </div>
        <div className="text-xs font-bold uppercase tracking-wider text-rose-400 mb-1">
          Rig Overwhelmed
        </div>
        <h2 className="text-2xl font-black text-white">Knocked Out in the Storm</h2>
        <p className="text-xs text-slate-300 mt-2 mb-5">
          Your coins, upgrades, and rescued neighbors in <strong>{missionTitle}</strong> are safe. Regroup at Frostpine Square and push back!
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onRespawn}
            className="w-full min-h-[48px] py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl text-sm transition-transform active:scale-98 cursor-pointer shadow-lg"
          >
            Respawn at Village Square
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full min-h-[44px] py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-xs transition-colors cursor-pointer"
          >
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
