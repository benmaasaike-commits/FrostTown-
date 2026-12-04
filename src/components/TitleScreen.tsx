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
import { GLEE_BRAND } from '../game/brandConfig';
import { haptics } from '../game/haptics';
import { getLeaderboard, getSnowHeroTitle, getStoredPlayerName } from '../game/leaderboard';
import { loadSaveData } from '../game/persistence';
import { GameMode } from '../game/types';
import { OfflineIndicator, PWAInstallButton } from './PWAControls';

interface TitleScreenProps {
  onStartGame: (mode: GameMode, resetCampaign?: boolean) => void;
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

  const [savedStory] = useState(() => loadSaveData().story);
  const hasSavedCampaign =
    !savedStory.krampusDefeated &&
    (savedStory.missionIndex > 0 ||
      savedStory.bossDefeated ||
      savedStory.rescuedHouseIds.length > 0 ||
      savedStory.clearedBarrierIds.length > 0);

  const [challenges, setChallenges] = useState<DailyChallenge[]>([]);
  const [resetTimer, setResetTimer] = useState(getTimeUntilReset());
  const [hapticsActive, setHapticsActive] = useState(haptics.isEnabled());
  const [mobileTab, setMobileTab] = useState<'play' | 'challenges'>('play');

  useEffect(() => {
    setChallenges(loadDailyChallenges());
    const interval = setInterval(() => {
      setResetTimer(getTimeUntilReset());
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
    if (next) haptics.impact();
  };

  const completedCount = challenges.filter((c) => c.completed).length;
  const unclaimedCount = challenges.filter((c) => c.completed && !c.claimed).length;

  return (
    <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-between p-3 sm:p-6 safe-top safe-bottom safe-left safe-right select-none overflow-y-auto">
      {/* TOP BAR */}
      <div className="flex items-center justify-between pointer-events-auto gap-2 w-full">
        <div className="flex items-center gap-2 bg-slate-950/90 border border-slate-700/70 px-3 py-1.5 rounded-2xl shadow-xl text-slate-200 min-w-0">
          <svg className="w-4 h-4 text-amber-400 shrink-0" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          <span className="text-xs sm:text-sm font-semibold tracking-wide text-amber-200 truncate">
            {GLEE_BRAND.name} • Frostpine Adventure
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={toggleHaptics}
            className={`min-h-[40px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl text-xs font-bold border shadow-lg active:scale-95 cursor-pointer ${
              hapticsActive
                ? 'bg-sky-950/85 border-sky-400/50 text-sky-200'
                : 'bg-slate-900/85 border-slate-700 text-slate-400'
            }`}
            title="Toggle Mobile Vibration Feedback"
          >
            <span>{hapticsActive ? '📳' : '📴'}</span>
            <span className="hidden sm:inline">Haptics</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="min-h-[40px] flex items-center gap-1.5 bg-slate-900/90 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-bold px-3 py-1.5 rounded-2xl shadow-lg active:scale-95 cursor-pointer text-xs"
          >
            <span className="text-sm">🏆</span>
            <span className="hidden sm:inline">Heroes</span>
          </button>

          <button
            type="button"
            onClick={onOpenGarage}
            className="min-h-[40px] flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-2xl shadow-lg active:scale-95 cursor-pointer text-xs"
          >
            <span className="text-sm">🛠️</span>
            <span className="hidden sm:inline">Workshop</span>
            <span className="bg-amber-600/70 text-slate-950 px-2 py-0.5 rounded-lg text-xs tabular-nums font-mono font-black">
              🪙 {coins}
            </span>
          </button>
        </div>
      </div>

      {/* MOBILE SEGMENTED SWITCHER */}
      <div className="sm:hidden flex items-center justify-center my-2 pointer-events-auto">
        <div className="bg-slate-950/90 border border-slate-700/80 p-1 rounded-2xl flex gap-1 shadow-xl">
          <button
            type="button"
            onClick={() => setMobileTab('play')}
            className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
              mobileTab === 'play' ? 'bg-amber-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-white'
            }`}
          >
            🚜 Expedition
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('challenges')}
            className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              mobileTab === 'challenges' ? 'bg-sky-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>📅 Daily Tasks</span>
            {unclaimedCount > 0 ? (
              <span className="bg-amber-400 text-slate-950 text-[10px] px-1.5 rounded-full font-black">
                {unclaimedCount}
              </span>
            ) : (
              <span className="text-[10px] opacity-75">{completedCount}/3</span>
            )}
          </button>
        </div>
      </div>

      {/* MAIN VIEWPORT BODY */}
      <div className="my-auto w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pointer-events-auto py-1">
        {/* LEFT: Hero Title & Start Actions */}
        <div className={`lg:col-span-7 flex flex-col text-left ${mobileTab === 'play' ? 'block' : 'hidden sm:block'}`}>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-200 text-xs font-bold uppercase tracking-wider mb-2 w-fit">
            <span>❄️</span>
            <span>{GLEE_BRAND.name} Presents • 5 Districts • 2 Bosses</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white drop-shadow-md">
            FROSTPINE
            <span className="block text-2xl sm:text-4xl lg:text-5xl text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-cyan-300 to-cyan-500 font-extrabold">
              RISE OF THE FROST KING
            </span>
          </h1>

          <p className="mt-2 text-slate-200 text-xs sm:text-sm font-normal leading-relaxed max-w-md drop-shadow">
            Clear eternal snowdrifts, battle Snowmen and Abominable Bigfoots, rescue neighbors, shatter the living Ice Cube Frost King, and defeat Krampus to restore winter fun.
          </p>

          {/* Hero Status */}
          <div className="mt-3 flex items-center gap-2.5 text-xs text-slate-300 bg-slate-950/85 border border-slate-800 p-2.5 rounded-2xl max-w-md">
            <span className="text-2xl">{userTitle.badge}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white truncate">{playerName}</span>
                <span className="text-amber-300 font-semibold text-[11px] shrink-0">{userTitle.title}</span>
              </div>
              {topRecord && (
                <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                  Hall Leader: <span className="text-sky-300 font-bold">{topRecord.playerName}</span> (
                  {topRecord.score.toLocaleString()} pts)
                </div>
              )}
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-col gap-2 pt-3 max-w-md">
            {hasSavedCampaign ? (
              <>
                <button
                  type="button"
                  onClick={() => onStartGame('campaign', false)}
                  className="min-h-[48px] flex items-center justify-between gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-sm sm:text-base font-extrabold px-5 py-3 rounded-2xl shadow-xl active:scale-98 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-slate-950" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    <span>Continue Expedition</span>
                  </span>
                  <span className="text-xs font-mono font-black bg-slate-950/15 px-2 py-0.5 rounded-lg">
                    {savedStory.bossDefeated && !savedStory.krampusDefeated
                      ? 'Ch.6 Krampus'
                      : `Ch.${Math.min(7, savedStory.missionIndex + 1)}`}{' '}
                    • {savedStory.rescuedHouseIds.length}/6 Rescued
                  </span>
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onStartGame('campaign', true)}
                    className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 bg-slate-900/90 hover:bg-slate-800 text-amber-200 border border-amber-500/30 text-xs font-bold px-4 py-2.5 rounded-2xl shadow-lg active:scale-98 cursor-pointer"
                  >
                    <span>New Story</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartGame('zen', false)}
                    className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 bg-slate-900/90 hover:bg-slate-800 text-sky-200 border border-sky-400/30 text-xs font-bold px-4 py-2.5 rounded-2xl shadow-lg active:scale-98 cursor-pointer"
                  >
                    <span>Free Roam</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => onStartGame('campaign', true)}
                  className="flex-1 min-h-[48px] flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-sm sm:text-base font-extrabold px-6 py-3 rounded-2xl shadow-xl active:scale-98 cursor-pointer"
                >
                  <svg className="w-5 h-5 text-slate-950" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  <span>Enter Frostpine</span>
                </button>

                <button
                  type="button"
                  onClick={() => onStartGame('zen', false)}
                  className="min-h-[48px] flex items-center justify-center gap-2 bg-slate-900/90 hover:bg-slate-800 text-sky-200 border border-sky-400/30 text-xs sm:text-sm font-bold px-5 py-3 rounded-2xl shadow-lg active:scale-98 cursor-pointer"
                >
                  <span>Free Roam</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Daily Objectives Card */}
        <div className={`lg:col-span-5 ${mobileTab === 'challenges' ? 'block' : 'hidden sm:block'}`}>
          <div className="bg-slate-950/92 border border-slate-700/80 rounded-3xl p-3.5 sm:p-5 shadow-2xl flex flex-col gap-2.5 text-left">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xl">📅</span>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">Daily Objectives</h3>
                  <span className="text-[10px] text-slate-400 block">{getTodayKey()} • Bonus Coins</span>
                </div>
              </div>

              <div className="flex flex-col items-end">
                <span className="text-[9px] uppercase font-bold text-slate-400">Resets In</span>
                <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">⏳ {resetTimer}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {challenges.map((ch) => {
                const pct = Math.min(100, Math.round((ch.current / ch.target) * 100));
                return (
                  <div
                    key={ch.id}
                    className={`p-2.5 rounded-2xl border transition-all ${
                      ch.claimed
                        ? 'bg-slate-900/40 border-slate-800 opacity-70'
                        : ch.completed
                        ? 'bg-amber-950/35 border-amber-500/50'
                        : 'bg-slate-900/75 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{ch.icon}</span>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>{ch.title}</span>
                            {ch.claimed && (
                              <span className="text-[10px] text-emerald-400 font-bold">Claimed ✓</span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 leading-snug">{ch.description}</p>
                        </div>
                      </div>
                      <span className="shrink-0 bg-amber-500/15 border border-amber-400/30 text-amber-300 font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg">
                        +{ch.rewardCoins} 🪙
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            ch.completed ? 'bg-gradient-to-r from-emerald-400 to-amber-400' : 'bg-gradient-to-r from-sky-400 to-cyan-300'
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

                      {ch.completed && !ch.claimed && (
                        <button
                          type="button"
                          onClick={() => handleClaimReward(ch.id)}
                          className="shrink-0 min-h-[34px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] px-3 py-1 rounded-xl shadow-md active:scale-95 cursor-pointer"
                        >
                          🎁 Claim
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-[10px] text-slate-400 flex items-center justify-between border-t border-slate-800 pt-2">
              <span>⚡ Updates live as you explore &amp; plow</span>
              <span className="text-amber-300 font-mono font-semibold">{completedCount}/3 Done</span>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className="pointer-events-auto flex items-center justify-between border-t border-slate-700/40 pt-2 text-[11px] font-medium text-slate-300 w-full gap-2">
        <div className="flex items-center gap-2 truncate">
          <span className="text-amber-300 font-bold shrink-0">📱 Touch:</span>
          <span className="truncate">Left Joystick to drive • Right cluster for Smash, Throw, Dodge, Burst &amp; Boost</span>
        </div>

        <div className="hidden md:flex items-center gap-3 text-slate-400 shrink-0">
          <span><kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono text-[10px]">WASD</kbd> Drive</span>
          <span><kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono text-[10px]">Z/X/B/Q</kbd> Combat</span>
          <span><kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono text-[10px]">V</kbd> Interact</span>
        </div>
      </div>

      <OfflineIndicator />
    </div>
  );
};
