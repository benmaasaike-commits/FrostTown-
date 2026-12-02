import { soundManager } from '../audio/synthAudio';
import { haptics } from './haptics';

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'diamond';
export type AchievementCategory = 'snow' | 'combo' | 'blizzard' | 'rescue' | 'speed' | 'workshop' | 'clearance';

export interface CareerStats {
  totalSnowCleared: number; // in m² / units
  highestComboStreak: number;
  totalBlizzardDistance: number; // in meters
  totalRescues: number; // stranded cars or snowmen unburied
  totalBoostSeconds: number;
  upgradesPurchased: number;
  highestClearancePct: number;
  dailyChallengesClaimed: number;
  missionsCompleted: number;
  lastUpdated: number;
}

export interface AchievementBadge {
  id: string;
  category: AchievementCategory;
  title: string;
  description: string;
  icon: string;
  tier: BadgeTier;
  statKey: keyof CareerStats;
  targetValue: number;
  perkReward: string;
  coinBonus: number;
  unlocked: boolean;
  unlockedAt?: number;
  progress: number; // 0 to 1
  currentValue: number;
}

const STORAGE_KEY_STATS = 'frostpine_career_stats_v1';
const STORAGE_KEY_UNLOCKED = 'frostpine_achievements_v1';

const DEFAULT_STATS: CareerStats = {
  totalSnowCleared: 0,
  highestComboStreak: 0,
  totalBlizzardDistance: 0,
  totalRescues: 0,
  totalBoostSeconds: 0,
  upgradesPurchased: 0,
  highestClearancePct: 0,
  dailyChallengesClaimed: 0,
  missionsCompleted: 0,
  lastUpdated: Date.now(),
};

