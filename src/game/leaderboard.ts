import { LeaderboardEntry } from './types';

const STORAGE_KEY = 'frostpine_snowplow_leaderboard_v1';
const PLAYER_NAME_KEY = 'frostpine_snowplow_player_name';

export function getStoredPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || 'Rookie Plow';
  } catch {
    return 'Rookie Plow';
  }
}

export function setStoredPlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name.trim() || 'Rookie Plow');
  } catch {
    // ignore
  }
}

export function getSnowHeroTitle(score: number): { title: string; badge: string; rankLevel: number } {
  if (score >= 12000) return { title: 'Grand Master Snow Hero', badge: '👑', rankLevel: 6 };
  if (score >= 8000) return { title: 'Frostpine Hero', badge: '⭐', rankLevel: 5 };
  if (score >= 5000) return { title: 'Blizzard Veteran', badge: '❄️', rankLevel: 4 };
  if (score >= 3000) return { title: 'Drift Buster', badge: '🥇', rankLevel: 3 };
  if (score >= 1500) return { title: 'Town Sweeper', badge: '🥈', rankLevel: 2 };
  return { title: 'Novice Shoveler', badge: '🥉', rankLevel: 1 };
}

// Initial realistic default global and neighborhood rival records
const DEFAULT_GLOBAL_SCORES: LeaderboardEntry[] = [
  {
    id: 'g1',
    playerName: 'Sven "The Avalanche"',
    score: 14850,
    district: 'Frozen Pond Loop',
    clearancePct: 98.4,
    maxCombo: 5,
    timeSeconds: 98,
    title: 'Grand Master Snow Hero',
    badge: '👑',
    date: 'Today',
  },
  {
    id: 'g2',
    playerName: 'Old Man Peterson',
    score: 11200,
    district: 'Village Square',
    clearancePct: 94.2,
    maxCombo: 5,
    timeSeconds: 115,
    title: 'Frostpine Hero',
    badge: '⭐',
    date: 'Yesterday',
  },
  {
    id: 'g3',
    playerName: 'Cranberry Lane Crew',
    score: 8940,
    district: 'Pine Haven',
    clearancePct: 88.0,
    maxCombo: 4,
    timeSeconds: 132,
    title: 'Frostpine Hero',
    badge: '⭐',
    date: '2d ago',
  },
  {
    id: 'g4',
    playerName: 'Chief Higgins',
    score: 6450,
    district: 'Whole Village',
    clearancePct: 82.5,
    maxCombo: 4,
    timeSeconds: 154,
    title: 'Blizzard Veteran',
    badge: '❄️',
    date: '3d ago',
  },
  {
    id: 'g5',
    playerName: 'Granny Martha',
    score: 4100,
    district: 'North-East Cottage',
    clearancePct: 76.8,
    maxCombo: 3,
    timeSeconds: 178,
    title: 'Drift Buster',
    badge: '🥇',
    date: '4d ago',
  },
];

const DEFAULT_FRIENDS_SCORES: LeaderboardEntry[] = [
  {
    id: 'f1',
    playerName: 'Sarah (School Bus)',
    score: 9400,
    district: 'Village Square',
    clearancePct: 91.5,
    maxCombo: 5,
    timeSeconds: 104,
    title: 'Frostpine Hero',
    badge: '⭐',
    date: '1h ago',
  },
  {
    id: 'f2',
    playerName: 'Mark from Depot',
    score: 7200,
    district: 'Pine Haven',
    clearancePct: 84.0,
    maxCombo: 4,
    timeSeconds: 128,
    title: 'Blizzard Veteran',
    badge: '❄️',
    date: '3h ago',
  },
  {
    id: 'f3',
    playerName: 'Emily B.',
    score: 3850,
    district: 'Frozen Pond',
    clearancePct: 72.0,
    maxCombo: 3,
    timeSeconds: 160,
    title: 'Drift Buster',
    badge: '🥇',
    date: '5h ago',
  },
];

export function getLeaderboard(tab: 'global' | 'friends'): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${tab}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.sort((a, b) => b.score - a.score);
      }
    }
  } catch (e) {
    // fallback
  }

  const defaults = tab === 'global' ? DEFAULT_GLOBAL_SCORES : DEFAULT_FRIENDS_SCORES;
  saveLeaderboard(tab, defaults);
  return defaults;
}

export function saveLeaderboard(tab: 'global' | 'friends', entries: LeaderboardEntry[]): void {
  try {
    localStorage.setItem(`${STORAGE_KEY}_${tab}`, JSON.stringify(entries));
  } catch (e) {
    // ignore
  }
}

export function recordScore(
  playerName: string,
  score: number,
  district: string,
  clearancePct: number,
  maxCombo: number,
  timeSeconds: number
): { rank: number; title: string; badge: string } {
  const { title, badge } = getSnowHeroTitle(score);

  const newEntry: LeaderboardEntry = {
    id: `p_${Date.now()}`,
    playerName,
    isPlayer: true,
    score,
    district,
    clearancePct: Math.round(clearancePct * 10) / 10,
    maxCombo,
    timeSeconds: Math.round(timeSeconds),
    title,
    badge,
    date: 'Just now',
  };

  // Add to global
  const globalList = getLeaderboard('global').filter(item => !item.isPlayer || item.score > score);
  globalList.push(newEntry);
  globalList.sort((a, b) => b.score - a.score);
  saveLeaderboard('global', globalList.slice(0, 20));

  // Add to friends
  const friendsList = getLeaderboard('friends').filter(item => !item.isPlayer || item.score > score);
  friendsList.push(newEntry);
  friendsList.sort((a, b) => b.score - a.score);
  saveLeaderboard('friends', friendsList.slice(0, 15));

  const rank = globalList.findIndex(e => e.id === newEntry.id) + 1;
  return { rank: rank > 0 ? rank : 1, title, badge };
}
