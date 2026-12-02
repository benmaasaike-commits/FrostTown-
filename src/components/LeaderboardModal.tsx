import React, { useState } from 'react';
import { getLeaderboard, getSnowHeroTitle, getStoredPlayerName, setStoredPlayerName } from '../game/leaderboard';
import { LeaderboardEntry } from '../game/types';

interface LeaderboardModalProps {
  currentScore?: number;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ currentScore = 0, onClose }) => {
  const [activeTab, setActiveTab] = useState<'global' | 'friends'>('global');
  const [playerName, setPlayerName] = useState(getStoredPlayerName());
  const [isEditingName, setIsEditingName] = useState(false);
  const [records, setRecords] = useState<LeaderboardEntry[]>(() => getLeaderboard(activeTab));

  const handleTabChange = (tab: 'global' | 'friends') => {
    setActiveTab(tab);
    setRecords(getLeaderboard(tab));
  };

  const handleNameSave = () => {
    setStoredPlayerName(playerName);
    setIsEditingName(false);
  };

  const playerTitle = getSnowHeroTitle(currentScore);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 select-none animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-2xl shadow-lg">
              🏆
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                Frostpine Leaderboard
                <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-lg font-bold">
                  Snow Hero Rankings
                </span>
              </h2>
              <p className="text-xs text-slate-400">Track clearance efficiency, speed, and combo streaks</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Player Profile & Current Snow Hero Rank Banner */}
        <div className="bg-gradient-to-r from-slate-950/90 via-slate-900 to-amber-950/40 border border-slate-800 rounded-2xl p-3.5 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="text-3xl">{playerTitle.badge}</div>
            <div>
              <div className="flex items-center gap-2">
                {isEditingName ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={playerName}
                      maxLength={18}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="bg-slate-800 border border-amber-400 text-white text-xs px-2 py-1 rounded-lg outline-none font-bold"
                    />
                    <button
                      onClick={handleNameSave}
                      className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs px-2 py-1 rounded-lg font-bold"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="text-sm font-bold text-white">{playerName}</span>
                    <button
                      onClick={() => setIsEditingName(true)}
                      className="text-[10px] text-slate-400 hover:text-amber-300 underline"
                    >
                      Edit Call-sign
                    </button>
                  </>
                )}
              </div>
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5 mt-0.5">
                <span>Title: {playerTitle.title}</span>
                <span className="text-[10px] text-slate-500">• Level {playerTitle.rankLevel}/6</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-slate-900/80 px-3.5 py-1.5 rounded-xl border border-slate-800">
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase font-bold text-slate-400">Current Session</span>
              <span className="text-base font-black font-mono text-sky-400 tabular-nums">
                {currentScore.toLocaleString()} <span className="text-xs font-normal text-slate-400">pts</span>
              </span>
            </div>
          </div>
        </div>

        {/* Tab Switcher: Global vs Friends */}
        <div className="flex items-center gap-2 bg-slate-950/70 p-1 rounded-2xl border border-slate-800 mb-4">
          <button
            onClick={() => handleTabChange('global')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeTab === 'global'
                ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>🌍 Global Village Operators</span>
          </button>
          <button
            onClick={() => handleTabChange('friends')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeTab === 'friends'
                ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>👥 Neighborhood Rivals & Friends</span>
          </button>
        </div>

        {/* Leaderboard Table */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 mb-4">
          {records.map((entry, index) => {
            const rank = index + 1;
            const isTop3 = rank <= 3;
            const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}.`;

            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between p-3 sm:p-3.5 rounded-2xl border transition-colors ${
                  entry.isPlayer
                    ? 'bg-sky-500/15 border-sky-400/80 shadow-md'
                    : isTop3
                    ? 'bg-slate-800/80 border-amber-500/30'
                    : 'bg-slate-800/40 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-7 text-center font-black font-mono text-sm ${
                      rank === 1 ? 'text-amber-300 text-lg' : isTop3 ? 'text-slate-200 text-base' : 'text-slate-400'
                    }`}
                  >
                    {medal}
                  </span>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        {entry.playerName}
                        {entry.isPlayer && (
                          <span className="ml-2 text-[10px] bg-sky-500 text-slate-950 px-1.5 py-0.2 rounded font-black">
                            YOU
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-amber-300">{entry.badge}</span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                      <span className="text-amber-200 font-medium">{entry.title}</span>
                      <span>•</span>
                      <span>{entry.district}</span>
                      <span>•</span>
                      <span className="font-mono text-sky-300">{entry.clearancePct}% Cleared</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end">
                  <span className="text-sm font-black font-mono text-amber-300 tabular-nums">
                    {entry.score.toLocaleString()} <span className="text-[10px] font-normal text-slate-400">pts</span>
                  </span>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5 font-mono">
                    <span className="text-sky-300">Combo x{entry.maxCombo}</span>
                    <span>•</span>
                    <span>{Math.floor(entry.timeSeconds / 60)}m {entry.timeSeconds % 60}s</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-4">
          <span className="text-xs text-slate-400">
            Clear more snow faster during blizzards to earn the <strong className="text-amber-300">Grand Master</strong> title!
          </span>
          <button
            onClick={onClose}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-6 py-2.5 rounded-2xl text-xs transition-transform active:scale-95 cursor-pointer shadow-lg"
          >
            Close Leaderboard
          </button>
        </div>
      </div>
    </div>
  );
};
