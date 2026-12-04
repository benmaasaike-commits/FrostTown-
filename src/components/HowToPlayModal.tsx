import React from 'react';

interface HowToPlayModalProps {
  onClose: () => void;
  firstLaunch?: boolean;
}

const tips = [
  ['🚜', 'Drive & Plow', 'Use the left joystick or WASD to drive. Keep moving to clear snow, build combo streaks and earn coins.'],
  ['❄️', 'Combat', 'SMASH breaks enemies, crates and ice barriers. THROW attacks from range. BURST pierces ice shields. DODGE gets you out of telegraphed attacks.'],
  ['🏠', 'Rescue', 'Walk up to a sealed cottage and use the context button to rescue the villager once nearby enemies are defeated.'],
  ['🪙', 'Spend Coins', 'Open the Workshop to upgrade plow width, engine, traction, blade, combat systems and your plow appearance.'],
  ['👑', 'Bosses', 'Frost King and Krampus have four phases. Scrooge has a contract shield while his commanded snowmen are alive.'],
];

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose, firstLaunch = false }) => (
  <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/96 p-4">
    <div className="w-full max-w-2xl rounded-3xl border border-cyan-300/25 bg-slate-900/98 p-5 sm:p-7 shadow-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-xs font-black uppercase tracking-[0.2em] text-cyan-300">Frostpine Field Guide</div>
          <h2 className="mt-1 text-2xl sm:text-3xl font-black text-white">
            {firstLaunch ? 'How to Play Frostpine' : 'How to Play'}
          </h2>
          <p className="mt-1 text-sm text-slate-400">Drive smart. Clear the snow. Rescue Frostpine. Don’t pay Scrooge.</p>
        </div>
        <button type="button" onClick={onClose} className="min-w-[44px] min-h-[44px] rounded-2xl bg-slate-800 text-slate-200 border border-slate-700 text-xl cursor-pointer">×</button>
      </div>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
        {tips.map(([icon, title, body]) => (
          <div key={title} className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
            <div className="flex items-center gap-2">
              <span className="text-xl">{icon}</span>
              <h3 className="text-sm font-black text-white">{title}</h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{body}</p>
          </div>
        ))}
      </div>

      <button type="button" onClick={onClose} className="mt-5 w-full min-h-[48px] rounded-2xl bg-amber-500 text-slate-950 font-black shadow-lg cursor-pointer">
        {firstLaunch ? 'Start Expedition' : 'Back to Adventure'}
      </button>
    </div>
  </div>
);
