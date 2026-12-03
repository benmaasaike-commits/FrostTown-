import confetti from 'canvas-confetti';
import React, { useEffect, useState } from 'react';
import { soundManager } from '../audio/synthAudio';
import { getStoredPlayerName, recordScore } from '../game/leaderboard';
import { Mission } from '../game/types';

interface VictoryModalProps {
  mission: Mission;
  clearancePct: number;
  rewardCoins: number;
  currentScore: number;
  maxCombo: number;
  timeSeconds: number;
  onNextMission: () => void;
  onContinuePlowing: () => void;
  onOpenLeaderboard: () => void;
  isFinal?: boolean;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  mission,
  clearancePct,
  rewardCoins,
  currentScore,
  maxCombo,
  timeSeconds,
  onNextMission,
  onContinuePlowing,
  onOpenLeaderboard,
  isFinal = false,
}) => {
  const [rankingResult, setRankingResult] = useState<{ rank: number; title: string; badge: string } | null>(null);

  useEffect(() => {
    soundManager.playVictoryFanfare();

    // Record score to leaderboard
    const playerName = getStoredPlayerName();
    const result = recordScore(
      playerName,
      currentScore,
      mission.district,
      clearancePct,
      maxCombo,
      timeSeconds
    );
    setRankingResult(result);

    // Confetti burst
    try {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#fbbf24', '#f8fafc', '#34d399', '#f43f5e'],
      });
    } catch (e) {
      // safe fallback
    }
  }, []);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 select-none animate-fade-in">
      <div className="bg-slate-900 border border-amber-500/50 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl shadow-amber-500/10 flex flex-col text-center">
        {/* Badge */}
        <div className="w-16 h-16 rounded-3xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center mx-auto mb-3 text-3xl shadow-lg">
          {rankingResult?.badge || '🏆'}
        </div>

        <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
          {isFinal ? 'Winter Fun Restored!' : 'Chapter Complete!'}
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white">{mission.title}</h2>

        {/* Snow Hero Promotion Banner */}
        {rankingResult && (
          <div className="my-3 py-2 px-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs font-bold text-amber-200">
            Ranked <strong className="text-white text-sm font-mono">#{rankingResult.rank}</strong> • Snow Hero Title: <strong className="text-amber-300">{rankingResult.title}</strong>
          </div>
        )}

        <p className="text-xs text-slate-400 mb-4">
          {isFinal
            ? 'The toys, laughter, and winter fun are back. Frostpine can finally celebrate.'
            : 'The storm has been pushed back. Your next district contract is waiting.'}
        </p>

        {/* Stats card */}
        <div className="grid grid-cols-3 gap-2 bg-slate-950/70 p-3 rounded-2xl border border-slate-800 mb-5">
          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase font-bold text-slate-400">Road Cleared</span>
            <span className="text-base font-black font-mono text-sky-400 tabular-nums">
              {clearancePct.toFixed(1)}%
            </span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase font-bold text-slate-400">Efficiency</span>
            <span className="text-base font-black font-mono text-amber-300 tabular-nums">
              {currentScore.toLocaleString()}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase font-bold text-slate-400">Bounty</span>
            <span className="text-base font-black font-mono text-emerald-400 tabular-nums">
              +🪙 {rewardCoins}
            </span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="space-y-2.5">
          <button
            onClick={onNextMission}
            className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-2xl text-sm transition-transform active:scale-98 shadow-xl shadow-amber-950/40 cursor-pointer"
          >
  {isFinal ? 'Return to Frostpine Village' : 'Next District Contract ➔'}
          </button>

          <button
            onClick={onOpenLeaderboard}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-bold rounded-2xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <span>🏆 View Full Leaderboard</span>
          </button>

          <button
            onClick={onContinuePlowing}
            className="w-full py-2 bg-slate-800/60 hover:bg-slate-800 text-slate-400 font-semibold rounded-2xl text-xs transition-colors cursor-pointer"
          >
            Keep Plowing This Area (Free Roam)
          </button>
        </div>
      </div>
    </div>
  );
};
