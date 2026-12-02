import confetti from 'canvas-confetti';
import React, { useEffect, useState } from 'react';
import { soundManager } from '../audio/synthAudio';
import {
  claimChallengeReward,
  DailyChallenge,
  getTimeUntilReset,
  getTodayKey,
  loadDailyChallenges,
} from '../game/dailyChallenges';
import { haptics } from '../game/haptics';
import { getLeaderboard, getSnowHeroTitle, getStoredPlayerName } from '../game/leaderboard';
import { GameMode } from '../game/types';
import { GLEE_BRAND, RESCUE_HOUSES } from '../game/gameConfig';
import { PWAInstallButton } from './PWAControls';

interface TitleScreenProps {
  onStartGame: (mode: GameMode) => void;
  onOpenGarage: () => void;
  onOpenLeaderboard: () => void;
  onClaimReward: (rewardCoins: number) => void;
  coins: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStartGame,
  onOpenGarage,
  onOpenLeaderboard,
  onClaimReward,
  coins,
}) => {
  const playerName = getStoredPlayerName();
  const topScores = getLeaderboard('global');
  const topRecord = topScores[0];
  const userTitle = getSnowHeroTitle(coins * 4);

  const [challenges, setChallenges] = useState<DailyChallenge[]>([]);
  const [resetTimer, setResetTimer] = useState(getTimeUntilReset());
  const [hapticsActive, setHapticsActive] = useState(haptics.isEnabled());
  const [mobileTab, setMobileTab] = useState<'play' | 'challenges'>('play');

  // Load daily challenges and update reset timer
  useEffect(() => {
    setChallenges(loadDailyChallenges());

    const interval = setInterval(() => {
      setResetTimer(getTimeUntilReset());
      // Refresh challenges in case new day arrived
      setChallenges(loadDailyChallenges());
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleClaimReward = (id: string) => {
    const { rewardCoins, challenges: updated } = claimChallengeReward(id);
    if (rewardCoins > 0) {
      setChallenges([...updated]);
      onClaimReward(rewardCoins);
      soundManager.playVictoryFanfare();
      haptics.challengeComplete();

      // Confetti burst on claiming daily objective
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.65 },
        colors: ['#38bdf8', '#fbbf24', '#f8fafc', '#34d399'],
      });
    }
  };

  const toggleHaptics = () => {
    const next = !hapticsActive;
    haptics.setEnabled(next);
    setHapticsActive(next);
    if (next) {
      haptics.impact();
    }
  };

  const completedCount = challenges.filter((c) => c.completed).length;
  const unclaimedCount = challenges.filter((c) => c.completed && !c.claimed).length;

  return (
    <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-between p-3 sm:p-8 select-none overflow-y-auto">
      {/* TOP BAR: Depot Badge, Leaderboard, Workshop & Mobile Controls */}
      <div className="flex items-center justify-between pointer-events-auto gap-2 w-full">
        {/* Left: Brand Pill */}
        <div className="flex items-center gap-2 bg-slate-900/85 border border-slate-700/60 px-3 py-1.5 rounded-2xl shadow-xl text-slate-200">
          <svg className="w-4 h-4 text-amber-400" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          <span className="text-xs sm:text-sm font-semibold tracking-wide text-amber-200 truncate">
            Frostpine Depot
          </span>
          <span className="text-[10px] text-slate-400 hidden md:inline">• Winter Season</span>
        </div>

        {/* Right Buttons: Haptics, Leaderboard, Workshop */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Haptics Mobile Toggle */}
          <button
            onClick={toggleHaptics}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl text-xs font-bold border shadow-lg transition-transform active:scale-95 cursor-pointer ${
              hapticsActive
                ? 'bg-sky-950/80 border-sky-400/50 text-sky-200'
                : 'bg-slate-900/80 border-slate-700 text-slate-400'
            }`}
            title="Toggle Mobile Vibration Feedback"
          >
            <span>{hapticsActive ? '📳' : '📴'}</span>
            <span className="hidden sm:inline">Haptics</span>
          </button>

          {/* Leaderboard Button */}
          <button
            onClick={onOpenLeaderboard}
            className="flex items-center gap-1.5 bg-slate-900/90 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-bold px-3 py-1.5 rounded-2xl shadow-lg transition-transform active:scale-95 cursor-pointer text-xs"
          >
            <span className="text-sm">🏆</span>
            <span className="hidden sm:inline">Ranks</span>
          </button>

          {/* Workshop Button with Coin Counter */}
          <button
            onClick={onOpenGarage}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-2xl shadow-lg transition-transform active:scale-95 cursor-pointer text-xs"
          >
            <span className="text-sm">🛠️</span>
            <span className="hidden sm:inline">Garage</span>
            <span className="bg-amber-600/70 text-slate-950 px-2 py-0.5 rounded-lg text-xs tabular-nums font-mono font-black">
              🪙 {coins}
            </span>
          </button>
        </div>
      </div>

      {/* MOBILE SEGMENTED SWITCHER (For phone screens to toggle Play vs Challenges easily) */}
      <div className="sm:hidden flex items-center justify-center my-2 pointer-events-auto">
        <div className="bg-slate-900/90 border border-slate-700/80 p-1 rounded-2xl flex gap-1 shadow-xl">
          <button
            onClick={() => setMobileTab('play')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
              mobileTab === 'play'
                ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🚜 Start Game
          </button>
          <button
            onClick={() => setMobileTab('challenges')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              mobileTab === 'challenges'
                ? 'bg-sky-500 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>📅 Daily Challenges</span>
            {unclaimedCount > 0 ? (
              <span className="bg-amber-400 text-slate-950 text-[10px] px-1.5 py-0.2 rounded-full font-black animate-bounce">
                {unclaimedCount}
              </span>
            ) : (
              <span className="text-[10px] text-slate-300">
                {completedCount}/3
              </span>
            )}
          </button>
        </div>
      </div>

      {/* MAIN VIEWPORT BODY: Two columns on Desktop, Tabbed on Mobile Phone */}
      <div className="my-auto w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-center pointer-events-auto py-2">
        {/* LEFT / PRIMARY SECTION: Hero Title & Game Start (visible if mobileTab==='play' or on sm+) */}
        <div
          className={`lg:col-span-7 flex flex-col text-left ${
            mobileTab === 'play' ? 'block' : 'hidden sm:block'
          }`}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-200 text-xs font-bold uppercase tracking-wider mb-2.5 w-fit">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
            Open-World Snow Adventure • Mobile First
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white drop-shadow-md">
            FROSTPINE
            <span className="block text-3xl sm:text-5xl text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-cyan-300 to-cyan-500 font-extrabold">
              RISE OF THE FROST KING
            </span>
          </h1>

          <p className="mt-2.5 text-slate-300 text-xs sm:text-sm font-normal leading-relaxed max-w-md drop-shadow">
            Explore a frozen open world, fight Snowmen and Abominable Bigfoots, rescue trapped neighbors, complete story missions, and uncover the monster behind the endless winter. The Frost King is waiting.
          </p>

          {/* Snow Hero Status Box */}
          <div className="mt-3.5 flex items-center gap-2.5 text-xs text-slate-300 bg-slate-900/70 border border-slate-800 p-2.5 rounded-2xl max-w-md backdrop-blur-xs">
            <span className="text-2xl">{userTitle.badge}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white truncate">{playerName}</span>
                <span className="text-amber-300 font-semibold text-[11px]">{userTitle.title}</span>
              </div>
              {topRecord && (
                <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                  Champion: <span className="text-sky-300 font-bold">{topRecord.playerName}</span> ({topRecord.score.toLocaleString()} pts)
                </div>
              )}
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-3.5 max-w-md">
            <button
              onClick={() => onStartGame('campaign')}
              className="flex-1 flex items-center justify-center gap-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-sm sm:text-base font-extrabold px-6 py-3.5 rounded-2xl shadow-xl shadow-amber-950/40 transition-all hover:scale-102 active:scale-98 cursor-pointer"
            >
              <svg className="w-5 h-5 text-slate-950" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>Enter Frostpine</span>
            </button>

            <button
              onClick={() => onStartGame('zen')}
              className="flex items-center justify-center gap-2 bg-slate-900/85 hover:bg-slate-800 text-sky-200 border border-sky-400/30 text-xs sm:text-sm font-bold px-5 py-3.5 rounded-2xl shadow-lg transition-all hover:scale-102 active:scale-98 cursor-pointer"
            >
              <svg className="w-4 h-4 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
              <span>Free Roam</span>
            </button>
          </div>
        </div>

        {/* RIGHT SECTION: Daily Challenges Card (visible if mobileTab==='challenges' or on lg+) */}
        <div
          className={`lg:col-span-5 ${
            mobileTab === 'challenges' ? 'block' : 'hidden sm:block'
          }`}
        >
          <div className="bg-slate-950/90 border border-slate-700/80 rounded-3xl p-3.5 sm:p-5 shadow-2xl backdrop-blur-xs flex flex-col gap-3 text-left">
            {/* Header with Title and Reset Timer */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xl">📅</span>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    Daily Objectives
                  </h3>
                  <span className="text-[10px] text-slate-400 block">
                    {getTodayKey()} • Procedural Tasks
                  </span>
                </div>
              </div>

              {/* Reset Timer */}
              <div className="flex flex-col items-end">
                <span className="text-[9px] uppercase font-bold text-slate-400">Resets In</span>
                <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                  ⏳ {resetTimer}
                </span>
              </div>
            </div>

            {/* Daily Challenges List */}
            <div className="flex flex-col gap-2.5">
              {challenges.map((ch) => {
                const pct = Math.min(100, Math.round((ch.current / ch.target) * 100));

                return (
                  <div
                    key={ch.id}
                    className={`p-3 rounded-2xl border transition-all ${
                      ch.claimed
                        ? 'bg-slate-900/40 border-slate-800 opacity-70'
                        : ch.completed
                        ? 'bg-amber-950/30 border-amber-500/50 shadow-lg shadow-amber-500/10'
                        : 'bg-slate-900/75 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{ch.icon}</span>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>{ch.title}</span>
                            {ch.claimed && (
                              <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950/60 px-1.5 py-0.2 rounded-md border border-emerald-500/30">
                                Claimed ✓
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 leading-snug">
                            {ch.description}
                          </p>
                        </div>
                      </div>

                      {/* Reward Badge */}
                      <div className="shrink-0 text-right">
                        <span className="inline-flex items-center gap-1 bg-amber-500/15 border border-amber-400/30 text-amber-300 font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg">
                          +{ch.rewardCoins} 🪙
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar & Claim Button */}
                    <div className="flex items-center gap-2.5 pt-1">
                      <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-700/50">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            ch.completed
                              ? 'bg-gradient-to-r from-emerald-400 to-amber-400'
                              : 'bg-gradient-to-r from-sky-400 to-cyan-300'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <span className="text-[10px] font-mono font-bold text-slate-300 tabular-nums shrink-0">
                        {ch.type === 'boost_time'
                          ? `${Math.round(ch.current)}s/${ch.target}s`
                          : ch.type === 'blizzard_plow'
                          ? `${Math.round(ch.current)}m/${ch.target}m`
                          : ch.type === 'clearance'
                          ? `${Math.round(ch.current)}%/${ch.target}%`
                          : `${Math.round(ch.current)}/${ch.target}`}
                      </span>

                      {/* Claim Button (if completed & not claimed yet) */}
                      {ch.completed && !ch.claimed && (
                        <button
                          onClick={() => handleClaimReward(ch.id)}
                          className="shrink-0 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-[11px] px-3 py-1 rounded-xl shadow-md transition-transform active:scale-95 animate-pulse cursor-pointer"
                        >
                          🎁 Claim!
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Daily Challenge Info Note */}
            <div className="text-[10px] text-slate-400 flex items-center justify-between border-t border-slate-800 pt-2">
              <span className="flex items-center gap-1">
                <span>⚡</span>
                <span>Objectives update live during plowing</span>
              </span>
              <span className="text-amber-300 font-mono font-semibold">
                {completedCount}/3 Completed
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM BAR: Mobile & Keyboard Guidance */}
      <div className="pointer-events-auto flex items-center justify-between border-t border-slate-700/40 pt-3 text-[11px] sm:text-xs font-medium text-slate-400 w-full">
        {/* Mobile touch hint */}
        <div className="flex items-center gap-2 text-slate-300">
          <span className="text-amber-300 font-bold">📱 Mobile:</span>
          <span>Use Virtual Analog Stick on left + Hold Turbo on right</span>
        </div>

        {/* Desktop hint */}
        <div className="hidden sm:flex items-center gap-4 text-slate-400">
          <span><kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono text-[10px]">WASD</kbd> Drive</span>
          <span><kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono text-[10px]">Space</kbd> Turbo</span>
          <span><kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono text-[10px]">F</kbd> Horn</span>
        </div>
      </div>
    </div>
  );
};
