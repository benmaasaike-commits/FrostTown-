import React, { useState } from 'react';
import { WeatherForecastItem, WeatherState } from '../game/types';

interface WeatherForecastOverlayProps {
  weather: WeatherState;
}

export const WeatherForecastOverlay: React.FC<WeatherForecastOverlayProps> = ({ weather }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const isBlizzardIncoming =
    weather.nextWeather === 'blizzard' && weather.durationLeft <= 16;
  const isClearingIncoming =
    weather.nextWeather === 'clear' && weather.durationLeft <= 16;

  const currentProgress = Math.max(
    0,
    Math.min(100, (1 - weather.durationLeft / (weather.totalDuration || 45)) * 100)
  );

  return (
    <div className="pointer-events-auto flex flex-col items-center select-none">
      {/* 1. SEVERE WEATHER ALERT BANNER (If blizzard or clear incoming within 15s) */}
      {isBlizzardIncoming && (
        <div className="mb-1 px-3.5 py-1.5 bg-red-600/90 border border-red-400 text-white rounded-2xl shadow-xl flex items-center gap-2 animate-bounce-gentle">
          <span className="text-base animate-pulse">⚠️</span>
          <div className="flex flex-col text-left">
            <span className="text-[11px] font-black uppercase tracking-wider text-red-100">
              Blizzard Warning Issued!
            </span>
            <span className="text-[10px] text-red-200">
              Whiteout in <strong className="font-mono text-white">{Math.ceil(weather.durationLeft)}s</strong>! Roads accumulate 3x faster!
            </span>
          </div>
        </div>
      )}

      {isClearingIncoming && (
        <div className="mb-1 px-3.5 py-1.5 bg-amber-500/90 border border-amber-300 text-slate-950 rounded-2xl shadow-xl flex items-center gap-2">
          <span className="text-base">☀️</span>
          <div className="flex flex-col text-left">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-950">
              Clear Sun Break Ahead!
            </span>
            <span className="text-[10px] text-slate-900 font-semibold">
              Skies clearing in <strong className="font-mono">{Math.ceil(weather.durationLeft)}s</strong>! Perfect 100% sweep window!
            </span>
          </div>
        </div>
      )}

      {/* 2. COMPACT RADAR PILL (Mobile-optimized touch target) */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`px-3 py-1.5 rounded-2xl border shadow-xl flex items-center gap-2.5 transition-all active:scale-95 cursor-pointer ${
          weather.current === 'blizzard'
            ? 'bg-red-950/90 border-red-500/80 text-red-200 shadow-red-950/50'
            : weather.current === 'steady'
            ? 'bg-slate-900/90 border-sky-400/60 text-sky-200'
            : weather.current === 'clear'
            ? 'bg-amber-950/80 border-amber-400/60 text-amber-200'
            : 'bg-slate-900/90 border-slate-700/80 text-slate-200'
        }`}
      >
        <span className="text-lg leading-none">{weather.icon}</span>

        <div className="flex flex-col text-left">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-black uppercase tracking-wide">
              {weather.name}
            </span>
            <span className="text-[10px] font-mono font-bold text-amber-300 tabular-nums">
              {Math.ceil(weather.durationLeft)}s
            </span>
          </div>

          {/* Mini Timeline Progress */}
          <div className="w-24 sm:w-28 bg-slate-800 h-1.5 rounded-full overflow-hidden mt-0.5 border border-slate-700/50">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                weather.current === 'blizzard'
                  ? 'bg-red-500'
                  : weather.current === 'steady'
                  ? 'bg-sky-400'
                  : weather.current === 'clear'
                  ? 'bg-amber-400'
                  : 'bg-sky-300'
              }`}
              style={{ width: `${currentProgress}%` }}
            />
          </div>
        </div>

        {/* Next Weather Pill */}
        <div className="flex items-center gap-1 pl-1 border-l border-slate-700/60 text-[10px] text-slate-300">
          <span className="text-slate-400">Next:</span>
          <span className="font-bold text-amber-300">
            {weather.nextWeather === 'blizzard' ? '🌪️ Storm' : weather.nextWeather === 'steady' ? '🌨️ Snow' : weather.nextWeather === 'clear' ? '☀️ Calm' : '❄️ Flurry'}
          </span>
          <span className="text-[10px] text-slate-400">{isExpanded ? '▴' : '▾'}</span>
        </div>
      </button>

      {/* 3. EXPANDED FORECAST RADAR DRAWER (Mobile card overlay) */}
      {isExpanded && (
        <div className="mt-2 w-72 sm:w-80 bg-slate-950/95 border border-slate-700/80 rounded-3xl p-3.5 shadow-2xl animate-fade-in flex flex-col gap-2.5 text-left">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-sm">📡</span>
              <span className="text-xs font-black uppercase tracking-wider text-slate-200">
                Frostpine Weather Radar
              </span>
            </div>
            <button
              onClick={() => setIsExpanded(false)}
              className="text-xs text-slate-400 hover:text-white px-1.5 py-0.5 rounded-lg bg-slate-800"
            >
              ✕
            </button>
          </div>

          {/* Current Metrics */}
          <div className="grid grid-cols-2 gap-2 bg-slate-900/80 p-2.5 rounded-2xl border border-slate-800 text-[11px]">
            <div>
              <span className="text-slate-400 block text-[10px]">Accumulation Rate</span>
              <span className="font-bold font-mono text-sky-300">
                {weather.current === 'blizzard'
                  ? '⚡ +3.8 m²/s (Heavy)'
                  : weather.current === 'steady'
                  ? '🌧️ +1.8 m²/s (Moderate)'
                  : weather.current === 'clear'
                  ? '☀️ 0.0 m²/s (Stable)'
                  : '❄️ +0.6 m²/s (Light)'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Gale Wind Speed</span>
              <span className="font-bold font-mono text-amber-300">
                {weather.current === 'blizzard' ? '58 km/h Gale' : weather.current === 'steady' ? '28 km/h Breeze' : '8 km/h Light'}
              </span>
            </div>
          </div>

          {/* Upcoming 3-Phase Timeline */}
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
              Incoming Weather Forecast (Next 3 Shifts)
            </span>

            <div className="space-y-1.5">
              {weather.forecast.map((item, idx) => {
                const isAlert = item.alertLevel === 'severe';
                const isAdvisory = item.alertLevel === 'advisory';

                return (
                  <div
                    key={idx}
                    className={`p-2 rounded-xl border flex items-center justify-between text-[11px] ${
                      isAlert
                        ? 'bg-red-950/40 border-red-500/40 text-red-200'
                        : isAdvisory
                        ? 'bg-sky-950/30 border-sky-500/30 text-sky-200'
                        : 'bg-slate-900/60 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{item.icon}</span>
                      <div className="flex flex-col">
                        <span className="font-bold">{item.name}</span>
                        <span className="text-[10px] text-slate-400 line-clamp-1">
                          {item.impactDescription}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0 pl-2">
                      <span className="text-[10px] text-slate-400">in</span>
                      <span className="font-mono font-bold text-amber-300 tabular-nums">
                        {item.startsInSeconds}s
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Strategic Tip */}
          <div className="text-[10px] text-slate-400 border-t border-slate-800 pt-2 flex items-center gap-1.5">
            <span className="text-amber-400">💡</span>
            <span>Use salt spreader upgrades to slow re-accumulation on main roads.</span>
          </div>
        </div>
      )}
    </div>
  );
};
