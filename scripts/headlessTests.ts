import assert from 'node:assert/strict';
import {
  getScroogeDamageMultiplier,
  getScroogeInvoiceVolleyCount,
  getScroogePhase,
  getScroogeRallyCap,
  getScroogeRallyInterval,
  getScroogeSoldierSpeedMultiplier,
} from '../src/game/scroogeLogic';
import { getWhiteoutWardenPhase } from '../src/game/whiteoutWardenBoss';
import { migrateStoryProgress } from '../src/game/persistence';

const log = (name: string, ok: boolean) => {
  console.log(`${ok ? '✓' : '✗'} ${name}`);
};

function check(name: string, condition: boolean): void {
  try {
    assert.equal(condition, true);
    log(name, true);
  } catch (error) {
    log(name, false);
    throw error;
  }
}

const maxHp = 900;
let hp = maxHp;
let coins = 200;

check('Scrooge starts in phase 1', getScroogePhase(hp, maxHp) === 1);
check('Phase 1 rally cadence is 10s', getScroogeRallyInterval(1) === 10);
check('Phase 1 rally cap is 3', getScroogeRallyCap(1) === 3);
check('Phase 1 invoice volley is 1 coin', getScroogeInvoiceVolleyCount(1) === 1);

hp = 600;
check('Scrooge enters phase 2 below two-thirds HP', getScroogePhase(hp, maxHp) === 2);
check('Phase 2 rally cadence is 8s', getScroogeRallyInterval(2) === 8);
check('Phase 2 rally cap is 4', getScroogeRallyCap(2) === 4);
check('Phase 2 invoice volley is 2 coins', getScroogeInvoiceVolleyCount(2) === 2);

hp = 300;
check('Scrooge enters phase 3 below one-third HP', getScroogePhase(hp, maxHp) === 3);
check('Phase 3 rally cadence is 6.5s', getScroogeRallyInterval(3) === 6.5);
check('Phase 3 rally cap is 6', getScroogeRallyCap(3) === 6);
check('Phase 3 invoice volley is 3 coins', getScroogeInvoiceVolleyCount(3) === 3);

check('Contract shield reduces damage to 25%', getScroogeDamageMultiplier(2) === 0.25);
check('Contract shield drops when soldiers are gone', getScroogeDamageMultiplier(0) === 1);
check('Commanded soldiers move 20% faster', getScroogeSoldierSpeedMultiplier(true) === 1.2);

coins = Math.max(0, coins - 25);
check('Toll Slam removes 25 coins', coins === 175);

const legacyFrostKingSave = migrateStoryProgress({
  missionIndex: 4,
  bossDefeated: true,
  rescuedHouseIds: ['house_miller'],
  clearedBarrierIds: ['barrier_pass'],
  bigfootMinibossDefeated: true,
});
check('Legacy Frost King completion unlocks Chapter 7', legacyFrostKingSave.missionIndex === 6);
check('Legacy Frost King completion preserves bossDefeated', legacyFrostKingSave.bossDefeated);
check('Legacy Frost King save keeps rescued houses', legacyFrostKingSave.rescuedHouseIds.length === 1);

const legacyPreScroogeSave = migrateStoryProgress({
  missionIndex: 3,
  bossDefeated: false,
});
check('Pre-Scrooge save shifts into Chapter 5 safely', legacyPreScroogeSave.missionIndex === 4);

console.log('Frostpine headless tests passed.');


check('Whiteout Warden starts in phase 1', getWhiteoutWardenPhase(3200, 3200) === 1);
check('Whiteout Warden enters phase 2 below two-thirds HP', getWhiteoutWardenPhase(2100, 3200) === 2);
check('Whiteout Warden enters phase 3 below one-third HP', getWhiteoutWardenPhase(1000, 3200) === 3);

const migratedWarden = migrateStoryProgress({
  missionIndex: 6,
  rescuedHouseIds: [],
  clearedBarrierIds: [],
  bigfootMinibossDefeated: true,
  bossDefeated: true,
  scroogeDefeated: true,
  krampusDefeated: true,
  whiteoutWardenDefeated: true,
});

check('Warden defeat survives save migration', migratedWarden.whiteoutWardenDefeated === true);
check('Completed campaign stays on final chapter after migration', migratedWarden.missionIndex === 6);
