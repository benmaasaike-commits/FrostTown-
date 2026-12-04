import { PersistentSaveData, StorySaveProgress, VehicleUpgrades, VisualCustomization } from './types';

export const SAVE_STORAGE_KEY = 'frostpine_save_data_v2';
const LEGACY_STORAGE_KEYS = [
  'glee_frostpine_save_v2',
  'glee_frostpine_save_v1',
  'frostpine_save_data_v1',
] as const;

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

export const DEFAULT_STORY: StorySaveProgress = {
  missionIndex: 0,
  rescuedHouseIds: [],
  clearedBarrierIds: [],
  bigfootMinibossDefeated: false,
  bossDefeated: false,
  krampusDefeated: false,
};

export const DEFAULT_SAVE_DATA: PersistentSaveData = {
  version: 2,
  coins: 150,
  upgrades: { ...DEFAULT_UPGRADES },
  customization: { ...DEFAULT_CUSTOMIZATION },
  story: { ...DEFAULT_STORY },
  settings: {
    isMuted: false,
    musicEnabled: true,
    hapticsEnabled: true,
    cameraView: 'iso',
    timeOfDay: 'morning',
  },
};

type LegacyStoryInput = Partial<StorySaveProgress> & {
  frostKingDefeated?: boolean;
};

export function migrateStoryProgress(rawStory?: LegacyStoryInput | null): StorySaveProgress {
  const s = rawStory || {};
  const frostKingDefeated = Boolean(s.bossDefeated ?? s.frostKingDefeated ?? false);
  const krampusDefeated = Boolean(s.krampusDefeated ?? false);

  let missionIndex =
    typeof s.missionIndex === 'number' && Number.isFinite(s.missionIndex)
      ? Math.max(0, Math.min(6, Math.floor(s.missionIndex)))
      : 0;

  // Backward-compatible migration:
  // Players who previously defeated the Frost King (old chapter 4 or old finale index 5)
  // immediately unlock Chapter 6 (index 5: Krampus: Stealer of Winter Fun) without losing progress.
  if (frostKingDefeated && !krampusDefeated) {
    missionIndex = 5;
  } else if (frostKingDefeated && krampusDefeated) {
    missionIndex = 6;
  }

  return {
    missionIndex,
    rescuedHouseIds: Array.isArray(s.rescuedHouseIds) ? s.rescuedHouseIds.filter((id): id is string => typeof id === 'string') : [],
    clearedBarrierIds: Array.isArray(s.clearedBarrierIds) ? s.clearedBarrierIds.filter((id): id is string => typeof id === 'string') : [],
    bigfootMinibossDefeated: Boolean(s.bigfootMinibossDefeated),
    bossDefeated: frostKingDefeated,
    krampusDefeated,
  };
}

export function loadSaveData(): PersistentSaveData {
  try {
    let raw = localStorage.getItem(SAVE_STORAGE_KEY);
    let migratedFromLegacy = false;

    if (!raw) {
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        const candidate = localStorage.getItem(legacyKey);
        if (candidate) {
          raw = candidate;
          migratedFromLegacy = true;
          break;
        }
      }
    }

    if (!raw) return cloneDefaultSave();

    const parsed = JSON.parse(raw) as Partial<PersistentSaveData> & { story?: LegacyStoryInput };
    const migrated: PersistentSaveData = {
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
      story: migrateStoryProgress(parsed.story),
      settings: {
        ...DEFAULT_SAVE_DATA.settings,
        ...(parsed.settings || {}),
      },
    };

    // Persist migrated payload cleanly to the canonical save key
    const needsPersist =
      migratedFromLegacy ||
      (migrated.story.bossDefeated && !migrated.story.krampusDefeated && parsed.story?.missionIndex !== 5) ||
      typeof parsed.story?.krampusDefeated !== 'boolean';
    if (needsPersist) {
      saveGameData(migrated);
    }

    return migrated;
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
    story: partial.story ? migrateStoryProgress({ ...current.story, ...partial.story }) : current.story,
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
      krampusDefeated: false,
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
      ...DEFAULT_STORY,
      rescuedHouseIds: [],
      clearedBarrierIds: [],
    },
    settings: { ...DEFAULT_SAVE_DATA.settings },
  };
}
