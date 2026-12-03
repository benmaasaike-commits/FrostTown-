import { PersistentSaveData, StorySaveProgress, VehicleUpgrades, VisualCustomization } from './types';

const SAVE_KEY = 'glee_frostpine_save_v2';
const LEGACY_SAVE_KEY = 'glee_frostpine_save_v1';

export const DEFAULT_UPGRADES: VehicleUpgrades = {
  plowWidth: 1,
  enginePower: 1,
  tireTraction: 1,
  heatedBlade: 0,
  snowChute: 0,
  gritSpreader: 0,
  turboTank: 1,
};

export const DEFAULT_CUSTOMIZATION: VisualCustomization = {
  colorIndex: 0,
  bladeDecal: 'standard',
  beaconStyle: 'amber_single',
  licensePlate: 'SNOW-01',
};

export const DEFAULT_SAVE: PersistentSaveData = {
  version: 2,
  coins: 150,
  upgrades: { ...DEFAULT_UPGRADES },
  customization: { ...DEFAULT_CUSTOMIZATION },
  story: { missionIndex: 0, rescuedHouseIds: [], frostKingDefeated: false, krampusDefeated: false },
  settings: {
    isMuted: false,
    musicEnabled: true,
    hapticsEnabled: true,
    cameraView: 'iso',
    timeOfDay: 'morning',
  },
};

export function loadSaveData(): PersistentSaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return cloneDefault();
    const parsed = JSON.parse(raw) as Partial<PersistentSaveData>;
    const parsedStory = (parsed.story || {}) as Partial<StorySaveProgress> & { bossDefeated?: boolean };
    return {
      version: 2,
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : DEFAULT_SAVE.coins,
      upgrades: { ...DEFAULT_UPGRADES, ...(parsed.upgrades || {}) },
      customization: { ...DEFAULT_CUSTOMIZATION, ...(parsed.customization || {}) },
      story: {
        ...DEFAULT_SAVE.story,
        ...(parsed.story || {}),
        frostKingDefeated: Boolean(parsedStory.frostKingDefeated ?? parsedStory.bossDefeated ?? false),
        krampusDefeated: Boolean(parsedStory.krampusDefeated ?? false),
        rescuedHouseIds: Array.isArray(parsed.story?.rescuedHouseIds) ? parsed.story.rescuedHouseIds : [],
      },
      settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return cloneDefault();
  }
}

export function updateSaveData(partial: Partial<PersistentSaveData>): PersistentSaveData {
  const current = loadSaveData();
  const next: PersistentSaveData = {
    ...current,
    ...partial,
    upgrades: partial.upgrades ? { ...current.upgrades, ...partial.upgrades } : current.upgrades,
    customization: partial.customization ? { ...current.customization, ...partial.customization } : current.customization,
    story: partial.story ? { ...current.story, ...partial.story } : current.story,
    settings: partial.settings ? { ...current.settings, ...partial.settings } : current.settings,
  };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(next));
  } catch {
    // Some private browsing modes can reject storage; the game remains playable.
  }
  return next;
}

export function resetStoryProgress(): PersistentSaveData {
  return updateSaveData({
    story: { missionIndex: 0, rescuedHouseIds: [], frostKingDefeated: false, krampusDefeated: false },
  });
}

function cloneDefault(): PersistentSaveData {
  return {
    version: DEFAULT_SAVE.version,
    coins: DEFAULT_SAVE.coins,
    upgrades: { ...DEFAULT_UPGRADES },
    customization: { ...DEFAULT_CUSTOMIZATION },
    story: { ...DEFAULT_SAVE.story, rescuedHouseIds: [] },
    settings: { ...DEFAULT_SAVE.settings },
  };
}
