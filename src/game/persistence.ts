import { PersistentSaveData, VehicleUpgrades, VisualCustomization } from './types';

const SAVE_STORAGE_KEY = 'frostpine_save_data_v2';

export const DEFAULT_UPGRADES: VehicleUpgrades = {
  plowWidth: 1,
  enginePower: 1,
  tireTraction: 1,
  heatedBlade: 0,
  snowChute: 0,
  gritSpreader: 0,
  turboTank: 1,
  hullArmor: 1,
  frostBlade: 1,
  snowCannon: 1,
  cryoCore: 1,
};

export const DEFAULT_CUSTOMIZATION: VisualCustomization = {
  colorIndex: 0,
  bladeDecal: 'standard',
  beaconStyle: 'amber_single',
  licensePlate: 'SNOW-01',
};

export const DEFAULT_SAVE_DATA: PersistentSaveData = {
  version: 2,
  coins: 150,
  upgrades: { ...DEFAULT_UPGRADES },
  customization: { ...DEFAULT_CUSTOMIZATION },
  story: {
    missionIndex: 0,
    rescuedHouseIds: [],
    clearedBarrierIds: [],
    bigfootMinibossDefeated: false,
    bossDefeated: false,
  },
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
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return cloneDefaultSave();
    const parsed = JSON.parse(raw) as Partial<PersistentSaveData>;
    return {
      version: 2,
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : DEFAULT_SAVE_DATA.coins,
      upgrades: {
        ...DEFAULT_UPGRADES,
        ...(parsed.upgrades || {}),
      },
      customization: {
        ...DEFAULT_CUSTOMIZATION,
        ...(parsed.customization || {}),
      },
      story: {
        ...DEFAULT_SAVE_DATA.story,
        ...(parsed.story || {}),
        rescuedHouseIds: Array.isArray(parsed.story?.rescuedHouseIds) ? parsed.story.rescuedHouseIds : [],
        clearedBarrierIds: Array.isArray(parsed.story?.clearedBarrierIds) ? parsed.story.clearedBarrierIds : [],
      },
      settings: {
        ...DEFAULT_SAVE_DATA.settings,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return cloneDefaultSave();
  }
}

export function saveGameData(data: PersistentSaveData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota or private browsing fallback
  }
}

export function updateSaveData(partial: Partial<PersistentSaveData>): PersistentSaveData {
  const current = loadSaveData();
  const next: PersistentSaveData = {
    ...current,
    ...partial,
    upgrades: partial.upgrades ? { ...current.upgrades, ...partial.upgrades } : current.upgrades,
    customization: partial.customization
      ? { ...current.customization, ...partial.customization }
      : current.customization,
    story: partial.story ? { ...current.story, ...partial.story } : current.story,
    settings: partial.settings ? { ...current.settings, ...partial.settings } : current.settings,
  };
  saveGameData(next);
  return next;
}

export function resetStoryProgress(): PersistentSaveData {
  return updateSaveData({
    story: {
      missionIndex: 0,
      rescuedHouseIds: [],
      clearedBarrierIds: [],
      bigfootMinibossDefeated: false,
      bossDefeated: false,
    },
  });
}

function cloneDefaultSave(): PersistentSaveData {
  return {
    version: DEFAULT_SAVE_DATA.version,
    coins: DEFAULT_SAVE_DATA.coins,
    upgrades: { ...DEFAULT_UPGRADES },
    customization: { ...DEFAULT_CUSTOMIZATION },
    story: {
      ...DEFAULT_SAVE_DATA.story,
      rescuedHouseIds: [],
      clearedBarrierIds: [],
    },
    settings: { ...DEFAULT_SAVE_DATA.settings },
  };
}
