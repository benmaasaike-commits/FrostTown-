import React, { useState } from 'react';
import { WeatherState } from '../game/types';

interface WeatherForecastOverlayProps {
  weather: WeatherState;
}

export const WeatherForecastOverlay: React.FC<WeatherForecastOverlayProps> = ({ weather }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const isBlizzardIncoming = weather.nextWeather === 'blizzard' && weather.durationLeft <= 15;
  const isClearingIncoming = weather.nextWeather === 'clear' && weather.durationLeft <= 15;
  const currentProgress = Math.max(
    0,
    Math.min(100, (1 - weather.durationLeft / (weather.totalDuration || 45)) * 100)
  );

  return (
    <div className="pointer-events-auto flex flex-col items-center select-none relative">
      {/* Compact Radar Pill (fits cleanly in top-center on mobile landscape) */}
      <button
        type="button"
        onClick={() => setIsExpanded((v) => !v)}
        className={`min-h-[42px] px-2.5 sm:px-3 py-1 rounded-2xl border shadow-xl flex items-center gap-2 transition-transform active:scale-95 cursor-pointer ${
          isBlizzardIncoming
            ? 'bg-red-900/95 border-red-400 text-white'
            : weather.current === 'blizzard'
            ? 'bg-red-950/92 border-red-500/80 text-red-100'
            : weather.current === 'steady'
            ? 'bg-slate-900/92 border-sky-400/60 text-sky-100'
            : weather.current === 'clear'
            ? 'bg-amber-950/90 border-amber-400/60 text-amber-100'
            : 'bg-slate-900/92 border-slate-700/80 text-slate-100'
        }`}
      >
        <span className="text-base leading-none">{isBlizzardIncoming ? '⚠️' : weather.icon}</span>
        <div className="flex flex-col text-left">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] sm:text-xs font-black uppercase tracking-wide whitespace-nowrap">
              {isBlizzardIncoming
                ? 'Blizzard Soon'
                : isClearingIncoming
                ? 'Clearing Soon'
                : weather.name}
            </span>
            <span className="text-[10px] font-mono font-bold text-amber-300 tabular-nums">
              {Math.ceil(weather.durationLeft)}s
            </span>
          </div>
          <div className="w-20 sm:w-28 bg-slate-800 h-1 rounded-full overflow-hidden mt-0.5">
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
        <span className="text-[10px] text-slate-300 hidden sm:inline">
          {isExpanded ? '▴' : '▾'}
        </span>
      </button>

      {/* Expanded Forecast Drawer */}
      {isExpanded && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-68 sm:w-80 bg-slate-950/96 border border-slate-700/80 rounded-3xl p-3.5 shadow-2xl flex flex-col gap-2 text-left z-50">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-black uppercase tracking-wider text-slate-200">
              📡 Frostpine Weather Radar
            </span>
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="text-xs text-slate-300 hover:text-white px-2 py-0.5 rounded-lg bg-slate-800 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="space-y-1.5">
            {weather.forecast.map((item, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-xl border flex items-center justify-between text-[11px] ${
                  item.alertLevel === 'severe'
                    ? 'bg-red-950/50 border-red-500/40 text-red-200'
                    : item.alertLevel === 'advisory'
                    ? 'bg-sky-950/40 border-sky-500/30 text-sky-200'
                    : 'bg-slate-900/75 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-base">{item.icon}</span>
                  <div className="min-w-0">
                    <div className="font-bold truncate">{item.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{item.impactDescription}</div>
                  </div>
                </div>
                <span className="font-mono font-bold text-amber-300 tabular-nums shrink-0 pl-2">
                  {item.startsInSeconds}s
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
