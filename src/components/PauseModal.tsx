import React from 'react';
import { haptics } from '../game/haptics';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onOpenLeaderboard: () => void;
  onOpenHowToPlay: () => void;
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
  onOpenHowToPlay,
  isMuted,
  isMusicEnabled,
  onToggleMute,
  onToggleMusic,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-slate-950/92 flex items-center justify-center p-4 select-none animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-md w-full p-5 sm:p-7 shadow-2xl flex flex-col text-center max-h-[92vh] overflow-y-auto">
        <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center mx-auto mb-2.5 text-2xl">
          ❄️
        </div>
        <h2 className="text-2xl font-black text-white">Adventure Paused</h2>
        <p className="text-xs text-slate-400 mt-1 mb-5">
          Catch your breath before braving the Frost King&apos;s eternal storm
        </p>

        {/* Action Buttons */}
        <div className="space-y-2.5 mb-5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[46px] py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl text-sm transition-transform active:scale-98 shadow-lg cursor-pointer"
          >
            Resume Adventure
          </button>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="w-full min-h-[44px] py-2.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 font-bold rounded-2xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 border border-sky-400/30"
          >
            <span>📖 How to Play</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="w-full min-h-[44px] py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold rounded-2xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 border border-amber-500/30"
          >
            <span>🏆 Hall of Heroes</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[44px] py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-2xl text-xs transition-colors cursor-pointer"
          >
            Reset Snow & Enemies
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full min-h-[44px] py-2 bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 font-semibold rounded-2xl text-xs transition-colors cursor-pointer"
          >
            Return to Title Screen
          </button>
        </div>

        {/* Audio & Haptic Toggles */}
        <div className="flex flex-wrap items-center justify-center gap-2 py-3 border-t border-b border-slate-800 mb-4">
          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              isMuted ? 'border-red-500/40 bg-red-500/10 text-red-300' : 'border-slate-700 bg-slate-800 text-slate-200'
            }`}
          >
            <span>{isMuted ? '🔇 Muted' : '🔊 Sound FX'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              !isMusicEnabled ? 'border-slate-800 bg-slate-800/40 text-slate-500' : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            <span>{isMusicEnabled ? '🎵 Synth Music' : '🎵 Music Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !haptics.isEnabled();
              haptics.setEnabled(next);
              if (next) haptics.impact();
            }}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              haptics.isEnabled() ? 'border-sky-500/40 bg-sky-500/10 text-sky-300' : 'border-slate-800 bg-slate-800/40 text-slate-500'
            }`}
          >
            <span>{haptics.isEnabled() ? '📳 Haptics On' : '📴 Haptics Off'}</span>
          </button>
        </div>

        {/* Controls Card */}
        <div className="text-left bg-slate-950/70 p-3 rounded-2xl border border-slate-800/80 text-[11px] text-slate-300 space-y-1">
          <div className="font-bold text-white mb-1">Touch &amp; Optional Keyboard Controls</div>
          <div className="flex justify-between">
            <span>Drive &amp; Steer</span>
            <span className="font-mono text-amber-300">Joystick / WASD</span>
          </div>
          <div className="flex justify-between">
            <span>Plow Smash / Snowball</span>
            <span className="font-mono text-amber-300">SMASH / THROW (Z / X)</span>
          </div>
          <div className="flex justify-between">
            <span>Frostburst / Dodge Dash</span>
            <span className="font-mono text-amber-300">BURST / DODGE (B / Q)</span>
          </div>
          <div className="flex justify-between">
            <span>Rescue / Interact / Boost</span>
            <span className="font-mono text-amber-300">Context / V / Space</span>
          </div>
        </div>
      </div>
    </div>
  );
};
