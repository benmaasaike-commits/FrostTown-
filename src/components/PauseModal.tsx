import React from 'react';
import { haptics } from '../game/haptics';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onOpenLeaderboard: () => void;
  isMuted: boolean;
  isMusicEnabled: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onReturnTitle,
  onOpenLeaderboard,
  isMuted,
  isMusicEnabled,
  onToggleMute,
  onToggleMusic,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 select-none animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl flex flex-col text-center">
        {/* Title */}
        <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center mx-auto mb-3 text-2xl">
          ❄️
        </div>
        <h2 className="text-2xl font-black text-white">Game Paused</h2>
        <p className="text-xs text-slate-400 mt-1 mb-6">Rest your plow blades and enjoy the quiet winter day</p>

        {/* Action Buttons */}
        <div className="space-y-2.5 mb-6">
          <button
            onClick={onResume}
            className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl text-sm transition-transform active:scale-98 shadow-lg cursor-pointer"
          >
            Resume Plowing (Esc)
          </button>

          <button
            onClick={onOpenLeaderboard}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold rounded-2xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 border border-amber-500/30"
          >
            <span>🏆 Snow Hero Leaderboard</span>
          </button>

          <button
            onClick={onRestart}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-2xl text-xs transition-colors cursor-pointer"
          >
            Restart Current District
          </button>

          <button
            onClick={onReturnTitle}
            className="w-full py-2 bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 font-semibold rounded-2xl text-xs transition-colors cursor-pointer"
          >
            Back to Title Screen
          </button>
        </div>

        {/* Audio & Haptic Toggles */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 py-3 border-t border-b border-slate-800 mb-6">
          <button
            onClick={onToggleMute}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              isMuted ? 'border-red-500/40 bg-red-500/10 text-red-300' : 'border-slate-700 bg-slate-800 text-slate-200'
            }`}
          >
            <span>{isMuted ? '🔇 Muted' : '🔊 Sound FX'}</span>
          </button>

          <button
            onClick={onToggleMusic}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              !isMusicEnabled ? 'border-slate-800 bg-slate-800/40 text-slate-500' : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            <span>{isMusicEnabled ? '🎵 Synth Music' : '🎵 Music Off'}</span>
          </button>

          <button
            onClick={() => {
              const next = !haptics.isEnabled();
              haptics.setEnabled(next);
              if (next) haptics.impact();
            }}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              haptics.isEnabled() ? 'border-sky-500/40 bg-sky-500/10 text-sky-300' : 'border-slate-800 bg-slate-800/40 text-slate-500'
            }`}
            title="Toggle device vibration"
          >
            <span>{haptics.isEnabled() ? '📳 Haptics On' : '📴 Haptics Off'}</span>
          </button>
        </div>

        {/* Controls Card */}
        <div className="text-left bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
          <div className="font-bold text-slate-300 mb-1">Quick Controls</div>
          <div className="flex justify-between">
            <span>Drive & Turn</span>
            <span className="font-mono text-amber-300">WASD / Arrow Keys</span>
          </div>
          <div className="flex justify-between">
            <span>Turbo Boost</span>
            <span className="font-mono text-amber-300">Space / Shift</span>
          </div>
          <div className="flex justify-between">
            <span>Upgrade Garage</span>
            <span className="font-mono text-amber-300">E</span>
          </div>
          <div className="flex justify-between">
            <span>Hide/Show Bottom Dock</span>
            <span className="font-mono text-amber-300">H</span>
          </div>
          <div className="flex justify-between">
            <span>Camera View Mode</span>
            <span className="font-mono text-amber-300">C</span>
          </div>
        </div>
      </div>
    </div>
  );
};
