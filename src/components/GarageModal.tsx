import React, { useMemo, useState } from 'react';
import { soundManager } from '../audio/synthAudio';
import { AchievementBadge, AchievementCategory, BadgeTier, CareerManager } from '../game/achievements';
import { haptics } from '../game/haptics';
import { VehicleUpgrades, VisualCustomization } from '../game/types';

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
  const [activeTab, setActiveTab] = useState<'combat' | 'mechanical' | 'cosmetic' | 'achievements'>('combat');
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

  const combatCards = [
    {
      key: 'hullArmor' as keyof VehicleUpgrades,
      name: 'Reinforced Frost Hull',
      desc: 'Increases maximum vehicle HP and passive out-of-combat hull regeneration.',
      level: upgrades.hullArmor,
      maxLevel: 4,
      cost: [0, 180, 420, 820][upgrades.hullArmor] || 0,
      statLabel: [
        '100 Max HP • Standard Plating',
        '135 Max HP • Riveted Steel',
        '170 Max HP • Glacier Plate',
        '205 Max HP • Frost Titan Armor',
      ][upgrades.hullArmor - 1],
      icon: '🛡️',
    },
    {
      key: 'frostBlade' as keyof VehicleUpgrades,
      name: 'Cryo-Edge Smash Blade',
      desc: 'Amplifies Plow Smash melee damage, knockback force, and barrier-breaking power.',
      level: upgrades.frostBlade,
      maxLevel: 4,
      cost: [0, 200, 460, 880][upgrades.frostBlade] || 0,
      statLabel: [
        '1.0x Melee Power',
        '1.35x Smash + Faster Swing',
        '1.7x Heavy Knockback',
        '2.05x Icebreaker Cleave',
      ][upgrades.frostBlade - 1],
      icon: '⚔️',
    },
    {
      key: 'snowCannon' as keyof VehicleUpgrades,
      name: 'Rapid Snow Cannon',
      desc: 'Increases ranged Snowball velocity, impact damage, and firing cadence.',
      level: upgrades.snowCannon,
      maxLevel: 4,
      cost: [0, 190, 430, 840][upgrades.snowCannon] || 0,
      statLabel: [
        'Standard Snowball Mortar',
        '+30% Damage & Faster Reload',
        '+60% High-Velocity Barrage',
        '+90% Cryo Siege Launcher',
      ][upgrades.snowCannon - 1],
      icon: '☃️',
    },
    {
      key: 'cryoCore' as keyof VehicleUpgrades,
      name: 'Cryo Core & Dodge Thrusters',
      desc: 'Expands Frostburst AoE shockwave radius and cuts Dodge Dash + Burst cooldowns.',
      level: upgrades.cryoCore,
      maxLevel: 4,
      cost: [0, 220, 500, 920][upgrades.cryoCore] || 0,
      statLabel: [
        '9.0m Frostburst • 2.2s Dodge',
        '10.4m Burst • 1.9s Dodge',
        '11.8m Burst • 1.6s Dodge',
        '13.2m Supernova • 1.3s Dodge',
      ][upgrades.cryoCore - 1],
      icon: '⚡',
    },
  ];

  const rigCards = [
    {
      key: 'plowWidth' as keyof VehicleUpgrades,
      name: 'Wider Plow Attachment',
      desc: 'Expands plowing width to sweep wide avenues and clear drifts in fewer passes.',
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
      name: 'Engine & Torque Drivetrain',
      desc: 'Boosts top speed and torque for climbing mountain passes and charging through deep snow.',
      level: upgrades.enginePower,
      maxLevel: 4,
      cost: [0, 220, 500, 950][upgrades.enginePower] || 0,
      statLabel: [
        '4-Cyl Diesel (32 km/h)',
        'Turbo-Diesel (+35% Accel)',
        'Blizzard V8 (+70% Push Force)',
        'Twin-Supercharged (68 km/h)',
      ][upgrades.enginePower - 1],
      icon: '⚙️',
    },
    {
      key: 'tireTraction' as keyof VehicleUpgrades,
      name: 'Ice-Grip Tire Chains',
      desc: 'Equips steel chains and carbide studs to stop spin-outs on Frozen Lake and ice patches.',
      level: upgrades.tireTraction,
      maxLevel: 3,
      cost: [0, 250, 600][upgrades.tireTraction] || 0,
      statLabel: [
        'Stock Rubber (35% Ice Grip)',
        'Steel Tire Chains (75% Grip)',
        'Carbide Arctic Studs (100% Grip)',
      ][upgrades.tireTraction - 1],
      icon: '🛞',
    },
    {
      key: 'heatedBlade' as keyof VehicleUpgrades,
      name: 'Heated Thermal Coil',
      desc: 'Melts ice barriers on contact, carves black ice, and grants extra snow coin multipliers.',
      level: upgrades.heatedBlade,
      maxLevel: 2,
      cost: [350, 750][upgrades.heatedBlade] || 0,
      statLabel: ['Uninstalled', 'Lvl 1: Thermal Coil (+50% Melt)', 'Lvl 2: Magma Core Vaporizer'][
        upgrades.heatedBlade
      ],
      icon: '🔥',
    },
    {
      key: 'gritSpreader' as keyof VehicleUpgrades,
      name: 'Salt & Grit Spreader',
      desc: 'Deposits anti-freeze grit behind your rig, slowing snow re-accumulation in blizzards.',
      level: upgrades.gritSpreader,
      maxLevel: 2,
      cost: [280, 620][upgrades.gritSpreader] || 0,
      statLabel: ['Uninstalled', 'Lvl 1: Rock Salt (2.5x Slower Snow)', 'Lvl 2: Dual Spinner (5x Slower Snow)'][
        upgrades.gritSpreader
      ],
      icon: '🧂',
    },
    {
      key: 'turboTank' as keyof VehicleUpgrades,
      name: 'Turbo Boost Cryo-Tank',
      desc: 'Expands boost duration and speeds up passive recharge between dashes.',
      level: upgrades.turboTank,
      maxLevel: 3,
      cost: [0, 200, 480][upgrades.turboTank] || 0,
      statLabel: ['Standard Boost Tank', 'Dual Tanks (+50% Duration)', 'Rapid Recirculator'][
        upgrades.turboTank - 1
      ],
      icon: '🚀',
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
    { id: 'blue_strobe', label: 'Emergency Blue', icon: '🔵' },
    { id: 'gold_pulse', label: 'Golden Beacon', icon: '🟡' },
  ];

  const plates = ['SNOW-01', 'FROST-XX', 'PLOW-99', 'ICE-BRK'];

  const handleBuy = (key: keyof VehicleUpgrades, cost: number) => {
    if (coins >= cost) {
      soundManager.playUpgradeFanfare();
      onUpgrade(key, cost);
    }
  };

  const renderUpgradeList = (cards: typeof combatCards) => (
    <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 mb-4">
      {cards.map((upg) => {
        const isMax = upg.level >= upg.maxLevel;
        const canAfford = coins >= upg.cost && !isMax;

        return (
          <div
            key={upg.key}
            className="p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <span className="text-2xl mt-0.5">{upg.icon}</span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-white">{upg.name}</span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-700/80 text-amber-300 font-semibold">
                    Lvl {upg.level}/{upg.maxLevel}
                  </span>
                </div>
                <div className="text-xs text-sky-300 font-medium mt-0.5">{upg.statLabel}</div>
                <p className="text-[11px] text-slate-400 mt-1 max-w-sm">{upg.desc}</p>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-700/40 shrink-0">
              {isMax ? (
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/15 px-3 py-1.5 rounded-xl border border-emerald-500/30">
                  ✓ MAXED
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleBuy(upg.key, upg.cost)}
                  disabled={!canAfford}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-transform cursor-pointer ${
                    canAfford
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg active:scale-95'
                      : 'bg-slate-700/50 text-slate-400 cursor-not-allowed opacity-60'
                  }`}
                >
                  <span>Upgrade</span>
                  <span className="font-mono tabular-nums">🪙 {upg.cost}</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/92 flex items-center justify-center p-3 sm:p-6 select-none animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-2xl w-full p-4 sm:p-7 shadow-2xl flex flex-col max-h-[94vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-xl shadow-lg shrink-0">
              🛠️
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-2xl font-black text-white truncate">Frostpine Workshop</h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Upgrade your snow rig, cryo-weapons, and armor
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <span className="text-sm">🪙</span>
              <span className="text-xs sm:text-sm font-mono font-black text-amber-300 tabular-nums">
                {coins.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
              aria-label="Close Workshop"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 gap-1 bg-slate-950/80 p-1 rounded-2xl border border-slate-800 mb-3">
          <button
            type="button"
            onClick={() => setActiveTab('combat')}
            className={`min-h-[40px] py-1.5 px-1 text-[11px] sm:text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
              activeTab === 'combat' ? 'bg-amber-500 text-slate-950 font-black shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>⚔️ Combat</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('mechanical')}
            className={`min-h-[40px] py-1.5 px-1 text-[11px] sm:text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
              activeTab === 'mechanical' ? 'bg-amber-500 text-slate-950 font-black shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>⚙️ Rig</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cosmetic')}
            className={`min-h-[40px] py-1.5 px-1 text-[11px] sm:text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
              activeTab === 'cosmetic' ? 'bg-amber-500 text-slate-950 font-black shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>🎨 Paint</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('achievements')}
            className={`min-h-[40px] py-1.5 px-1 text-[11px] sm:text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
              activeTab === 'achievements' ? 'bg-amber-500 text-slate-950 font-black shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>🏆 {careerRanking.unlockedCount}/{careerRanking.totalCount}</span>
          </button>
        </div>

        {activeTab === 'combat' && renderUpgradeList(combatCards)}
        {activeTab === 'mechanical' && renderUpgradeList(rigCards)}

        {activeTab === 'cosmetic' && (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Truck Cab Paint</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {colors.map((c, idx) => (
                  <button
                    type="button"
                    key={c.name}
                    onClick={() => onUpdateCustomization({ colorIndex: idx })}
                    className={`min-h-[44px] flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      customization.colorIndex === idx
                        ? 'border-amber-400 bg-amber-500/20 text-white font-bold'
                        : 'border-slate-800 bg-slate-800/60 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-lg ${c.bg} shadow shrink-0`} />
                    <span className="text-xs truncate">{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Plow Blade Finish</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {bladeDecals.map((decal) => (
                  <button
                    type="button"
                    key={decal.id}
                    onClick={() => onUpdateCustomization({ bladeDecal: decal.id })}
                    className={`min-h-[44px] flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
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

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Warning Beacon</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {beaconStyles.map((b) => (
                  <button
                    type="button"
                    key={b.id}
                    onClick={() => onUpdateCustomization({ beaconStyle: b.id })}
                    className={`min-h-[44px] flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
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

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">License Plate</h3>
              <div className="flex flex-wrap gap-2">
                {plates.map((plate) => (
                  <button
                    type="button"
                    key={plate}
                    onClick={() => onUpdateCustomization({ licensePlate: plate })}
                    className={`min-h-[44px] px-4 py-2 rounded-xl border font-mono text-xs font-bold tracking-wider cursor-pointer transition-all ${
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

        {activeTab === 'achievements' && (
          <div className="flex-1 overflow-y-auto pr-1 mb-4 space-y-3.5">
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-2xl shadow-lg">
                  🎖️
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold uppercase text-amber-400 tracking-wider">
                      Level {careerRanking.level}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-700 text-slate-300 font-mono">
                      {careerRanking.completionPct}%
                    </span>
                  </div>
                  <h3 className="text-base font-black text-white">{careerRanking.title}</h3>
                </div>
              </div>

              <div className="w-full sm:w-44 flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>Badges</span>
                  <span className="font-bold text-amber-300">
                    {careerRanking.unlockedCount}/{careerRanking.totalCount}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-700/60">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 rounded-full"
                    style={{ width: `${careerRanking.completionPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
                <span className="text-[10px] text-slate-400 block">❄️ Snow Cleared</span>
                <span className="text-sm font-black text-sky-300 font-mono tabular-nums">
                  {careerStats.totalSnowCleared.toLocaleString()} m²
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
                <span className="text-[10px] text-slate-400 block">⚡ Best Combo</span>
                <span className="text-sm font-black text-amber-300 font-mono tabular-nums">
                  {careerStats.highestComboStreak}x
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
                <span className="text-[10px] text-slate-400 block">🛟 Rescued</span>
                <span className="text-sm font-black text-emerald-300 font-mono tabular-nums">
                  {careerStats.totalRescues}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
                <span className="text-[10px] text-slate-400 block">🌪️ Blizzard</span>
                <span className="text-sm font-black text-indigo-300 font-mono tabular-nums">
                  {careerStats.totalBlizzardDistance.toLocaleString()} m
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'snow', label: '❄️ Snow' },
                  { id: 'combo', label: '⚡ Combos' },
                  { id: 'rescue', label: '🛟 Rescues' },
                  { id: 'blizzard', label: '🌪️ Blizzards' },
                  { id: 'workshop', label: '🛠️ Upgrades' },
                ] as const
              ).map((f) => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => setBadgeFilter(f.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    badgeFilter === f.id
                      ? 'bg-amber-500 text-slate-950 font-black'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {badges.map((badge) => {
                const tierStyles: Record<BadgeTier, { border: string; bg: string; text: string; badgeLabel: string }> = {
                  bronze: { border: 'border-amber-700/50', bg: 'bg-amber-950/20', text: 'text-amber-400', badgeLabel: 'Bronze' },
                  silver: { border: 'border-slate-400/50', bg: 'bg-slate-800/40', text: 'text-slate-200', badgeLabel: 'Silver' },
                  gold: { border: 'border-yellow-500/50', bg: 'bg-yellow-950/20', text: 'text-yellow-400', badgeLabel: 'Gold' },
                  diamond: { border: 'border-cyan-400/50', bg: 'bg-cyan-950/25', text: 'text-cyan-300', badgeLabel: 'Diamond' },
                };
                const style = tierStyles[badge.tier];
                const isSelected = selectedBadge?.id === badge.id;

                return (
                  <div
                    key={badge.id}
                    onClick={() => handleSelectBadge(badge)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                      badge.unlocked ? `${style.border} ${style.bg}` : 'border-slate-800 bg-slate-900/60 opacity-70'
                    } ${isSelected ? 'ring-2 ring-amber-400' : ''}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 ${
                          badge.unlocked ? 'bg-slate-800 border border-slate-700' : 'bg-slate-950/60 border border-slate-800 grayscale'
                        }`}
                      >
                        {badge.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs font-black text-white truncate">{badge.title}</h4>
                          <span className={`text-[9px] uppercase font-mono font-bold ${badge.unlocked ? style.text : 'text-slate-500'}`}>
                            {style.badgeLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{badge.description}</p>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-slate-400 truncate max-w-[60%]">{badge.perkReward}</span>
                        <span className={badge.unlocked ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                          {badge.unlocked ? '✓ UNLOCKED' : `${badge.currentValue}/${badge.targetValue}`}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${badge.unlocked ? 'bg-emerald-400' : 'bg-amber-500/80'}`}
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
        <div className="flex items-center justify-between border-t border-slate-800 pt-3 gap-2">
          <span className="text-[11px] text-slate-400 truncate">
            Upgrades save automatically and equip right away
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-5 py-2.5 rounded-2xl text-xs transition-transform active:scale-95 cursor-pointer shadow-lg shrink-0"
          >
            Return to Frostpine
          </button>
        </div>
      </div>
    </div>
  );
};