export const BADGE_DEFINITIONS: Omit<AchievementBadge, 'unlocked' | 'unlockedAt' | 'progress' | 'currentValue'>[] = [
  // 1. Snow Cleared Milestones
  {
    id: 'snow_1',
    category: 'snow',
    title: 'First Drift Down',
    description: 'Clear 500 m² of snow across Frostpine village streets.',
    icon: '❄️',
    tier: 'bronze',
    statKey: 'totalSnowCleared',
    targetValue: 500,
    perkReward: 'Title: "Snow Sweeper"',
    coinBonus: 100,
  },
  {
    id: 'snow_2',
    category: 'snow',
    title: 'Drift Conqueror',
    description: 'Clear 3,000 m² of accumulated winter snow.',
    icon: '🏔️',
    tier: 'silver',
    statKey: 'totalSnowCleared',
    targetValue: 3000,
    perkReward: '+5% Plowing Coin Bonus',
    coinBonus: 250,
  },
  {
    id: 'snow_3',
    category: 'snow',
    title: 'Avalanche Master',
    description: 'Clear 10,000 m² of snow, keeping main roads open.',
    icon: '🚜',
    tier: 'gold',
    statKey: 'totalSnowCleared',
    targetValue: 10000,
    perkReward: 'Title: "Frost Legend"',
    coinBonus: 600,
  },
  {
    id: 'snow_4',
    category: 'snow',
    title: 'Frost Titan',
    description: 'Clear an astounding 25,000 m² of deep alpine snow.',
    icon: '👑',
    tier: 'diamond',
    statKey: 'totalSnowCleared',
    targetValue: 25000,
    perkReward: 'Permanent Sparkling Diamond Aura',
    coinBonus: 1500,
  },

  // 2. Perfect Combo Streak Milestones
  {
    id: 'combo_1',
    category: 'combo',
    title: 'Rhythm in the Cold',
    description: 'Maintain an uninterrupted 15x plowing combo streak.',
    icon: '⚡',
    tier: 'bronze',
    statKey: 'highestComboStreak',
    targetValue: 15,
    perkReward: 'Combo Timer +0.2s Grace Window',
    coinBonus: 100,
  },
  {
    id: 'combo_2',
    category: 'combo',
    title: 'Smooth Operator',
    description: 'Maintain a 30x uninterrupted plowing combo streak.',
    icon: '🔥',
    tier: 'silver',
    statKey: 'highestComboStreak',
    targetValue: 30,
    perkReward: 'Chime Sound Enhancement',
    coinBonus: 250,
  },
  {
    id: 'combo_3',
    category: 'combo',
    title: 'Flow State Flurry',
    description: 'Sustain a mesmerizing 50x perfect combo streak.',
    icon: '🌟',
    tier: 'gold',
    statKey: 'highestComboStreak',
    targetValue: 50,
    perkReward: 'Title: "Plow Virtuoso"',
    coinBonus: 600,
  },
  {
    id: 'combo_4',
    category: 'combo',
    title: 'Perfectionist',
    description: 'Execute an legendary 75x combo without breaking momentum.',
    icon: '💎',
    tier: 'diamond',
    statKey: 'highestComboStreak',
    targetValue: 75,
    perkReward: 'Diamond Blade Polish Shimmer',
    coinBonus: 1200,
  },

  // 3. Blizzard Survival Milestones
  {
    id: 'blizzard_1',
    category: 'blizzard',
    title: 'Cold Snap Veteran',
    description: 'Plow 150 meters through heavy snowfall or zero-visibility blizzards.',
    icon: '🌪️',
    tier: 'bronze',
    statKey: 'totalBlizzardDistance',
    targetValue: 150,
    perkReward: 'Early Blizzard Radar Alert',
    coinBonus: 120,
  },
  {
    id: 'blizzard_2',
    category: 'blizzard',
    title: 'Gale Force Vanguard',
    description: 'Plow 600 meters directly through blinding blizzard conditions.',
    icon: '🌬️',
    tier: 'silver',
    statKey: 'totalBlizzardDistance',
    targetValue: 600,
    perkReward: 'Heated Windshield Fog Defrost',
    coinBonus: 300,
  },
  {
    id: 'blizzard_3',
    category: 'blizzard',
    title: 'Eye of the Storm',
    description: 'Brave and carve through 1,500 meters of furious blizzards.',
    icon: '🛡️',
    tier: 'gold',
    statKey: 'totalBlizzardDistance',
    targetValue: 1500,
    perkReward: 'Title: "Blizzard Conqueror"',
    coinBonus: 750,
  },

  // 4. Rescue Milestones
  {
    id: 'rescue_1',
    category: 'rescue',
    title: 'First Responder',
    description: 'Rescue 3 stranded snow-covered cars or frozen snowmen.',
    icon: '🛟',
    tier: 'bronze',
    statKey: 'totalRescues',
    targetValue: 3,
    perkReward: 'Rescue Siren Horn Sound',
    coinBonus: 150,
  },
  {
    id: 'rescue_2',
    category: 'rescue',
    title: 'Village Guardian',
    description: 'Safely dig out 10 snowed-in villagers and vehicles.',
    icon: '🚑',
    tier: 'silver',
    statKey: 'totalRescues',
    targetValue: 10,
    perkReward: '+50 Coins per Rescue Bonus',
    coinBonus: 350,
  },
  {
    id: 'rescue_3',
    category: 'rescue',
    title: 'Snow Angel of Frostpine',
    description: 'Rescue 25 stranded souls across all village districts.',
    icon: '👼',
    tier: 'gold',
    statKey: 'totalRescues',
    targetValue: 25,
    perkReward: 'Title: "Village Savior"',
    coinBonus: 800,
  },

  // 5. Speed & Boost Milestones
  {
    id: 'speed_1',
    category: 'speed',
    title: 'Nitrous Flurry',
    description: 'Engage turbo nitrogen boost for 25 cumulative seconds.',
    icon: '🚀',
    tier: 'bronze',
    statKey: 'totalBoostSeconds',
    targetValue: 25,
    perkReward: '+10% Boost Regeneration',
    coinBonus: 100,
  },
  {
    id: 'speed_2',
    category: 'speed',
    title: 'Supersonic Scoop',
    description: 'Engage turbo boost for 80 cumulative seconds.',
    icon: '☄️',
    tier: 'silver',
    statKey: 'totalBoostSeconds',
    targetValue: 80,
    perkReward: 'Cyan Nitro Exhaust Jets',
    coinBonus: 300,
  },
  {
    id: 'speed_3',
    category: 'speed',
    title: 'Hyperdrive Plow',
    description: 'Sustain 200 cumulative seconds of maximum turbo velocity.',
    icon: '🌠',
    tier: 'gold',
    statKey: 'totalBoostSeconds',
    targetValue: 200,
    perkReward: 'Title: "Speed Demon"',
    coinBonus: 700,
  },

  // 6. Workshop Fleet Modernization
  {
    id: 'workshop_1',
    category: 'workshop',
    title: 'Grease Monkey',
    description: 'Purchase your first 2 vehicle hardware upgrades at the workshop.',
    icon: '🔧',
    tier: 'bronze',
    statKey: 'upgradesPurchased',
    targetValue: 2,
    perkReward: '5% Hardware Discount',
    coinBonus: 100,
  },
  {
    id: 'workshop_2',
    category: 'workshop',
    title: 'Master Fabricator',
    description: 'Purchase 6 vehicle hardware upgrades.',
    icon: '⚙️',
    tier: 'silver',
    statKey: 'upgradesPurchased',
    targetValue: 6,
    perkReward: 'Plow Blade Polishing Kit',
    coinBonus: 350,
  },
  {
    id: 'workshop_3',
    category: 'workshop',
    title: 'Titan of the Roads',
    description: 'Purchase 12 vehicle hardware upgrades to near maximum potential.',
    icon: '🏆',
    tier: 'gold',
    statKey: 'upgradesPurchased',
    targetValue: 12,
    perkReward: 'Title: "Fleet Master"',
    coinBonus: 850,
  },

  // 7. Village Cleanliness & Pavement Purity
  {
    id: 'clearance_1',
    category: 'clearance',
    title: 'Tidy Streets',
    description: 'Achieve at least 70% road clearance in a single plowing run.',
    icon: '🧹',
    tier: 'bronze',
    statKey: 'highestClearancePct',
    targetValue: 70,
    perkReward: 'Green District Clearance Glow',
    coinBonus: 120,
  },
  {
    id: 'clearance_2',
    category: 'clearance',
    title: 'Spotless Thoroughfare',
    description: 'Achieve at least 88% road clearance across town.',
    icon: '✨',
    tier: 'silver',
    statKey: 'highestClearancePct',
    targetValue: 88,
    perkReward: 'Village Council Seal of Honor',
    coinBonus: 350,
  },
  {
    id: 'clearance_3',
    category: 'clearance',
    title: 'Snow Hero of the Realm',
    description: 'Achieve 98%+ pristine, spotless pavement clearance.',
    icon: '🎖️',
    tier: 'diamond',
    statKey: 'highestClearancePct',
    targetValue: 98,
    perkReward: 'Golden Snowplow Trophy & Title',
    coinBonus: 1500,
  },
];

