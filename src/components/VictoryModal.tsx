import confetti from 'canvas-confetti';
import React, { useEffect, useState } from 'react';
import { soundManager } from '../audio/synthAudio';
import { getStoredPlayerName, recordScore } from '../game/leaderboard';

interface VictoryModalProps {
  missionTitle: string;
  district: string;
  clearancePct: number;
  rewardCoins: number;
  currentScore: number;
  maxCombo: number;
  timeSeconds: number;
  rescuedNeighbors: number;
  totalNeighbors: number;
  defeatedEnemies: number;
  onNewExpedition: () => void;
  onContinueExploring: () => void;
  onOpenLeaderboard: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  missionTitle,
  district,
  clearancePct,
  rewardCoins,
  currentScore,
  maxCombo,
  timeSeconds,
  rescuedNeighbors,
  totalNeighbors,
  defeatedEnemies,
  onNewExpedition,
  onContinueExploring,
  onOpenLeaderboard,
}) => {
  const [rankingResult, setRankingResult] = useState<{ rank: number; title: string; badge: string } | null>(null);

  useEffect(() => {
    soundManager.playVictoryFanfare();

    const playerName = getStoredPlayerName();
    const result = recordScore(
      playerName,
      currentScore,
      district,
      clearancePct,
      maxCombo,
      timeSeconds
    );
    setRankingResult(result);

    try {
      confetti({
        particleCount: 95,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#fbbf24', '#f8fafc', '#34d399', '#f43f5e'],
      });
    } catch {
      // safe fallback
    }
  }, []);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/92 flex items-center justify-center p-4 select-none animate-fade-in">
      <div className="bg-slate-900 border border-amber-500/50 rounded-3xl max-w-md w-full p-5 sm:p-7 shadow-2xl flex flex-col text-center max-h-[92vh] overflow-y-auto">
        <div className="w-14 h-14 rounded-3xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center mx-auto mb-2.5 text-3xl shadow-lg">
          {rankingResult?.badge || '👑'}
        </div>

        <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
          Winter Fun Restored!
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white">Frostpine Saved!</h2>
        <p className="text-xs text-sky-300 font-semibold mt-0.5">{missionTitle}</p>

        {rankingResult && (
          <div className="my-3 py-2 px-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs font-bold text-amber-200">
            Ranked <strong className="text-white text-sm font-mono">#{rankingResult.rank}</strong> • Hero Title:{' '}
            <strong className="text-amber-300">{rankingResult.title}</strong>
          </div>
        )}

        <p className="text-xs text-slate-300 mb-4 leading-relaxed">
          You shattered the living Ice Cube Frost King and defeated KRAMPUS • THE FUN-STEALER! Stolen toys, laughter, golden sunlight, and winter celebration return to Frostpine.
        </p>

        <div className="grid grid-cols-3 gap-2 bg-slate-950/80 p-3 rounded-2xl border border-slate-800 mb-5">
          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase font-bold text-slate-400">Rescued</span>
            <span className="text-base font-black font-mono text-emerald-400 tabular-nums">
              {rescuedNeighbors}/{totalNeighbors}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase font-bold text-slate-400">Monsters</span>
            <span className="text-base font-black font-mono text-sky-400 tabular-nums">
              {defeatedEnemies}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase font-bold text-slate-400">Score</span>
            <span className="text-base font-black font-mono text-amber-300 tabular-nums">
              {currentScore.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="text-xs font-mono font-bold text-emerald-300 mb-4">
          Grand Finale Bounty: +{rewardCoins.toLocaleString()} 🪙
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onContinueExploring}
            className="w-full min-h-[46px] py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-2xl text-sm transition-transform active:scale-98 shadow-xl cursor-pointer"
          >
            Keep Exploring Spring Dawn
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="w-full min-h-[44px] py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-bold rounded-2xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <span>🏆 View Hall of Heroes</span>
          </button>

          <button
            type="button"
            onClick={onNewExpedition}
            className="w-full min-h-[44px] py-2 bg-slate-800/70 hover:bg-slate-800 text-slate-300 font-semibold rounded-2xl text-xs transition-colors cursor-pointer"
          >
            Start New Expedition (Keep Upgrades)
          </button>
        </div>
      </div>
    </div>
  );
};
