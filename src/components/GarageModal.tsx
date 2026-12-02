import React, { useMemo, useState } from 'react';
import { soundManager } from '../audio/synthAudio';
import { VehicleUpgrades, VisualCustomization } from '../game/types';
import { CareerManager, AchievementBadge, AchievementCategory, BadgeTier } from '../game/achievements';
import { haptics } from '../game/haptics';

interface GarageModalProps {
  upgrades: VehicleUpgrades;
  coins: number;
  customization: VisualCustomization;
  onUpgrade: (key: keyof VehicleUpgrades, cost: number) => void;
  onUpdateCustomization: (custom: Partial<VisualCustomization>) => void;
  onClose: () => void;
}

export const GarageModal: React.FC<GarageModalProps> = ({
  upgrades,
  coins,
  customization,
  onUpgrade,
  onUpdateCustomization,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'mechanical' | 'cosmetic' | 'achievements'>('mechanical');
  const [badgeFilter, setBadgeFilter] = useState<'all' | AchievementCategory>('all');
  const [selectedBadge, setSelectedBadge] = useState<AchievementBadge | null>(null);

  const careerStats = useMemo(() => CareerManager.getStats(), [activeTab]);
  const careerRanking = useMemo(() => CareerManager.getCareerRanking(), [activeTab]);
  const badges = useMemo(() => {
    const all = CareerManager.getBadges();
    if (badgeFilter === 'all') return all;
    return all.filter((b) => b.category === badgeFilter);
  }, [activeTab, badgeFilter]);

  const handleSelectBadge = (badge: AchievementBadge) => {
    setSelectedBadge(badge);
    if (badge.unlocked) {
      soundManager.playNearMissChime();
      haptics.combo(2);
    } else {
      soundManager.playBumpSound();
      haptics.boost();
    }
  };

  const upgradeCards = [
    {
      key: 'plowWidth' as keyof VehicleUpgrades,
      name: 'Wider Plow Attachment',
      desc: 'Expands plowing width to sweep wide avenues and clear large drifts in fewer passes.',
      level: upgrades.plowWidth,
      maxLevel: 4,
      cost: [0, 200, 450, 900][upgrades.plowWidth] || 0,
      statLabel: ['1.8m Standard Blade', '2.4m Wide Scoop', '3.0m Heavy V-Plow', '3.8m Super Titan Wing'][
        upgrades.plowWidth - 1
      ],
      icon: '❄️',
    },
    {
      key: 'enginePower' as keyof VehicleUpgrades,
      name: 'Improved Engine & Acceleration',
      desc: 'Boosts horsepower, accelerating quickly from stops and plowing deep snow without stall.',
      level: upgrades.enginePower,
      maxLevel: 4,
      cost: [0, 220, 500, 950][upgrades.enginePower] || 0,
      statLabel: ['4-Cyl Diesel (32 km/h)', 'Turbo-Diesel (+35% Accel)', 'Blizzard V8 (+70% Push Force)', 'Twin-Supercharged (Top Speed 68 km/h)'][
        upgrades.enginePower - 1
      ],
      icon: '⚙️',
    },
    {
      key: 'tireTraction' as keyof VehicleUpgrades,
      name: 'Enhanced Tire Traction (Ice Grip)',
      desc: 'Equips steel tire chains and carbide studs to prevent slip-outs on frozen ponds and icy road patches.',
      level: upgrades.tireTraction,
      maxLevel: 3,
      cost: [0, 250, 600][upgrades.tireTraction] || 0,
      statLabel: ['Stock Grooved Rubber (35% ice grip)', 'Steel Linked Tire Chains (75% ice grip)', 'Carbide Spiked Arctic Studs (100% full grip)'][
        upgrades.tireTraction - 1
      ],
      icon: '🛞',
    },
    {
      key: 'heatedBlade' as keyof VehicleUpgrades,
      name: 'Heated Blade Thermal Coil',
      desc: 'Reduces snow resistance to zero, vaporizes packed ice effortlessly, and gives coin multipliers.',
      level: upgrades.heatedBlade,
      maxLevel: 2,
      cost: [350, 750][upgrades.heatedBlade] || 0,
      statLabel: ['Uninstalled', 'Lvl 1: Thermal Glow Coil (+50% Ice Melt)', 'Lvl 2: Magma Core Vaporizer (Instant Ice Melting)'][
        upgrades.heatedBlade
      ],
      icon: '🔥',
    },
    {
      key: 'gritSpreader' as keyof VehicleUpgrades,
      name: 'Salt & Grit Spreader Unit',
      desc: 'Rear-mounted spinner deposits anti-freeze road grit, drastically slowing snow re-accumulation during blizzards!',
      level: upgrades.gritSpreader,
      maxLevel: 2,
      cost: [280, 620][upgrades.gritSpreader] || 0,
      statLabel: ['Uninstalled', 'Lvl 1: Rock Salt Hopper (2.5x slower re-snow)', 'Lvl 2: Dual Anti-Freeze Spinner (5x slower re-snow)'][
        upgrades.gritSpreader
      ],
      icon: '🧂',
    },
    {
      key: 'turboTank' as keyof VehicleUpgrades,
      name: 'Turbo Boost Cryo-Tank',
      desc: 'Expands nitrogen capacity for sustained high-speed bursts and faster passive recharge.',
      level: upgrades.turboTank,
      maxLevel: 3,
      cost: [0, 200, 480][upgrades.turboTank] || 0,
      statLabel: ['Standard 100% Boost Tank', 'Dual Cryo-Tanks (+50% Duration)', 'Rapid Recirculator (Refills in 3s)'][
        upgrades.turboTank - 1
      ],
      icon: '⚡',
    },
  ];

  const colors = [
    { name: 'Safety Amber', bg: 'bg-amber-500' },
    { name: 'Arctic Teal', bg: 'bg-teal-500' },
    { name: 'Nordic Cranberry', bg: 'bg-rose-700' },
    { name: 'Alpine Gold', bg: 'bg-yellow-500' },
    { name: 'Midnight Navy', bg: 'bg-indigo-900' },
    { name: 'Blizzard White', bg: 'bg-slate-100 border border-slate-400 text-slate-900' },
  ];

  const bladeDecals: Array<{ id: VisualCustomization['bladeDecal']; label: string; icon: string }> = [
    { id: 'standard', label: 'Classic Steel', icon: '🛡️' },
    { id: 'hazard', label: 'Caution Chevrons', icon: '⚠️' },
    { id: 'chrome', label: 'Polished Mirror', icon: '✨' },
    { id: 'festive', label: 'Winter Holly', icon: '🎄' },
  ];

  const beaconStyles: Array<{ id: VisualCustomization['beaconStyle']; label: string; icon: string }> = [
    { id: 'amber_single', label: 'Amber Rotating', icon: '🟠' },
    { id: 'blue_strobe', label: 'Emergency Blue Strobe', icon: '🔵' },
    { id: 'gold_pulse', label: 'Golden Beacon', icon: '🟡' },
  ];

  const plates = ['SNOW-01', 'FROST-XX', 'PLOW-99', 'ICE-BRK'];

  const handleBuy = (key: keyof VehicleUpgrades, cost: number) => {
    if (coins >= cost) {
      soundManager.playUpgradeFanfare();
      onUpgrade(key, cost);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 select-none animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-2xl shadow-lg">
              🛠️
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white">Frostpine Village Workshop</h2>
              <p className="text-xs text-slate-400">Upgrade hardware and customize your snowplow truck</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-800 border border-slate-700 px-3.5 py-1.5 rounded-xl flex items-center gap-2">
              <span className="text-sm">🪙</span>
              <span className="text-sm font-mono font-black text-amber-300 tabular-nums">
                {coins.toLocaleString()}
              </span>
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
        </div>

        {/* Category Tabs: Mechanical vs Cosmetic vs Achievements */}
        <div className="flex items-center gap-1.5 bg-slate-950/70 p-1 rounded-2xl border border-slate-800 mb-4">
          <button
            onClick={() => setActiveTab('mechanical')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'mechanical'
                ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>⚙️ Hardware</span>
          </button>
          <button
            onClick={() => setActiveTab('cosmetic')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'cosmetic'
                ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>🎨 Paint & Kit</span>
          </button>
          <button
            onClick={() => setActiveTab('achievements')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'achievements'
                ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>🏆 Badges</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-800 text-amber-300 font-mono font-bold">
              {careerRanking.unlockedCount}/{careerRanking.totalCount}
            </span>
          </button>
        </div>

        {/* Tab 1: Mechanical Upgrades */}
        {activeTab === 'mechanical' && (
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 mb-4">
            {upgradeCards.map((upg) => {
              const isMax = upg.level >= upg.maxLevel;
              const canAfford = coins >= upg.cost && !isMax;

              return (
                <div
                  key={upg.key}
                  className="p-3.5 sm:p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-600 transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    <span className="text-2xl mt-0.5">{upg.icon}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{upg.name}</span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-700/80 text-amber-300 font-semibold">
                          Lvl {upg.level} / {upg.maxLevel}
                        </span>
                      </div>
                      <div className="text-xs text-sky-300 font-medium mt-0.5">{upg.statLabel}</div>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-sm">{upg.desc}</p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-700/40">
                    {isMax ? (
                      <span className="text-xs font-bold text-emerald-400 bg-emerald-500/15 px-3 py-1.5 rounded-xl border border-emerald-500/30">
                        ✓ MAXED
                      </span>
                    ) : (
                      <button
                        onClick={() => handleBuy(upg.key, upg.cost)}
                        disabled={!canAfford}
                        className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg active:scale-95'
                            : 'bg-slate-700/50 text-slate-400 cursor-not-allowed opacity-60'
                        }`}
                      >
                        <span>Upgrade</span>
                        <span className="font-mono">🪙 {upg.cost}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Visual Customization */}
        {activeTab === 'cosmetic' && (
          <div className="flex-1 overflow-y-auto space-y-5 pr-1 mb-4">
            {/* Paintwork */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Truck Cab Paint
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {colors.map((c, idx) => (
                  <button
                    key={c.name}
                    onClick={() => onUpdateCustomization({ colorIndex: idx })}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      customization.colorIndex === idx
                        ? 'border-amber-400 bg-amber-500/20 text-white font-bold'
                        : 'border-slate-800 bg-slate-800/60 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-lg ${c.bg} shadow`} />
                    <span className="text-xs truncate">{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Blade Decal */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Plow Blade Finish & Decal
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {bladeDecals.map((decal) => (
                  <button
                    key={decal.id}
                    onClick={() => onUpdateCustomization({ bladeDecal: decal.id })}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      customization.bladeDecal === decal.id
                        ? 'border-amber-400 bg-amber-500/20 text-white font-bold'
                        : 'border-slate-800 bg-slate-800/60 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="text-base">{decal.icon}</span>
                    <span className="text-xs truncate">{decal.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Beacon Style */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Warning Beacon Strobe
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {beaconStyles.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => onUpdateCustomization({ beaconStyle: b.id })}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      customization.beaconStyle === b.id
                        ? 'border-amber-400 bg-amber-500/20 text-white font-bold'
                        : 'border-slate-800 bg-slate-800/60 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="text-base">{b.icon}</span>
                    <span className="text-xs truncate">{b.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* License Plate */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Frostpine License Plate
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {plates.map((plate) => (
                  <button
                    key={plate}
                    onClick={() => onUpdateCustomization({ licensePlate: plate })}
                    className={`px-4 py-2 rounded-xl border font-mono text-xs font-bold tracking-wider cursor-pointer transition-all ${
                      customization.licensePlate === plate
                        ? 'border-amber-400 bg-amber-500 text-slate-950 font-black'
                        : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {plate}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Career Achievements & Badges */}
        {activeTab === 'achievements' && (
          <div className="flex-1 overflow-y-auto pr-1 mb-4 space-y-4">
            {/* Career Rank Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-800/90 via-slate-800/60 to-slate-900 border border-slate-700/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-2xl shadow-lg ring-2 ring-amber-300/40">
                  🎖️
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold uppercase text-amber-400 tracking-wider">
                      Level {careerRanking.level}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-700 text-slate-300 font-mono">
                      {careerRanking.completionPct}% Complete
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white">{careerRanking.title}</h3>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full sm:w-48 flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>Badges Unlocked</span>
                  <span className="font-bold text-amber-300">
                    {careerRanking.unlockedCount} / {careerRanking.totalCount}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-700/60">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-500 rounded-full"
                    style={{ width: `${careerRanking.completionPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Quick Career Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex flex-col">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">❄️ Total Snow</span>
                <span className="text-sm font-black text-sky-300 font-mono">
                  {careerStats.totalSnowCleared.toLocaleString()} m²
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex flex-col">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">⚡ Best Combo</span>
                <span className="text-sm font-black text-amber-300 font-mono">
                  {careerStats.highestComboStreak}x Streak
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex flex-col">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">🛟 Rescued</span>
                <span className="text-sm font-black text-emerald-300 font-mono">
                  {careerStats.totalRescues} Items
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex flex-col">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">🌪️ Blizzard Run</span>
                <span className="text-sm font-black text-indigo-300 font-mono">
                  {careerStats.totalBlizzardDistance.toLocaleString()} m
                </span>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'snow', label: '❄️ Snow' },
                  { id: 'combo', label: '⚡ Combos' },
                  { id: 'rescue', label: '🛟 Rescues' },
                  { id: 'blizzard', label: '🌪️ Blizzards' },
                  { id: 'workshop', label: '🛠️ Hardware' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setBadgeFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    badgeFilter === f.id
                      ? 'bg-amber-500 text-slate-950 font-black'
                      : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Badges Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {badges.map((badge) => {
                const tierStyles: Record<BadgeTier, { border: string; bg: string; text: string; badgeLabel: string }> = {
                  bronze: {
                    border: 'border-amber-700/50',
                    bg: 'bg-amber-950/20',
                    text: 'text-amber-400',
                    badgeLabel: 'Bronze',
                  },
                  silver: {
                    border: 'border-slate-400/50',
                    bg: 'bg-slate-800/40',
                    text: 'text-slate-200',
                    badgeLabel: 'Silver',
                  },
                  gold: {
                    border: 'border-yellow-500/50',
                    bg: 'bg-yellow-950/20',
                    text: 'text-yellow-400',
                    badgeLabel: 'Gold',
                  },
                  diamond: {
                    border: 'border-cyan-400/50',
                    bg: 'bg-cyan-950/25',
                    text: 'text-cyan-300',
                    badgeLabel: 'Diamond',
                  },
                };

                const style = tierStyles[badge.tier];
                const isSelected = selectedBadge?.id === badge.id;

                return (
                  <div
                    key={badge.id}
                    onClick={() => handleSelectBadge(badge)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                      badge.unlocked
                        ? `${style.border} ${style.bg} hover:border-amber-400/80`
                        : 'border-slate-800 bg-slate-900/60 opacity-70 hover:opacity-90'
                    } ${isSelected ? 'ring-2 ring-amber-400 shadow-xl' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${
                          badge.unlocked
                            ? 'bg-slate-800 border border-slate-700 shadow-inner'
                            : 'bg-slate-950/60 border border-slate-800 grayscale'
                        }`}
                      >
                        {badge.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs sm:text-sm font-black text-white truncate">{badge.title}</h4>
                          <span
                            className={`text-[9px] uppercase font-mono font-bold px-1.5 py-0.5 rounded ${
                              badge.unlocked ? style.text : 'text-slate-500'
                            }`}
                          >
                            {style.badgeLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{badge.description}</p>
                      </div>
                    </div>

                    {/* Progress Bar & Reward */}
                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-slate-400 truncate max-w-[60%]">
                          {badge.perkReward}
                        </span>
                        <span className={badge.unlocked ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                          {badge.unlocked ? '✨ UNLOCKED' : `${badge.currentValue} / ${badge.targetValue}`}
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            badge.unlocked ? 'bg-emerald-400' : 'bg-amber-500/80'
                          }`}
                          style={{ width: `${Math.min(100, Math.round(badge.progress * 100))}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-4">
          <span className="text-xs text-slate-400">
            Upgrades take effect immediately on your 3D vehicle
          </span>
          <button
            onClick={onClose}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-6 py-2.5 rounded-2xl text-xs transition-transform active:scale-95 cursor-pointer shadow-lg"
          >
            Back to Plowing
          </button>
        </div>
      </div>
    </div>
  );
};
