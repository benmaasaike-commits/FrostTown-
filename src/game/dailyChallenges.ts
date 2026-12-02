import { haptics } from './haptics';

export type ChallengeActionType =
  | 'combo'
  | 'clearance'
  | 'unbury'
  | 'blizzard_plow'
  | 'drifts'
  | 'boost_time';

export interface DailyChallenge {
  id: string;
  type: ChallengeActionType;
  title: string;
  description: string;
  icon: string;
  rewardCoins: number;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

const STORAGE_KEY = 'frostpine_daily_challenges_v1';

// Simple deterministic hash from date string (YYYY-MM-DD)
function getDateSeed(dateStr: string): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash << 5) - hash + dateStr.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

const CHALLENGE_TEMPLATES: Array<{
  type: ChallengeActionType;
  title: string;
  desc: (target: number) => string;
  icon: string;
  targetOptions: number[];
  rewardOptions: number[];
}> = [
  {
    type: 'combo',
    title: 'Flurry Momentum',
    desc: (target) => `Reach a x${target} combo streak without crashing into obstacles`,
    icon: '⚡',
    targetOptions: [3, 4, 5],
    rewardOptions: [300, 450, 600],
  },
  {
    type: 'clearance',
    title: 'Village Clean Sweep',
    desc: (target) => `Achieve at least ${target}% overall village road clearance`,
    icon: '🧹',
    targetOptions: [65, 75, 85],
    rewardOptions: [350, 500, 750],
  },
  {
    type: 'unbury',
    title: 'Frostpine Rescuer',
    desc: (target) => `Rescue ${target} trapped neighbors, snowmen, or buried vehicles`,
    icon: '🛟',
    targetOptions: [2, 3, 4],
    rewardOptions: [400, 550, 700],
  },
  {
    type: 'blizzard_plow',
    title: 'Blizzard Patrol',
    desc: (target) => `Clear ${target} meters of snow during active snowfall or blizzards`,
    icon: '🌪️',
    targetOptions: [120, 200, 300],
    rewardOptions: [350, 500, 650],
  },
  {
    type: 'drifts',
    title: 'Drift Buster',
    desc: (target) => `Smash through and clear ${target} deep snowdrift mounds`,
    icon: '🏔️',
    targetOptions: [4, 6, 8],
    rewardOptions: [300, 450, 600],
  },
  {
    type: 'boost_time',
    title: 'Turbo Charged',
    desc: (target) => `Drive with Turbo Boost active for ${target} seconds total`,
    icon: '🚀',
    targetOptions: [10, 15, 20],
    rewardOptions: [300, 450, 550],
  },
];

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function getTimeUntilReset(): string {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const diffMs = tomorrow.getTime() - now.getTime();
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${mins}m`;
}

export function loadDailyChallenges(): DailyChallenge[] {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${today}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fallback
  }

  // Generate 3 deterministic challenges for today
  const seed = getDateSeed(today);
  const challenges: DailyChallenge[] = [];
  const indices = [0, 1, 2, 3, 4, 5];

  // Pseudo-random shuffle using seed
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(((seed * (i + 1) * 9301 + 49297) % 233280) / 233280 * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  // Pick top 3 unique challenges
  for (let i = 0; i < 3; i++) {
    const tmpl = CHALLENGE_TEMPLATES[indices[i]];
    const optIdx = (seed + i) % tmpl.targetOptions.length;
    const target = tmpl.targetOptions[optIdx];
    const reward = tmpl.rewardOptions[optIdx];

    challenges.push({
      id: `${today}_ch_${i}`,
      type: tmpl.type,
      title: tmpl.title,
      description: tmpl.desc(target),
      icon: tmpl.icon,
      rewardCoins: reward,
      current: 0,
      target,
      completed: false,
      claimed: false,
    });
  }

  saveDailyChallenges(challenges);
  return challenges;
}

export function saveDailyChallenges(challenges: DailyChallenge[]): void {
  const today = getTodayKey();
  try {
    localStorage.setItem(`${STORAGE_KEY}_${today}`, JSON.stringify(challenges));
  } catch {
    // ignore
  }
}

export function updateChallengeProgress(
  type: ChallengeActionType,
  amount: number,
  isCumulative: boolean = true
): { justCompleted: DailyChallenge | null; challenges: DailyChallenge[] } {
  const challenges = loadDailyChallenges();
  let justCompleted: DailyChallenge | null = null;
  let hasChanges = false;

  for (const ch of challenges) {
    if (ch.type === type && !ch.completed) {
      if (isCumulative) {
        ch.current = Math.min(ch.target, ch.current + amount);
      } else {
        ch.current = Math.max(ch.current, Math.min(ch.target, amount));
      }

      if (ch.current >= ch.target) {
        ch.completed = true;
        justCompleted = ch;
        haptics.challengeComplete();
      }
      hasChanges = true;
    }
  }

  if (hasChanges) {
    saveDailyChallenges(challenges);
  }

  return { justCompleted, challenges };
}

export function claimChallengeReward(id: string): { rewardCoins: number; challenges: DailyChallenge[] } {
  const challenges = loadDailyChallenges();
  let rewardCoins = 0;

  for (const ch of challenges) {
    if (ch.id === id && ch.completed && !ch.claimed) {
      ch.claimed = true;
      rewardCoins = ch.rewardCoins;
      haptics.challengeComplete();
      break;
    }
  }

  if (rewardCoins > 0) {
    saveDailyChallenges(challenges);
  }

  return { rewardCoins, challenges };
}
