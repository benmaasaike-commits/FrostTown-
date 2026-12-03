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
    'Protecting the winter fun…',
    'Tracking the Fun-Stealer…',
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
  { id: 'm2', title: 'Into the Wild', district: 'Pine Forest', description: 'Defeat the Abominable Bigfoots and rescue the forest ranger.', targetClearPercentage: 50, rewardCoins: 600 },
  { id: 'm3', title: 'The Frozen Mountain', district: 'Abominable Mountain', description: 'Reach the mountain and prepare for the living ice king.', targetClearPercentage: 75, rewardCoins: 1100 },
  { id: 'm4', title: 'Rise of the Frost King', district: "Frost King's Domain", description: 'Enter the northern Ice Arena, defeat the Frost King, and uncover what is stealing winter fun.', targetClearPercentage: 85, rewardCoins: 2000 },
  { id: 'm5', title: 'Krampus: Stealer of Winter Fun', district: 'Krampus Toyhouse', description: 'Chase down Krampus, recover Frostpine’s winter fun, and save the festival.', targetClearPercentage: 90, rewardCoins: 3000 },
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
  krampus: { hp: 1800, scale: 1.05, radius: 2.5, name: 'KRAMPUS • THE FUN-STEALER' },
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
  krampusRewardCoins: 3000,
  krampusSpawn: [24, -38] as const,
} as const;

export const ENEMY_SPAWNS = {
  snowmen: [[-8, 12], [9, 11], [-12, 3], [13, -8], [-9, -11], [12, -10], [-30, 13], [30, -12]] as const,
  bigfoots: [[-30, -6], [30, 7]] as const,
} as const;

export const COMBAT_CONFIG = {
  player: {
    meleeCooldown: 0.42,
    meleeSnowmanDamage: 24,
    meleeBigfootDamage: 32,
    meleeFrostKingDamage: 80,
    meleeKrampusDamage: 95,
    snowballCooldown: 0.26,
    snowballDamage: 45,
    snowballSpeed: 16,
    snowballVerticalVelocity: 4,
    snowballLife: 1.7,
    specialCooldown: 7,
    specialRadius: 8.5,
    specialEnemyDamage: 90,
    specialBossDamage: 160,
  },
  enemies: {
    snowman: { speed: 2.2, chaseRange: 20, attackCooldown: 1.35, damage: 4 },
    bigfoot: { speed: 1.35, chaseRange: 28, attackCooldown: 1.8, damage: 10 },
    frostKing: { speed: 0.85, chaseRange: 38, attackCooldown: 1.1, damage: 18 },
    krampus: { speed: 1.05, chaseRange: 40, attackCooldown: 1.0, damage: 20 },
  },
  projectileGravity: 8.8,
  meleeKnockback: 1,
} as const;

export const STORY_BEATS = {
  opening: 'Frostpine is under unnatural winter. Someone is controlling the storm.',
  afterFirstRescues: 'The neighbors whisper about a giant ice cube beyond the mountain.',
  afterVillage: 'The Snowmen were only foot soldiers. Something much bigger stalks the forest.',
  mountain: 'The storm has a ruler. A colossal living ice cube sleeps beyond the mountain.',
  afterFrostKing: 'The Frost King shatters, but his broken ice reveals a darker thief: Krampus, who has stolen the town’s winter fun.',
  final: 'Krampus falls. The toys, laughter, and winter fun return to Frostpine.',
} as const;