type AchievementUnlockListener = (badge: AchievementBadge) => void;
const listeners: Set<AchievementUnlockListener> = new Set();

export class CareerManager {
  private static stats: CareerStats = CareerManager.loadStats();
  private static unlockedMap: Record<string, number> = CareerManager.loadUnlocked();

  private static loadStats(): CareerStats {
    try {
      const data = localStorage.getItem(STORAGE_KEY_STATS);
      if (data) {
        return { ...DEFAULT_STATS, ...JSON.parse(data) };
      }
    } catch {
      // ignore
    }
    return { ...DEFAULT_STATS };
  }

  private static saveStats() {
    try {
      CareerManager.stats.lastUpdated = Date.now();
      localStorage.setItem(STORAGE_KEY_STATS, JSON.stringify(CareerManager.stats));
    } catch {
      // ignore
    }
  }

  private static loadUnlocked(): Record<string, number> {
    try {
      const data = localStorage.getItem(STORAGE_KEY_UNLOCKED);
      if (data) {
        return JSON.parse(data);
      }
    } catch {
      // ignore
    }
    return {};
  }

  private static saveUnlocked() {
    try {
      localStorage.setItem(STORAGE_KEY_UNLOCKED, JSON.stringify(CareerManager.unlockedMap));
    } catch {
      // ignore
    }
  }

