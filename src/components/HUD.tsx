import React, { useState } from 'react';
import { soundManager } from '../audio/synthAudio';
import { haptics } from '../game/haptics';
import { FloatingText, Mission, TimeOfDay, WeatherState } from '../game/types';
import { WeatherForecastOverlay } from './WeatherForecastOverlay';

interface HUDProps {
  mission: Mission | null;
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
  mission,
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
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-5 safe-top safe-bottom select-none overflow-hidden">
      {/* TOP PERIMETER: Mobile-Optimized Status Cluster */}
      <div className="flex flex-col items-center gap-2 w-full">
        <div className="flex items-center justify-between w-full gap-2">
          {/* Top-Left: District & Clearance Progress */}
          <div className="pointer-events-auto bg-slate-950/85 border border-slate-700/60 p-2 sm:p-3 rounded-2xl shadow-xl max-w-[145px] sm:max-w-xs">
            <div className="flex items-center justify-between gap-1 mb-1">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-sky-400 truncate">
                {mission ? mission.district : 'Free Roam'}
              </span>
              <span className="text-[10px] sm:text-xs font-mono font-bold text-amber-300 tabular-nums">
                {clearancePct.toFixed(0)}%
              </span>
            </div>

            {/* Clearance Progress Bar */}
            <div className="w-full bg-slate-800 rounded-full h-1.5 sm:h-2 overflow-hidden border border-slate-700/50">
              <div
                className="bg-gradient-to-r from-sky-400 to-amber-400 h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, (clearancePct / (mission?.targetClearPercentage || 100)) * 100)}%` }}
              />
            </div>
          </div>

          {/* Top-Center: Dynamic Weather Forecast Overlay */}
          <WeatherForecastOverlay weather={weather} />

          {/* Top-Right: Coins, Combo, Leaderboard, Pause */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Coins Cluster */}
            <div className="pointer-events-auto bg-slate-950/85 border border-slate-700/60 px-2.5 py-1.5 rounded-2xl flex items-center gap-1.5 text-white shadow-xl">
              <span className="text-sm">🪙</span>
              <span className="text-xs sm:text-sm font-black font-mono tabular-nums text-amber-300">
                {coins.toLocaleString()}
              </span>
            </div>

            {/* Combo Meter Pill */}
            {combo > 1 && (
              <div className="pointer-events-auto bg-amber-500/25 border border-amber-400/80 px-2 py-1.5 rounded-2xl flex items-center gap-1 shadow-lg shadow-amber-500/20 animate-scale-gentle">
                <span className="text-[11px] font-black font-mono text-amber-300">
                  x{combo}
                </span>
              </div>
            )}

            {/* Leaderboard Button */}
            <button
              onClick={onOpenLeaderboard}
              className="pointer-events-auto bg-slate-950/85 hover:bg-slate-800 border border-amber-500/50 text-amber-300 p-2 rounded-2xl shadow-xl transition-transform active:scale-95 cursor-pointer"
              title="Leaderboard & Snow Hero Rankings"
            >
              <span className="text-sm sm:text-base">🏆</span>
            </button>

            {/* Pause Button */}
            <button
              onClick={onOpenPause}
              className="pointer-events-auto bg-slate-950/85 hover:bg-slate-800 border border-slate-700/60 text-slate-200 p-2 rounded-2xl shadow-xl transition-transform active:scale-95 cursor-pointer"
              title="Pause Menu"
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* CENTER FLOATING TEXT POPUPS */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        {floatingTexts.map((ft) => (
          <div
            key={ft.id}
            className="absolute font-black tracking-wide text-base sm:text-2xl drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] animate-bounce-out pointer-events-none"
            style={{
              color: ft.color,
              transform: `scale(${ft.scale})`,
            }}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* BOTTOM CONTROL DOCK (Consolidated & Collapsible) */}
      <div className="w-full flex flex-col items-center pointer-events-none mb-1">
        {/* Collapse / Expand Toggle */}
        <button
          onClick={() => setIsDockCollapsed(!isDockCollapsed)}
          className="pointer-events-auto mb-1 px-3 py-0.5 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 rounded-full text-[10px] font-bold text-slate-300 flex items-center gap-1 shadow-lg transition-transform active:scale-95 cursor-pointer"
        >
          <span>{isDockCollapsed ? '▴ System Dock' : '▾ Hide Dock'}</span>
        </button>

        {/* The Dock */}
        {!isDockCollapsed && (
          <div className="pointer-events-auto bg-slate-950/92 border border-slate-800 p-2 rounded-2xl shadow-2xl flex flex-wrap items-center justify-center gap-2 max-w-lg">
            {/* Speed & Boost */}
            <div className="flex items-center gap-2 px-2.5 py-1 bg-slate-900/90 border border-slate-800 rounded-xl">
              <span className="text-xs font-black font-mono text-white tabular-nums">
                {speedKmH} <span className="text-[10px] text-slate-400 font-normal">km/h</span>
              </span>
              <div className="w-12 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-150"
                  style={{ width: `${boostPct}%` }}
                />
              </div>
            </div>

            {/* Score */}
            <div className="flex items-center gap-1 px-2 py-1 bg-slate-900/90 border border-slate-800 rounded-xl text-xs font-mono font-bold text-amber-300">
              <span className="text-[10px] text-slate-400">Score</span>
              <span>{currentScore.toLocaleString()}</span>
            </div>

            {/* Time of Day Switcher */}
            <button
              onClick={onToggleTimeOfDay}
              className="p-1 px-2 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 text-xs transition-colors cursor-pointer"
            >
              {timeOfDay === 'morning' ? '☀️' : timeOfDay === 'sunset' ? '🌅' : '🌙'}
            </button>

            {/* Sound Mute */}
            <button
              onClick={onToggleMute}
              className={`p-1 px-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs transition-colors cursor-pointer ${
                isMuted ? 'text-red-400' : 'text-slate-300'
              }`}
            >
              {isMuted ? '🔇' : '🔊'}
            </button>

            {/* Music Toggle */}
            <button
              onClick={onToggleMusic}
              className={`p-1 px-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs transition-colors cursor-pointer ${
                !isMusicEnabled ? 'text-slate-500' : 'text-amber-300'
              }`}
            >
              🎵
            </button>

            {/* Haptics Toggle */}
            <button
              onClick={() => {
                const next = !haptics.isEnabled();
                haptics.setEnabled(next);
                if (next) haptics.impact();
              }}
              className={`p-1 px-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs transition-colors cursor-pointer ${
                haptics.isEnabled() ? 'text-sky-300' : 'text-slate-500'
              }`}
              title="Toggle Mobile Vibration Feedback"
            >
              {haptics.isEnabled() ? '📳' : '📴'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
