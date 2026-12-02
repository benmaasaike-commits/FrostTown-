import { DistrictId, DistrictInfo, Mission } from './types';

export const GLEE_BRAND = {
  name: 'Glee',
  studioLine: 'A tiny studio with a big winter.',
  productName: 'Frostpine: Rise of the Frost King',
  loadingMessages: [
    'Waking Frostpine…',
    'Packing the snowplow…',
    'Checking the village…',
    'Tracking Bigfoot…',
    'Charging the Frostburst…',
    'Searching the Ice Kingdom…',
  ],
} as const;

export const DISTRICTS: Record<DistrictId, DistrictInfo> = {
  village: { id: 'village', name: 'Frostpine Village', subtitle: 'Heart of the Snowbound Town', accentColor: '#fbbf24' },
  forest: { id: 'forest', name: 'Pine Forest', subtitle: 'Giant Tracks in the Deep Woods', accentColor: '#34d399' },
  lake: { id: 'lake', name: 'Frozen Lake', subtitle: 'Slick Alpine Mirror Pond', accentColor: '#67e8f9' },
  mountain: { id: 'mountain', name: 'Abominable Mountain', subtitle: 'Guarded Northern Ridge', accentColor: '#818cf8' },
  domain: { id: 'domain', name: "Frost King's Domain", subtitle: 'Throne of the Living Ice Cube', accentColor: '#38bdf8' },
};

export const MISSION_CONFIGS: Mission[] = [
  { id: 'm1', title: 'The Frozen Village', district: 'Frostpine Village', description: 'Rescue neighbors and defeat the Snowman foot soldiers.', targetClearPercentage: 35, rewardCoins: 300 },
  { id: 'm2', title: 'Something in the Forest', district: 'Pine Forest', description: 'Follow the giant footprints into Pine Forest and rescue Ranger Higgins.', targetClearPercentage: 50, rewardCoins: 500 },
  { id: 'm3', title: 'The Abominable', district: 'Abominable Mountain', description: 'Break into the mountain and defeat Gorg the Abominable Brute.', targetClearPercentage: 65, rewardCoins: 850 },
  { id: 'm4', title: 'The Frozen Mountain', district: 'Abominable Mountain', description: 'Rescue the Mountain Hermit and breach the northern gate.', targetClearPercentage: 75, rewardCoins: 1100 },
  { id: 'm5', title: 'Rise of the Frost King', district: "Frost King's Domain", description: 'Enter the northern Ice Arena and shatter the Frost King.', targetClearPercentage: 85, rewardCoins: 2000 },
  { id: 'm6', title: 'A Warm Dawn', district: 'Frostpine Village', description: 'Return to Frostpine and celebrate the end of the eternal winter.', targetClearPercentage: 100, rewardCoins: 0 },
];

export const RESCUE_HOUSES = [
  { id: 'house_miller', x: -18, z: 18, name: 'Miller Family' },
  { id: 'house_bakery', x: 19, z: 17, name: 'Martha’s Bakery' },
  { id: 'house_school', x: 0, z: 36, name: 'Frostpine Schoolhouse' },
  { id: 'house_angler', x: -44, z: 14, name: 'Lakeside Angler Cabin' },
  { id: 'house_ranger', x: 56, z: 14, name: 'Ranger Higgins Post' },
  { id: 'house_hermit', x: -22, z: -42, name: 'Mountain Hermit Lodge' },
] as const;

export const ENEMY_STATS = {
  snowman: { hp: 35, scale: 0.85, radius: 0.9, name: 'Snowman Foot Soldier' },
  bigfoot: { hp: 160, scale: 1, radius: 1.5, name: 'Abominable Bigfoot' },
  frostKing: { hp: 1400, scale: 1, radius: 3.4, name: 'THE FROST KING' },
} as const;

export const GAMEPLAY_CONFIG = {
  worldBounds: 46,
  rescueDistance: 5.5,
  rescueEnemyDistance: 5.5,
  baseHealth: 100,
  rescueRewardCoins: 75,
  snowmanRewardCoins: 30,
  bigfootRewardCoins: 180,
  frostKingRewardCoins: 2000,
} as const;
