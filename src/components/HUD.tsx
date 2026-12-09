import React, { useState } from 'react';
import { soundManager } from '../audio/synthAudio';
import { AdventureState } from '../game/adventureSystem';
import { haptics } from '../game/haptics';
import { DistrictInfo, FloatingText, TimeOfDay, WeatherState } from '../game/types';
import { WeatherForecastOverlay } from './WeatherForecastOverlay';

interface HUDProps {
  district: DistrictInfo;
  adventure: AdventureState | null;
  clearancePct: number;
  coins: number;
  combo: number;
  speedKmH: number;
  boostPct: number;
  timeOfDay: TimeOfDay;
  cameraView: 'iso' | 'chase' | 'top';
  weather: WeatherState;
  currentScore: number;
  isMuted: boolean;
  isMusicEnabled: boolean;
  floatingTexts: FloatingText[];
  onOpenGarage: () => void;
  onOpenPause: () => void;
  onOpenLeaderboard: () => void;
  onToggleTimeOfDay: () => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  district,
  adventure,
  clearancePct,
  coins,
  combo,
  speedKmH,
  boostPct,
  timeOfDay,
  cameraView,
  weather,
  currentScore,
  isMuted,
  isMusicEnabled,
  floatingTexts,
  onOpenGarage,
  onOpenPause,
  onOpenLeaderboard,
  onToggleTimeOfDay,
  onToggleCamera,
  onToggleMute,
  onToggleMusic,
}) => {
  const [missionExpanded, setMissionExpanded] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const hp = adventure ? Math.ceil(adventure.playerHealth) : 100;
  const maxHp = adventure ? adventure.playerMaxHealth : 100;
  const hpPct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-2.5 sm:p-4 safe-top safe-bottom safe-left safe-right select-none overflow-hidden">
      {/* TOP PERIMETER: Unified Non-Overlapping 3-Zone Strip */}
      <div className="flex items-start justify-between gap-2 w-full">
        {/* TOP-LEFT: Health + District + Collapsible Chapter Objective */}
        <div className="pointer-events-auto flex flex-col gap-1.5 max-w-[175px] sm:max-w-[270px]">
          <button
            type="button"
            onClick={() => setMissionExpanded((v) => !v)}
            className="text-left bg-slate-950/90 border border-slate-700/70 px-2.5 py-2 rounded-2xl shadow-xl cursor-pointer active:scale-98 transition-transform"
          >
            {/* Health Bar */}
            <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-rose-200 mb-1">
              <span>❤️ HP</span>
              <span className="font-mono tabular-nums text-white">{hp}/{maxHp}</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mb-1.5">
              <div
                className={`h-full rounded-full transition-[width] duration-200 ${
                  hpPct > 50 ? 'bg-emerald-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>

            {/* District & Snow Clearance */}
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] sm:text-xs font-extrabold text-sky-300 truncate">
                {district.name}
              </span>
              <span className="text-[10px] font-mono font-bold text-amber-300 tabular-nums shrink-0">
                {clearancePct.toFixed(0)}%
              </span>
            </div>

            {/* Mission Title & Objective */}
            {adventure && (
              <div className="mt-1 pt-1 border-t border-slate-800/90">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-black text-white truncate">
                    {adventure.mode === 'zen' ? 'Free Roam' : adventure.missionTitle}
                  </span>
                  <span className="text-[9px] text-slate-400 shrink-0">
                    {missionExpanded ? '▴' : '▾'}
                  </span>
                </div>
                {missionExpanded && (
                  <>
                    <p className="text-[10px] text-slate-300 leading-tight mt-0.5 line-clamp-2">
                      {adventure.mode === 'zen'
                        ? 'Explore all 5 districts, battle monsters, or challenge Frost King & Krampus.'
                        : adventure.objective}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[10px] font-mono text-slate-300">
                      <span>☃️ {adventure.defeatedSnowmen}</span>
                      <span>👣 {adventure.defeatedBigfoots}</span>
                      <span>❤️ {adventure.rescuedNeighbors}/{adventure.totalNeighbors}</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </button>
        </div>

        {/* TOP-CENTER: Weather Pill + Frost King Boss Bar stacked cleanly below */}
        <div className="flex flex-col items-center gap-1.5 shrink min-w-0">
          <WeatherForecastOverlay weather={weather} />

          {adventure?.bossVisible && (
            <div
              className={`pointer-events-auto w-52 sm:w-80 bg-slate-950/92 px-3 py-1.5 rounded-2xl shadow-2xl border ${
                adventure.bossKind === 'whiteoutWarden'
                  ? 'border-violet-400/60'
                  : adventure.bossKind === 'krampus'
                  ? 'border-rose-400/60'
                  : adventure.bossKind === 'scrooge'
                  ? 'border-amber-400/60'
                  : 'border-cyan-400/50'
              }`}
            >
              <div
                className={`flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider mb-1 ${
                  adventure.bossKind === 'whiteoutWarden'
                    ? 'text-violet-200'
                    : adventure.bossKind === 'krampus'
                    ? 'text-rose-200'
                    : adventure.bossKind === 'scrooge'
                    ? 'text-amber-200'
                    : 'text-cyan-200'
                }`}
              >
                <span className="truncate">
                  {adventure.bossKind === 'whiteoutWarden' ? '🌪️' : adventure.bossKind === 'krampus' ? '🔔' : adventure.bossKind === 'scrooge' ? '🪙' : '👑'}{' '}
                  {adventure.bossName || (adventure.bossKind === 'whiteoutWarden' ? 'THE WHITEOUT WARDEN' : adventure.bossKind === 'krampus' ? 'KRAMPUS • THE FUN-STEALER' : 'FROST KING')}{' '}
                  • P{adventure.bossPhase}
                </span>
                <span className="font-mono tabular-nums text-white shrink-0">
                  {Math.max(0, Math.ceil(adventure.bossHealth))}/{adventure.bossMaxHealth}
                </span>
              </div>
              {adventure.bossKind === 'scrooge' && (
                <div className="mb-1 flex items-center justify-between rounded-lg border border-amber-400/35 bg-amber-400/10 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-amber-200">
                  <span>{adventure.bossShieldActive ? '🛡️ CONTRACT SHIELD ACTIVE' : '⚔️ CONTRACT BROKEN'}</span>
                  <span className="font-mono tabular-nums">{adventure.scroogeSoldiersAlive} soldiers</span>
                </div>
              )}

              <div className="h-2 overflow-hidden rounded-full bg-slate-800 border border-slate-700/60">
                <div
                  className={`h-full rounded-full transition-[width] duration-200 bg-gradient-to-r ${
                    adventure.bossKind === 'krampus'
                      ? 'from-rose-500 via-amber-400 to-red-500'
                      : adventure.bossKind === 'scrooge'
                      ? 'from-amber-300 via-yellow-400 to-orange-500'
                      : 'from-cyan-400 via-sky-300 to-rose-400'
                  }`}
                  style={{
                    width: `${adventure.bossMaxHealth ? (adventure.bossHealth / adventure.bossMaxHealth) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Coins, Combo, Garage, Quick Settings Drawer, Pause */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            {combo > 1 && (
              <div className="pointer-events-auto bg-amber-500/25 border border-amber-400/80 px-2 py-1.5 rounded-2xl text-[11px] font-black font-mono text-amber-300 tabular-nums">
                x{combo}
              </div>
            )}

            <div className="pointer-events-auto bg-slate-950/90 border border-slate-700/70 px-2.5 py-2 rounded-2xl flex items-center gap-1 shadow-xl">
              <span className="text-xs">🪙</span>
              <span className="text-xs font-black font-mono tabular-nums text-amber-300">
                {coins.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenGarage}
              className="pointer-events-auto min-w-[44px] min-h-[44px] bg-slate-950/90 hover:bg-slate-800 border border-amber-500/50 text-amber-300 rounded-2xl shadow-xl flex items-center justify-center active:scale-95 cursor-pointer"
              title="Workshop & Upgrades"
              aria-label="Workshop and Upgrades"
            >
              <span className="text-base">🛠️</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="pointer-events-auto min-w-[44px] min-h-[44px] bg-slate-950/90 hover:bg-slate-800 border border-slate-700/70 text-sky-300 rounded-2xl shadow-xl flex items-center justify-center active:scale-95 cursor-pointer text-sm font-bold"
              title="Tools & Telemetry"
              aria-label="Tools and Audio Drawer"
            >
              ⚙️
            </button>

            <button
              type="button"
              onClick={onOpenPause}
              className="pointer-events-auto min-w-[44px] min-h-[44px] bg-slate-950/90 hover:bg-slate-800 border border-slate-700/70 text-slate-200 rounded-2xl shadow-xl flex items-center justify-center active:scale-95 cursor-pointer"
              title="Pause Game"
              aria-label="Pause Game"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            </button>
          </div>

          {/* Collapsible Utility Drawer */}
          {drawerOpen && (
            <div className="pointer-events-auto bg-slate-950/95 border border-slate-700/80 p-2 rounded-2xl shadow-2xl flex flex-wrap items-center justify-end gap-1.5 max-w-[260px]">
              <div className="px-2 py-1 bg-slate-900 border border-slate-800 rounded-xl text-[11px] font-mono text-white tabular-nums">
                {speedKmH} km/h • {boostPct}%⚡
              </div>
              <div className="px-2 py-1 bg-slate-900 border border-slate-800 rounded-xl text-[11px] font-mono text-amber-300 tabular-nums">
                {currentScore.toLocaleString()} pts
              </div>
              <button
                type="button"
                onClick={onToggleCamera}
                className="min-w-[38px] min-h-[38px] px-2 rounded-xl bg-slate-900 border border-slate-700 text-sky-300 text-xs font-bold cursor-pointer"
                title="Switch Camera"
              >
                📷 {cameraView.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={onToggleTimeOfDay}
                className="min-w-[38px] min-h-[38px] px-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs cursor-pointer"
                title="Cycle Time of Day"
              >
                {timeOfDay === 'morning' ? '☀️' : timeOfDay === 'sunset' ? '🌅' : timeOfDay === 'dawn' ? '🌤️' : '🌙'}
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                className={`min-w-[38px] min-h-[38px] px-2 rounded-xl bg-slate-900 border border-slate-700 text-xs cursor-pointer ${
                  isMuted ? 'text-rose-400' : 'text-slate-200'
                }`}
                title="Toggle Sound"
              >
                {isMuted ? '🔇' : '🔊'}
              </button>
              <button
                type="button"
                onClick={onToggleMusic}
                className={`min-w-[38px] min-h-[38px] px-2 rounded-xl bg-slate-900 border border-slate-700 text-xs cursor-pointer ${
                  isMusicEnabled ? 'text-amber-300' : 'text-slate-500'
                }`}
                title="Toggle Music"
              >
                🎵
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !haptics.isEnabled();
                  haptics.setEnabled(next);
                  if (next) haptics.impact();
                }}
                className="min-w-[38px] min-h-[38px] px-2 rounded-xl bg-slate-900 border border-slate-700 text-xs cursor-pointer"
                title="Toggle Haptics"
              >
                {haptics.isEnabled() ? '📳' : '📴'}
              </button>
              <button
                type="button"
                onClick={() => soundManager.playHorn()}
                className="min-w-[38px] min-h-[38px] px-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-300 text-xs cursor-pointer"
                title="Air Horn"
              >
                📯
              </button>
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="min-w-[38px] min-h-[38px] px-2 rounded-xl bg-slate-900 border border-amber-500/40 text-amber-300 text-xs cursor-pointer"
                title="Hall of Heroes"
              >
                🏆
              </button>
            </div>
          )}
        </div>
      </div>

      {/* CENTER FLOATING TEXT POPUPS */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        {floatingTexts.map((ft) => (
          <div
            key={ft.id}
            className="absolute font-black tracking-wide text-sm sm:text-xl drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] animate-bounce-out pointer-events-none"
            style={{
              color: ft.color,
              transform: `scale(${ft.scale})`,
            }}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* BOTTOM CENTER: Rescue Villager Dialogue Toast (Non-overlapping with controls) */}
      {adventure?.dialogueToast && (
        <div className="mx-auto mb-2 max-w-md bg-slate-950/92 border border-emerald-400/50 px-4 py-2 rounded-2xl shadow-2xl text-center">
          <p className="text-xs font-semibold text-emerald-100 leading-snug">
            💬 {adventure.dialogueToast}
          </p>
        </div>
      )}
    </div>
  );
};
