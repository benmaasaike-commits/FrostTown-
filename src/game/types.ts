export type GameMode = 'campaign' | 'zen';

export type GameState = 'title' | 'playing' | 'paused' | 'garage' | 'victory' | 'defeat' | 'leaderboard';

export type TimeOfDay = 'morning' | 'sunset' | 'night' | 'dawn';

export type WeatherType = 'clear' | 'flurries' | 'steady' | 'blizzard';

export type DistrictId = 'village' | 'forest' | 'lake' | 'mountain' | 'domain';

export interface DistrictInfo {
  id: DistrictId;
  name: string;
  subtitle: string;
  accentColor: string;
}

export interface WeatherForecastItem {
  type: WeatherType;
  name: string;
  intensity: number;
  icon: string;
  startsInSeconds: number;
  durationSeconds: number;
  alertLevel: 'normal' | 'advisory' | 'warning' | 'severe';
  impactDescription: string;
}

export interface WeatherState {
  current: WeatherType;
  intensity: number; // 0.0 to 1.0
  name: string;
  icon: string;
  durationLeft: number; // seconds
  totalDuration: number;
  nextWeather: WeatherType;
  forecast: WeatherForecastItem[];
}

export interface VehicleUpgrades {
  plowWidth: number; // Level 1-4: 1.8m to 3.8m
  enginePower: number; // Level 1-4: Top speed and acceleration
  tireTraction: number; // Level 1-3: Grip on ice and packed snow
  heatedBlade: number; // Level 0-2: Vaporizes ice, melts barriers faster
  snowChute: number; // Level 0-2: Launches snow plumes, combo extension
  gritSpreader: number; // Level 0-2: Slows down snow re-accumulation
  turboTank: number; // Level 1-3: Boost capacity and rapid refill
  // Combat & Adventure Upgrades
  hullArmor: number; // Level 1-4: Max Health (100 -> 200) & faster heal
  frostBlade: number; // Level 1-4: Plow Smash melee damage & knockback
  snowCannon: number; // Level 1-4: Snowball power & rapid fire
  cryoCore: number; // Level 1-4: Frostburst AoE/damage & Dodge thruster cooldown
}

export interface VisualCustomization {
  colorIndex: number;
  bladeDecal: 'standard' | 'hazard' | 'chrome' | 'festive';
  beaconStyle: 'amber_single' | 'blue_strobe' | 'gold_pulse';
  licensePlate: string;
}

export interface UpgradeConfig {
  id: keyof VehicleUpgrades;
  name: string;
  description: string;
  icon: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  levels: {
    title: string;
    description: string;
    statValue: string;
  }[];
}

export interface Mission {
  id: string;
  title: string;
  district: string;
  description: string;
  targetClearPercentage: number;
  bonusObjective?: string;
  rewardCoins: number;
  timeLimitSeconds?: number;
  targetBuryPoints?: number;
}

export interface FloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  scale: number;
  createdAt: number;
}

export interface LeaderboardEntry {
  id: string;
  rank?: number;
  playerName: string;
  isPlayer?: boolean;
  score: number;
  district: string;
  clearancePct: number;
  maxCombo: number;
  timeSeconds: number;
  title: string;
  date: string;
  badge: string;
}

export type ObstacleType = 'mailbox' | 'cone' | 'ice_patch';

export interface EnvironmentalObstacleData {
  id: string;
  type: ObstacleType;
  x: number;
  z: number;
  radius: number;
  name: string;
  rotY?: number;
  active: boolean;
  knocked?: boolean;
  vx?: number;
  vz?: number;
  rotVel?: number;
  tiltAngle?: number;
  isMelted?: boolean;
}

export interface StorySaveProgress {
  missionIndex: number;
  rescuedHouseIds: string[];
  clearedBarrierIds: string[];
  bigfootMinibossDefeated: boolean;
  bossDefeated: boolean; // Frost King defeated (preserved for backward compatibility)
  scroogeDefeated: boolean;
  krampusDefeated: boolean;
  whiteoutWardenDefeated: boolean;
}

export interface GameSettingsSave {
  isMuted: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
  cameraView: 'iso' | 'chase' | 'top';
  timeOfDay: TimeOfDay;
}

export interface PersistentSaveData {
  version: number;
  coins: number;
  upgrades: VehicleUpgrades;
  customization: VisualCustomization;
  story: StorySaveProgress;
  settings: GameSettingsSave;
}