  public static getStats(): CareerStats {
    return { ...CareerManager.stats };
  }

  public static getBadges(): AchievementBadge[] {
    const stats = CareerManager.stats;
    return BADGE_DEFINITIONS.map((def) => {
      const curVal = (stats[def.statKey] as number) || 0;
      const unlockedTime = CareerManager.unlockedMap[def.id];
      const isUnlocked = unlockedTime !== undefined || curVal >= def.targetValue;
      const progress = Math.min(1.0, Math.max(0, curVal / def.targetValue));

      return {
        ...def,
        currentValue: curVal,
        unlocked: isUnlocked,
        unlockedAt: unlockedTime,
        progress,
      };
    });
  }

  public static onUnlock(fn: AchievementUnlockListener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  /**
   * Safely increment a numeric career stat and check for unlocks
   */
  public static addStat(key: keyof CareerStats, amount: number): AchievementBadge[] {
    if (amount <= 0) return [];
    if (typeof CareerManager.stats[key] === 'number') {
      (CareerManager.stats[key] as number) += amount;
      CareerManager.saveStats();
      return CareerManager.checkUnlocks();
    }
    return [];
  }

  /**
   * Safely update a maximum career record (e.g. highest combo or clearance)
   */
  public static recordMax(key: keyof CareerStats, value: number): AchievementBadge[] {
    const cur = (CareerManager.stats[key] as number) || 0;
    if (value > cur) {
      (CareerManager.stats[key] as number) = value;
      CareerManager.saveStats();
      return CareerManager.checkUnlocks();
    }
    return [];
  }

  /**
   * Check all badges and trigger unlocks for any freshly earned
   */
  public static checkUnlocks(): AchievementBadge[] {
    const justUnlocked: AchievementBadge[] = [];
    const stats = CareerManager.stats;

    BADGE_DEFINITIONS.forEach((def) => {
      if (CareerManager.unlockedMap[def.id] !== undefined) return;

      const curVal = (stats[def.statKey] as number) || 0;
      if (curVal >= def.targetValue) {
        // Unlock badge!
        const now = Date.now();
        CareerManager.unlockedMap[def.id] = now;
        CareerManager.saveUnlocked();

        const badge: AchievementBadge = {
          ...def,
          currentValue: curVal,
          unlocked: true,
          unlockedAt: now,
          progress: 1.0,
        };

        justUnlocked.push(badge);

        // Notify audio, haptics and listeners
        try {
          soundManager.playUpgradeFanfare();
          haptics.challengeComplete();
        } catch {
          // ignore
        }

        listeners.forEach((fn) => {
          try {
            fn(badge);
          } catch {
            // ignore
          }
        });
      }
    });

    return justUnlocked;
  }

  /**
   * Calculate overall career level and title
   */
  public static getCareerRanking(): {
    title: string;
    level: number;
    unlockedCount: number;
    totalCount: number;
    completionPct: number;
  } {
    const badges = CareerManager.getBadges();
    const unlocked = badges.filter((b) => b.unlocked).length;
    const total = badges.length;
    const pct = total > 0 ? Math.round((unlocked / total) * 100) : 0;

    let title = 'Rookie Road Sweeper';
    let level = 1;

    if (unlocked >= 20) {
      title = 'Grand Arctic Snow Hero';
      level = 5;
    } else if (unlocked >= 14) {
      title = 'Master Highway Warden';
      level = 4;
    } else if (unlocked >= 8) {
      title = 'Senior Winter Specialist';
      level = 3;
    } else if (unlocked >= 3) {
      title = 'Alpine Road Operator';
      level = 2;
    }

    return {
      title,
      level,
      unlockedCount: unlocked,
      totalCount: total,
      completionPct: pct,
    };
  }
}
