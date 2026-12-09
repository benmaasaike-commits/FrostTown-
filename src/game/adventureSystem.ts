import * as THREE from 'three';
import { soundManager } from '../audio/synthAudio';
import { CareerManager } from './achievements';
import { updateChallengeProgress } from './dailyChallenges';
import { haptics } from './haptics';
import { loadSaveData, migrateStoryProgress, updateSaveData } from './persistence';
import {
  KRAMPUS_CONFIG,
  createKrampusMesh,
  createKrampusToyhouseLair,
  updateKrampusAI,
} from './krampusBoss';
import {
  SCROOGE_CONFIG,
  createScroogeMesh,
  createScroogeTollPlaza,
  updateScroogeAI,
} from './scroogeBoss';
import {
  WHITEOUT_WARDEN_CONFIG,
  createWhiteoutWardenMesh,
  createWhiteoutWardenSanctum,
  updateWhiteoutWardenAI,
} from './whiteoutWardenBoss';
import { getScroogeSoldierSpeedMultiplier } from './scroogeLogic';
import {
  createBigfootFootprint,
  createCozyCottage,
  createFrozenDoorSeal,
  createIceMonolith,
  createRescuedVillager,
  createSnowBarrier,
  createSupplyCrate,
} from './proceduralModels';
import { GameMode, VehicleUpgrades } from './types';

export type EnemyTier =
  | 'snowman_basic'
  | 'snowman_fast'
  | 'snowman_ranged'
  | 'snowman_shield'
  | 'snowman_captain'
  | 'bigfoot'
  | 'bigfoot_miniboss'
  | 'frostKing'
  | 'scrooge'
  | 'krampus'

  | 'whiteoutWarden';

interface Enemy {
  id: string;
  kind: EnemyTier;
  name: string;
  mesh: THREE.Group;
  bodyMaterials: THREE.MeshStandardMaterial[];
  baseEmissiveColors: number[];
  x: number;
  z: number;
  vx: number;
  vz: number;
  health: number;
  maxHealth: number;
  radius: number;
  attackCooldown: number;
  specialCooldown: number;
  telegraphTimer: number;
  rallyTimer: number;
  hitCooldown: number;
  hitFlash: number;
  stun: number;
  wanderPhase: number;
  spawnX: number;
  spawnZ: number;
  dead: boolean;
  commandedBy?: 'scrooge';
  shieldBubble?: THREE.Mesh;
  orbitCoins?: THREE.Group;
  crackMeshes?: THREE.Mesh[];
  coreMesh?: THREE.Mesh;
  satellites?: THREE.Group;
  bellMesh?: THREE.Mesh;
  sackGroup?: THREE.Group;
}

interface PooledProjectile {
  active: boolean;
  fromPlayer: boolean;
  kind: 'snowball' | 'ice_shard' | 'toy_ember' | 'scrooge_coin';
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  damage: number;
}

interface PooledRingVfx {
  active: boolean;
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  color: number;
  damagePlayerOnEnd?: number;
  x: number;
  z: number;
}

interface PooledSlashVfx {
  active: boolean;
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

export interface RescueHouse {
  id: string;
  mesh: THREE.Group;
  sealMesh: THREE.Group;
  x: number;
  z: number;
  rescued: boolean;
  name: string;
  npcDialogue: string;
  district: string;
}

export interface SnowBarrierItem {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  radius: number;
  health: number;
  maxHealth: number;
  broken: boolean;
  label: string;
}

export interface SupplyCrateItem {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  broken: boolean;
  hasHeal: boolean;
}

export interface NearbyActionPrompt {
  type: 'rescue' | 'barrier' | 'crate' | 'awaken_boss' | 'awaken_scrooge' | 'awaken_krampus' | 'awaken_whiteout';
  label: string;
  sublabel: string;
}

export interface AdventureState {
  mode: GameMode;
  missionIndex: number;
  missionTitle: string;
  objective: string;
  storyBeat: string;
  dialogueToast: string | null;
  defeatedSnowmen: number;
  defeatedBigfoots: number;
  minibossDefeated: boolean;
  rescuedNeighbors: number;
  totalNeighbors: number;
  enemiesAlive: number;
  bossVisible: boolean;
  bossKind: 'frostKing' | 'scrooge' | 'krampus' | 'whiteoutWarden' | null;
  bossName: string;
  bossShieldActive: boolean;
  scroogeSoldiersAlive: number;
  bossPhase: number;
  bossHealth: number;
  bossMaxHealth: number;
  bossDefeated: boolean;
  scroogeDefeated: boolean;
  krampusDefeated: boolean;

  whiteoutWardenDefeated: boolean;
  playerHealth: number;
  playerMaxHealth: number;
  attackCooldownPct: number;
  snowballCooldownPct: number;
  specialCooldownPct: number;
  dodgeCooldownPct: number;
  nearbyAction: NearbyActionPrompt | null;
}

export interface AdventureCallbacks {
  getPlayer: () => { x: number; z: number; angle: number };
  getUpgrades: () => VehicleUpgrades;
  onFloat: (text: string, color?: string, scale?: number) => void;
  onReward: (coins: number) => void;
  onBurst: (x: number, y: number, z: number, r: number, g: number, b: number, count?: number, speed?: number) => void;
  onShake: (amount: number, hitstop?: number) => void;
  onDodgeDash: (vx: number, vz: number) => void;
  onMissionComplete: (index: number) => void;
  onFrostKingDefeated?: () => void;
  onBossDefeated: () => void;
  onOptionalBossDefeated?: (name: string) => void;
  onPlayerDefeated: () => void;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const SHARED_RING_GEOM = new THREE.RingGeometry(0.85, 1.0, 28);
SHARED_RING_GEOM.rotateX(-Math.PI / 2);
const SHARED_SLASH_GEOM = new THREE.BoxGeometry(2.4, 0.22, 0.55);
const SHARED_SNOWBALL_GEOM = new THREE.IcosahedronGeometry(0.32, 1);
const SHARED_ICESHARD_GEOM = new THREE.OctahedronGeometry(0.42, 0);
const SHARED_COIN_GEOM = new THREE.CylinderGeometry(0.18, 0.18, 0.05, 10);

function collectMeshesAndMaterials(root: THREE.Group): {
  materials: THREE.MeshStandardMaterial[];
  baseEmissive: number[];
} {
  const materials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: number[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
      materials.push(obj.material);
      baseEmissive.push(obj.material.emissive ? obj.material.emissive.getHex() : 0x000000);
    }
  });
  return { materials, baseEmissive };
}

function makeSnowmanVariant(kind: EnemyTier): THREE.Group {
  const g = new THREE.Group();
  const snowColor =
    kind === 'snowman_fast'
      ? 0xe0f2fe
      : kind === 'snowman_captain'
      ? 0xfef9c3
      : 0xf8fafc;
  const white = new THREE.MeshStandardMaterial({ color: snowColor, roughness: 0.9 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: kind === 'snowman_captain' ? 0xef4444 : 0x1e293b,
    emissive: kind === 'snowman_captain' ? 0xdc2626 : 0x000000,
    emissiveIntensity: kind === 'snowman_captain' ? 0.6 : 0,
    roughness: 0.5,
  });
  const carrot = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.8 });
  const hatColor =
    kind === 'snowman_ranged'
      ? 0x0284c7
      : kind === 'snowman_captain'
      ? 0xb45309
      : kind === 'snowman_fast'
      ? 0x0f766e
      : 0x0f172a;
  const hat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), white);
  body.position.y = 0.68;
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), white);
  chest.position.y = 1.4;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), white);
  head.position.y = 2.0;

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), eyeMat);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.14, 2.05, 0.34);
  eyeR.position.set(0.14, 2.05, 0.34);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 6), carrot);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.98, 0.4);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10), hat);
  brim.position.y = 2.36;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.4, 10), hat);
  crown.position.y = 2.58;

  g.add(body, chest, head, eyeL, eyeR, nose, brim, crown);

  // Scarf on fast/ranged/captain
  if (kind !== 'snowman_basic') {
    const scarfColor = kind === 'snowman_fast' ? 0x14b8a6 : kind === 'snowman_ranged' ? 0x38bdf8 : 0xdc2626;
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.09, 6, 12),
      new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.75 })
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.72;
    g.add(scarf);
  }

  // Ice Shield on Shield Snowman
  if (kind === 'snowman_shield') {
    const shield = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.25, 0.16),
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        transparent: true,
        opacity: 0.85,
      })
    );
    shield.position.set(0, 1.25, 0.75);
    g.add(shield);
  }

  // Golden crown crest for Captain
  if (kind === 'snowman_captain') {
    const crest = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.5 })
    );
    crest.position.y = 2.92;
    g.add(crest);
  }

  const armMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 1 });
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.82, 5), armMat);
    arm.rotation.z = side * 1.05;
    arm.position.set(side * 0.6, 1.32, 0);
    g.add(arm);
  }
  return g;
}

function makeBigfootVariant(isMiniboss: boolean): THREE.Group {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({
    color: isMiniboss ? 0x1e293b : 0x475569,
    roughness: 0.95,
  });
  const belly = new THREE.MeshStandardMaterial({
    color: isMiniboss ? 0x64748b : 0x94a3b8,
    roughness: 0.92,
  });
  const ice = new THREE.MeshStandardMaterial({
    color: isMiniboss ? 0x38bdf8 : 0x7dd3fc,
    emissive: isMiniboss ? 0x0284c7 : 0x0ea5e9,
    emissiveIntensity: isMiniboss ? 0.55 : 0.3,
  });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), fur);
  torso.scale.set(1.05, 1.25, 0.8);
  torso.position.y = 1.25;
  const bellyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.63, 10, 8), belly);
  bellyMesh.scale.z = 0.48;
  bellyMesh.position.set(0, 1.25, 0.72);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), fur);
  head.position.y = 2.55;
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.2), ice);
  brow.position.set(0, 2.65, 0.58);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.15, 4, 6), fur);
    arm.rotation.z = side * 0.35;
    arm.position.set(side * 0.95, 1.35, 0.05);
    g.add(arm);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), fur);
    foot.scale.set(1.35, 0.55, 1.55);
    foot.position.set(side * 0.48, 0.35, 0.35);
    g.add(foot);
  }

  if (isMiniboss) {
    // Ice shoulder spikes for Gorg the Abominable Brute
    for (const side of [-1, 1]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 5), ice);
      spike.position.set(side * 0.95, 2.25, 0);
      spike.rotation.z = -side * 0.45;
      g.add(spike);
    }
  }

  g.add(torso, bellyMesh, head, brow);
  return g;
}

function makeFrostKingGroup(): {
  group: THREE.Group;
  core: THREE.Mesh;
  satellites: THREE.Group;
  cracks: THREE.Mesh[];
} {
  const group = new THREE.Group();

  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x8be4ff,
    roughness: 0.14,
    metalness: 0.28,
    emissive: 0x0284c7,
    emissiveIntensity: 0.4,
    transparent: true,
    opacity: 0.84,
  });
  const darkIce = new THREE.MeshStandardMaterial({
    color: 0x0c4a6e,
    roughness: 0.2,
    metalness: 0.45,
    emissive: 0x0369a1,
    emissiveIntensity: 0.55,
  });
  const eyeGlow = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.8,
    roughness: 0.1,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });

  // Gigantic Living Ice Cube body
  const cube = new THREE.Mesh(new THREE.BoxGeometry(6.0, 6.0, 6.0), iceMat);
  cube.position.y = 3.4;
  cube.castShadow = true;

  // Inner glowing Frost Heart visible inside translucent cube
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), coreMat);
  core.position.y = 3.4;

  // Angry crystalline eyes on front face
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.25), eyeGlow);
  eyeL.position.set(-1.15, 4.1, 2.95);
  eyeL.rotation.z = -0.18;
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.25), eyeGlow);
  eyeR.position.set(1.15, 4.1, 2.95);
  eyeR.rotation.z = 0.18;

  // Jagged Crown sitting atop the giant Ice Cube
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.1, 0.65, 6), darkIce);
  crownBase.position.y = 6.75;
  group.add(crownBase);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.5, 5), darkIce);
    spike.position.set(Math.cos(a) * 1.65, 7.6, Math.sin(a) * 1.65);
    group.add(spike);
  }

  // Orbiting ice shard satellites
  const satellites = new THREE.Group();
  satellites.position.y = 3.4;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), darkIce);
    shard.position.set(Math.cos(a) * 4.8, 0, Math.sin(a) * 4.8);
    satellites.add(shard);
  }

  // Glowing crack strips revealed in Phase 3 & Phase 4
  const crackMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 1.5,
  });
  const cracks: THREE.Mesh[] = [];
  const crackSpecs = [
    { pos: [0, 3.4, 3.04], rot: [0, 0, 0.65] },
    { pos: [0, 3.4, -3.04], rot: [0, 0, -0.55] },
    { pos: [3.04, 3.4, 0], rot: [0, Math.PI / 2, 0.45] },
    { pos: [-3.04, 3.4, 0], rot: [0, Math.PI / 2, -0.7] },
  ];
  for (const spec of crackSpecs) {
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, 0.08), crackMat);
    crack.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    crack.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
    crack.visible = false;
    cracks.push(crack);
    group.add(crack);
  }

  group.add(cube, core, eyeL, eyeR, satellites);
  return { group, core, satellites, cracks };
}

export class AdventureSystem {
  public readonly state: AdventureState = {
    mode: 'campaign',
    missionIndex: 0,
    missionTitle: 'The Frozen Village',
    objective: 'Rescue 2 neighbors and defeat 5 Snowmen.',
    storyBeat: 'Frostpine is trapped in unnatural winter. Clear the square and rescue trapped neighbors!',
    dialogueToast: null,
    defeatedSnowmen: 0,
    defeatedBigfoots: 0,
    minibossDefeated: false,
    rescuedNeighbors: 0,
    totalNeighbors: 6,
    enemiesAlive: 0,
    bossVisible: false,
    bossKind: null,
    bossName: 'THE FROST KING',
    bossPhase: 1,
    bossHealth: 0,
    bossMaxHealth: 0,
    bossDefeated: false,
    scroogeDefeated: false,
    krampusDefeated: false,
    whiteoutWardenDefeated: false,
    bossShieldActive: false,
    scroogeSoldiersAlive: 0,
    playerHealth: 100,
    playerMaxHealth: 100,
    attackCooldownPct: 0,
    snowballCooldownPct: 0,
    specialCooldownPct: 0,
    dodgeCooldownPct: 0,
    nearbyAction: null,
  };

  private scene: THREE.Scene;
  private cb: AdventureCallbacks;

  private enemies: Enemy[] = [];
  private houses: RescueHouse[] = [];
  private barriers: SnowBarrierItem[] = [];
  private crates: SupplyCrateItem[] = [];
  private worldDecor: THREE.Object3D[] = [];
  private rescuedVillagers: THREE.Group[] = [];

  // Pooled projectiles & VFX (zero per-tap Geometry/Material alloc)
  private projectilePool: PooledProjectile[] = [];
  private ringPool: PooledRingVfx[] = [];
  private slashPool: PooledSlashVfx[] = [];

  private attackCooldown = 0;
  private snowballCooldown = 0;
  private specialCooldown = 0;
  private dodgeCooldown = 0;
  private invulnTimer = 0;
  private playerHitCooldown = 0;
  private storyToastTimer = 0;
  private zenRespawnTimer = 0;
  private kingSpawned = false;
  private krampusSpawned = false;
  private scroogeSpawned = false;

  private whiteoutWardenSpawned = false;
  private minibossSpawned = false;
  private nextEnemyId = 0;
  private worldBounds = 86;

  constructor(scene: THREE.Scene, callbacks: AdventureCallbacks, mode: GameMode = 'campaign') {
    this.scene = scene;
    this.cb = callbacks;
    this.state.mode = mode;

    this.initPools();
    this.buildWorldInteractables();
    this.restoreSavedProgress();
    this.syncMaxHealth();
    this.spawnInitialWaves();
  }

  private initPools() {
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
      const mesh = new THREE.Mesh(SHARED_SNOWBALL_GEOM, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectilePool.push({
        active: false,
        fromPlayer: true,
        kind: 'snowball',
        mesh,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        damage: 0,
      });
    }

    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(SHARED_RING_GEOM, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.ringPool.push({
        active: false,
        mesh,
        life: 0,
        maxLife: 0.5,
        startScale: 1,
        endScale: 6,
        color: 0x67e8f9,
        x: 0,
        z: 0,
      });
    }

    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(SHARED_SLASH_GEOM, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.slashPool.push({ active: false, mesh, life: 0, maxLife: 0.14 });
    }
  }

  private buildWorldInteractables() {
    // 1. Six Rescue Locations spread across Frostpine districts
    const houseDefs = [
      {
        id: 'house_miller',
        x: -18,
        z: 18,
        rot: 0,
        name: 'Miller Family',
        district: 'Frostpine Village',
        dialogue: 'Thank goodness! Snowmen surrounded our porch since dawn!',
      },
      {
        id: 'house_bakery',
        x: 19,
        z: 17,
        rot: 0,
        name: 'Martha’s Bakery',
        district: 'Frostpine Village',
        dialogue: 'Bless you! Take these warm cinnamon supplies for the road!',
      },
      {
        id: 'house_school',
        x: 0,
        z: 36,
        rot: Math.PI,
        name: 'Frostpine Schoolhouse',
        district: 'Frostpine Village',
        dialogue: 'Everyone inside is safe! We saw giant shapes heading east into the pines!',
      },
      {
        id: 'house_angler',
        x: -44,
        z: 14,
        rot: Math.PI / 4,
        name: 'Lakeside Angler Cabin',
        district: 'Frozen Lake',
        dialogue: 'The lake froze solid overnight — a roaring storm sweeps down from the north!',
      },
      {
        id: 'house_ranger',
        x: 56,
        z: 14,
        rot: -Math.PI / 3,
        name: 'Ranger Higgins Post',
        district: 'Pine Forest',
        dialogue: 'Those giant footprints lead north! An Abominable Brute guards the mountain pass!',
      },
      {
        id: 'house_hermit',
        x: -22,
        z: -42,
        rot: Math.PI / 6,
        name: 'Mountain Hermit Lodge',
        district: 'Abominable Mountain',
        dialogue: 'Beyond the crystal barrier lies the Frost King — a living cube of ancient ice!',
      },
    ];

    houseDefs.forEach((d, idx) => {
      const mesh = createCozyCottage(idx % 3);
      mesh.position.set(d.x, 0, d.z);
      mesh.rotation.y = d.rot;
      this.scene.add(mesh);

      const sealMesh = createFrozenDoorSeal();
      const fx = Math.sin(d.rot);
      const fz = Math.cos(d.rot);
      sealMesh.position.set(d.x + fx * 2.5, 0, d.z + fz * 2.5);
      sealMesh.rotation.y = d.rot;
      this.scene.add(sealMesh);

      this.houses.push({
        id: d.id,
        mesh,
        sealMesh,
        x: d.x,
        z: d.z,
        rescued: false,
        name: d.name,
        npcDialogue: d.dialogue,
        district: d.district,
      });
    });

    // 2. Breakable Snow Barriers guarding Mountain Pass & Frost King Domain
    const barrierDefs = [
      { id: 'barrier_pass', x: 0, z: -32, label: 'Mountain Pass Ice Barrier', hp: 90 },
      { id: 'barrier_domain', x: 0, z: -56, label: 'Frost King Gate Barrier', hp: 130 },
    ];
    barrierDefs.forEach((b) => {
      const mesh = createSnowBarrier(8.0);
      mesh.position.set(b.x, 0, b.z);
      this.scene.add(mesh);
      this.barriers.push({
        id: b.id,
        mesh,
        x: b.x,
        z: b.z,
        radius: 3.6,
        health: b.hp,
        maxHealth: b.hp,
        broken: false,
        label: b.label,
      });
    });

    // 3. Scrooge's toll plaza on the mountain road
    const scroogePlaza = createScroogeTollPlaza();
    scroogePlaza.position.set(SCROOGE_CONFIG.plazaX, 0, SCROOGE_CONFIG.plazaZ);
    this.scene.add(scroogePlaza);
    this.worldDecor.push(scroogePlaza);

    // 4. Breakable Supply Crates across all districts
    const crateCoords: Array<{ x: number; z: number; heal: boolean }> = [
      { x: 10, z: 8, heal: false },
      { x: -12, z: -8, heal: true },
      { x: 42, z: 6, heal: false },
      { x: 64, z: -12, heal: true },
      { x: -50, z: -16, heal: false },
      { x: -64, z: 6, heal: true },
      { x: 12, z: -38, heal: true },
      { x: -14, z: -48, heal: false },
      { x: 16, z: -72, heal: true },
      { x: -16, z: -72, heal: true },
    ];
    crateCoords.forEach((c, idx) => {
      const mesh = createSupplyCrate();
      mesh.position.set(c.x, 0, c.z);
      this.scene.add(mesh);
      this.crates.push({
        id: `crate_${idx}`,
        mesh,
        x: c.x,
        z: c.z,
        broken: false,
        hasHeal: c.heal,
      });
    });

    // 4. Giant Bigfoot Footprint Clue Trail through Pine Forest toward Abominable Mountain
    const footprintPath = [
      [34, 2],
      [41, 6],
      [48, 10],
      [54, 12],
      [58, 4],
      [55, -8],
      [44, -18],
      [26, -26],
      [10, -34],
    ];
    footprintPath.forEach(([fx, fz], idx) => {
      const fp = createBigfootFootprint();
      fp.position.set(fx + (idx % 2 === 0 ? -0.6 : 0.6), 0.01, fz);
      fp.rotation.y = idx < 4 ? 0.9 : -0.6;
      this.scene.add(fp);
      this.worldDecor.push(fp);
    });

    // 5. Frost King's Domain Ice Throne Arena Monoliths (around 0, -74)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (Math.abs(Math.sin(a) - 1) < 0.25 && Math.abs(Math.cos(a)) < 0.35) continue; // Keep south entrance clear
      const mx = Math.cos(a) * 20;
      const mz = -74 + Math.sin(a) * 18;
      const mono = createIceMonolith(5.5 + (i % 3) * 1.4);
      mono.position.set(mx, 0, mz);
      this.scene.add(mono);
      this.worldDecor.push(mono);
    }

    // 6. Krampus Toyhouse Lair (Northeast ridge overlooking Frost King's Domain)
    const lair = createKrampusToyhouseLair();
    lair.position.set(KRAMPUS_CONFIG.lairX, 0, KRAMPUS_CONFIG.lairZ);
    lair.rotation.y = -Math.PI * 0.25;
    this.scene.add(lair);
    this.worldDecor.push(lair);

    const wardenSanctum = createWhiteoutWardenSanctum();
    wardenSanctum.position.set(
      WHITEOUT_WARDEN_CONFIG.sanctumX,
      0,
      WHITEOUT_WARDEN_CONFIG.sanctumZ
    );
    this.scene.add(wardenSanctum);
    this.worldDecor.push(wardenSanctum);
  }

  private restoreSavedProgress() {
    if (this.state.mode !== 'campaign') return;
    const saved = migrateStoryProgress(loadSaveData().story);

    for (const h of this.houses) {
      if (saved.rescuedHouseIds.includes(h.id)) {
        this.markHouseRescuedVisual(h);
        this.state.rescuedNeighbors++;
      }
    }
    for (const b of this.barriers) {
      if (saved.clearedBarrierIds.includes(b.id)) {
        b.broken = true;
        b.mesh.visible = false;
      }
    }
    this.state.minibossDefeated = Boolean(saved.bigfootMinibossDefeated);
    this.state.bossDefeated = Boolean(saved.bossDefeated);
    this.state.scroogeDefeated = Boolean(saved.scroogeDefeated);
    this.state.krampusDefeated = Boolean(saved.krampusDefeated);

    this.state.whiteoutWardenDefeated = Boolean(saved.whiteoutWardenDefeated);

    if (saved.missionIndex > 0) {
      this.applyMissionText(clamp(saved.missionIndex, 0, 6));
    }

    // Returning players who already defeated the Frost King unlock & face Krampus directly
    if (this.state.bossDefeated && !this.state.krampusDefeated) {
      this.applyMissionText(6);
      this.krampusSpawned = true;
      this.spawnEnemy('krampus', KRAMPUS_CONFIG.spawnX, KRAMPUS_CONFIG.spawnZ);
    }
  }

  private markHouseRescuedVisual(house: RescueHouse) {
    house.rescued = true;
    house.sealMesh.visible = false;
    house.mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        if (obj.material.emissiveIntensity > 1) {
          obj.material.emissive = new THREE.Color(0xfbbf24);
        }
      }
    });

    // Spawn a rescued villager celebrating safely in Frostpine Square
    const idx = this.rescuedVillagers.length;
    const npc = createRescuedVillager(idx);
    const angle = (idx / 6) * Math.PI * 2;
    npc.position.set(Math.cos(angle) * 4.8, 0, Math.sin(angle) * 4.8);
    npc.lookAt(0, 0, 0);
    this.scene.add(npc);
    this.rescuedVillagers.push(npc);
  }

  private spawnInitialWaves() {
    // Frostpine Village patrols
    this.spawnEnemy('snowman_basic', -10, 12);
    this.spawnEnemy('snowman_basic', 10, 12);
    this.spawnEnemy('snowman_fast', -13, -6);
    this.spawnEnemy('snowman_ranged', 13, -8);
    this.spawnEnemy('snowman_shield', 2, 26);

    // Frozen Lake patrols (West)
    this.spawnEnemy('snowman_fast', -42, 8);
    this.spawnEnemy('snowman_ranged', -54, -14);
    this.spawnEnemy('bigfoot', -62, 2);

    // Pine Forest patrols (East)
    this.spawnEnemy('snowman_basic', 42, 10);
    this.spawnEnemy('snowman_shield', 52, 16);
    this.spawnEnemy('snowman_captain', 60, -8);
    this.spawnEnemy('bigfoot', 48, -12);

    // Abominable Mountain patrols (North)
    this.spawnEnemy('snowman_ranged', -14, -40);
    this.spawnEnemy('snowman_captain', 12, -42);

    if (!this.state.minibossDefeated && !this.minibossSpawned) {
      this.minibossSpawned = true;
      this.spawnEnemy('bigfoot_miniboss', 0, -45);
    }

    if (this.state.mode === 'zen' && !this.state.bossDefeated && !this.kingSpawned) {
      // Allow boss encounter on demand in Domain in Free Roam too
    }
  }

  public spawnEnemy(kind: EnemyTier, x: number, z: number, commandedBy?: 'scrooge'): Enemy {
    let mesh: THREE.Group;
    let cracks: THREE.Mesh[] | undefined;
    let coreMesh: THREE.Mesh | undefined;
    let satellites: THREE.Group | undefined;
    let bellMesh: THREE.Mesh | undefined;
    let sackGroup: THREE.Group | undefined;
    let shieldBubble: THREE.Mesh | undefined;
    let orbitCoins: THREE.Group | undefined;

    if (kind === 'frostKing') {
      const built = makeFrostKingGroup();
      mesh = built.group;
      cracks = built.cracks;
      coreMesh = built.core;
      satellites = built.satellites;
    } else if (kind === 'scrooge') {
      const built = createScroogeMesh();
      mesh = built.group;
      shieldBubble = built.shieldBubble;
      orbitCoins = built.orbitCoins;
    } else if (kind === 'krampus') {
      const built = createKrampusMesh();
      mesh = built.group;
      bellMesh = built.bell;
      sackGroup = built.sack;
    } else if (kind === 'whiteoutWarden') {
      mesh = createWhiteoutWardenMesh();
    } else if (kind === 'bigfoot' || kind === 'bigfoot_miniboss') {
      mesh = makeBigfootVariant(kind === 'bigfoot_miniboss');
    } else {
      mesh = makeSnowmanVariant(kind);
    }

    const stats: Record<EnemyTier, { hp: number; scale: number; radius: number; name: string }> = {
      snowman_basic: { hp: 40, scale: 0.9, radius: 0.9, name: 'Snowman Soldier' },
      snowman_fast: { hp: 32, scale: 0.85, radius: 0.85, name: 'Frost Scout' },
      snowman_ranged: { hp: 42, scale: 0.92, radius: 0.9, name: 'Snowball Thrower' },
      snowman_shield: { hp: 70, scale: 1.0, radius: 1.0, name: 'Ice-Shield Guard' },
      snowman_captain: { hp: 105, scale: 1.18, radius: 1.15, name: 'Snowman Captain' },
      bigfoot: { hp: 220, scale: 1.05, radius: 1.45, name: 'Abominable Bigfoot' },
      bigfoot_miniboss: { hp: 520, scale: 1.38, radius: 1.85, name: 'Gorg the Abominable Brute' },
      frostKing: { hp: 2200, scale: 1.0, radius: 3.4, name: 'THE FROST KING' },
      scrooge: { hp: SCROOGE_CONFIG.hp, scale: 1.0, radius: SCROOGE_CONFIG.radius, name: SCROOGE_CONFIG.name },
      krampus: {
        hp: KRAMPUS_CONFIG.hp,
        scale: KRAMPUS_CONFIG.scale,
        radius: KRAMPUS_CONFIG.radius,
        name: KRAMPUS_CONFIG.name,
      },
      whiteoutWarden: {
        hp: WHITEOUT_WARDEN_CONFIG.hp,
        scale: WHITEOUT_WARDEN_CONFIG.scale,
        radius: WHITEOUT_WARDEN_CONFIG.radius,
        name: WHITEOUT_WARDEN_CONFIG.name,
      },
    };

    const st = stats[kind];
    mesh.scale.setScalar(st.scale);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    const { materials, baseEmissive } = collectMeshesAndMaterials(mesh);

    const enemy: Enemy = {
      id: `enemy_${this.nextEnemyId++}`,
      kind,
      name: st.name,
      mesh,
      bodyMaterials: materials,
      baseEmissiveColors: baseEmissive,
      x,
      z,
      vx: 0,
      vz: 0,
      health: st.hp,
      maxHealth: st.hp,
      radius: st.radius,
      attackCooldown: 0.4 + Math.random() * 0.8,
      specialCooldown: 3.0 + Math.random() * 1.5,
      telegraphTimer: 0,
      rallyTimer: kind === 'scrooge' ? 10.0 : 5.0,
      hitCooldown: 0,
      hitFlash: 0,
      stun: 0,
      wanderPhase: Math.random() * Math.PI * 2,
      spawnX: x,
      spawnZ: z,
      dead: false,
      commandedBy,
      shieldBubble,
      orbitCoins,
      crackMeshes: cracks,
      coreMesh,
      satellites,
      bellMesh,
      sackGroup,
    };

    this.enemies.push(enemy);

    if (kind === 'frostKing') {
      this.state.bossVisible = true;
      this.state.bossKind = 'frostKing';
      this.state.bossName = 'THE FROST KING — Living Cube of Eternal Ice';
      this.state.bossPhase = 1;
      this.state.bossHealth = st.hp;
      this.state.bossMaxHealth = st.hp;
      this.state.storyBeat = 'The colossal Frost King rises! Dodge his ice slams and shatter the cube!';
      soundManager.playBossRoar();
      haptics.bossPhase();
    } else if (kind === 'scrooge') {
      this.state.bossVisible = true;
      this.state.bossKind = 'scrooge';
      this.state.bossName = SCROOGE_CONFIG.name;
      this.state.bossPhase = 1;
      this.state.bossHealth = st.hp;
      this.state.bossMaxHealth = st.hp;
      this.state.bossShieldActive = this.countCommandedScroogeSoldiers() > 0;
      this.state.scroogeSoldiersAlive = this.countCommandedScroogeSoldiers();
      this.state.storyBeat = 'Scrooge guards the mountain road and demands 500 coins per flake!';
      soundManager.playBossRoar();
      haptics.bossPhase();
    } else if (kind === 'krampus') {
      this.state.bossVisible = true;
      this.state.bossKind = 'krampus';
      this.state.bossName = KRAMPUS_CONFIG.name;
      this.state.bossPhase = 1;
      this.state.bossHealth = st.hp;
      this.state.bossMaxHealth = st.hp;
      this.state.storyBeat = 'Krampus stole Frostpine’s toys and winter fun! Defeat him to restore celebration!';
      soundManager.playBossRoar();
      haptics.bossPhase();
    } else if (kind === 'whiteoutWarden') {
      this.state.bossVisible = true;
      this.state.bossKind = 'whiteoutWarden';
      this.state.bossName = WHITEOUT_WARDEN_CONFIG.name;
      this.state.bossPhase = 1;
      this.state.bossHealth = st.hp;
      this.state.bossMaxHealth = st.hp;
      this.state.storyBeat = 'A forgotten storm spirit has awakened. Defeat the Whiteout Warden to break the last blizzard.';
      soundManager.playBossRoar();
      haptics.bossPhase();
    }

    return enemy;
  }

  private countCommandedScroogeSoldiers(): number {
    return this.enemies.filter((e) => !e.dead && e.commandedBy === 'scrooge').length;
  }

  public syncMaxHealth() {
    const upg = this.cb.getUpgrades();
    const maxHp = 100 + ((upg.hullArmor || 1) - 1) * 35;
    const ratio = this.state.playerMaxHealth > 0 ? this.state.playerHealth / this.state.playerMaxHealth : 1;
    this.state.playerMaxHealth = maxHp;
    this.state.playerHealth = clamp(Math.round(maxHp * ratio), 1, maxHp);
  }

  public restoreFullHealth() {
    this.syncMaxHealth();
    this.state.playerHealth = this.state.playerMaxHealth;
    this.invulnTimer = 1.2;
  }

  public update(dt: number) {
    this.syncMaxHealth();

    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.snowballCooldown = Math.max(0, this.snowballCooldown - dt);
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.playerHitCooldown = Math.max(0, this.playerHitCooldown - dt);

    if (this.storyToastTimer > 0) {
      this.storyToastTimer -= dt;
      if (this.storyToastTimer <= 0) {
        this.state.dialogueToast = null;
      }
    }

    const upg = this.cb.getUpgrades();
    const attackMaxCd = Math.max(0.24, 0.42 - (upg.frostBlade - 1) * 0.04);
    const snowballMaxCd = Math.max(0.16, 0.34 - (upg.snowCannon - 1) * 0.05);
    const specialMaxCd = Math.max(3.8, 6.8 - (upg.cryoCore - 1) * 0.8);
    const dodgeMaxCd = Math.max(1.2, 2.2 - (upg.cryoCore - 1) * 0.28);

    this.state.attackCooldownPct = clamp(this.attackCooldown / attackMaxCd, 0, 1);
    this.state.snowballCooldownPct = clamp(this.snowballCooldown / snowballMaxCd, 0, 1);
    this.state.specialCooldownPct = clamp(this.specialCooldown / specialMaxCd, 0, 1);
    this.state.dodgeCooldownPct = clamp(this.dodgeCooldown / dodgeMaxCd, 0, 1);

    // Passive armor regen out of combat
    if (this.playerHitCooldown <= 0 && this.state.playerHealth < this.state.playerMaxHealth && this.state.playerHealth > 0) {
      const regenRate = 3.5 + (upg.hullArmor - 1) * 2.2;
      this.state.playerHealth = Math.min(this.state.playerMaxHealth, this.state.playerHealth + dt * regenRate);
    }

    // Gentle villager cheer hop in Frostpine Square
    const tNow = performance.now() * 0.004;
    for (let i = 0; i < this.rescuedVillagers.length; i++) {
      this.rescuedVillagers[i].position.y = Math.abs(Math.sin(tNow + i * 1.1)) * 0.22;
    }

    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateVfxPools(dt);
    this.updateNearbyPrompt();
    this.tryAdvanceCampaign();

    // Free Roam gentle enemy respawn if town gets too empty
    if (this.state.mode === 'zen') {
      const aliveCount = this.enemies.filter((e) => !e.dead).length;
      if (aliveCount < 6) {
        this.zenRespawnTimer += dt;
        if (this.zenRespawnTimer > 10) {
          this.zenRespawnTimer = 0;
          const tiers: EnemyTier[] = ['snowman_basic', 'snowman_fast', 'snowman_ranged', 'snowman_shield'];
          const pick = tiers[Math.floor(Math.random() * tiers.length)];
          const p = this.cb.getPlayer();
          const a = Math.random() * Math.PI * 2;
          const sx = clamp(p.x + Math.cos(a) * 28, -78, 78);
          const sz = clamp(p.z + Math.sin(a) * 28, -78, 78);
          this.spawnEnemy(pick, sx, sz);
        }
      }
    }

    this.state.enemiesAlive = this.enemies.filter((e) => !e.dead).length;
    const activeBoss = this.enemies.find(
      (e) =>
        (e.kind === 'frostKing' ||
          e.kind === 'scrooge' ||
          e.kind === 'krampus' ||
          e.kind === 'whiteoutWarden') &&
        !e.dead
    );
    if (activeBoss) {
      this.state.bossVisible = true;
      this.state.bossKind =
        activeBoss.kind === 'whiteoutWarden'
          ? 'whiteoutWarden'
          : activeBoss.kind === 'krampus'
          ? 'krampus'
          : activeBoss.kind === 'scrooge'
          ? 'scrooge'
          : 'frostKing';
      this.state.bossName =
        activeBoss.kind === 'whiteoutWarden'
          ? WHITEOUT_WARDEN_CONFIG.name
          : activeBoss.kind === 'krampus'
          ? KRAMPUS_CONFIG.name
          : activeBoss.kind === 'scrooge'
          ? SCROOGE_CONFIG.name
          : 'THE FROST KING — Living Cube of Eternal Ice';
      this.state.bossShieldActive = activeBoss.kind === 'scrooge' && this.countCommandedScroogeSoldiers() > 0;
      this.state.scroogeSoldiersAlive = activeBoss.kind === 'scrooge' ? this.countCommandedScroogeSoldiers() : 0;
      this.state.bossHealth = activeBoss.health;
      this.state.bossMaxHealth = activeBoss.maxHealth;
    } else {
      this.state.bossVisible = false;
      this.state.bossKind = null;
      this.state.bossHealth = 0;
      this.state.bossShieldActive = false;
      this.state.scroogeSoldiersAlive = 0;
    }
  }

  private updateEnemies(dt: number) {
    const player = this.cb.getPlayer();
    const nowSec = performance.now() * 0.001;

    for (const e of this.enemies) {
      if (e.dead) continue;

      // Distance deactivation for far-away enemies (saves mobile CPU)
      const dx = player.x - e.x;
      const dz = player.z - e.z;
      const dist = Math.hypot(dx, dz);
      if (
        dist > 68 &&
        e.kind !== 'frostKing' &&
        e.kind !== 'scrooge' &&
        e.kind !== 'krampus' &&
        e.kind !== 'whiteoutWarden'
      ) {
        e.mesh.visible = false;
        continue;
      }
      e.mesh.visible = true;

      e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      e.specialCooldown = Math.max(0, e.specialCooldown - dt);
      e.hitCooldown = Math.max(0, e.hitCooldown - dt);
      e.stun = Math.max(0, e.stun - dt);

      // Decay hit flash back to base emissive
      if (e.hitFlash > 0) {
        e.hitFlash = Math.max(0, e.hitFlash - dt * 5.0);
        for (let i = 0; i < e.bodyMaterials.length; i++) {
          if (e.hitFlash <= 0) {
            e.bodyMaterials[i].emissive.setHex(e.baseEmissiveColors[i]);
          } else {
            e.bodyMaterials[i].emissive.setHex(0xffffff);
          }
        }
      }

      // Apply knockback velocity damping
      if (Math.abs(e.vx) > 0.05 || Math.abs(e.vz) > 0.05) {
        e.x += e.vx * dt;
        e.z += e.vz * dt;
        e.vx = THREE.MathUtils.damp(e.vx, 0, 8.0, dt);
        e.vz = THREE.MathUtils.damp(e.vz, 0, 8.0, dt);
      }

      if (e.kind === 'frostKing') {
        this.updateFrostKingAI(e, player, dx, dz, dist, dt, nowSec);
      } else if (e.kind === 'scrooge') {
        updateScroogeAI(e, player, dt, {
          state: this.state,
          getCommandedSoldiers: () => this.countCommandedScroogeSoldiers(),
          spawnCommandedSoldier: (kind, sx, sz) => this.spawnEnemy(kind, sx, sz, 'scrooge'),
          spawnRingVfx: (rx, rz, s, endS, col, life) => this.spawnRingVfx(rx, rz, s, endS, col, life),
          spawnProjectile: (px, py, pz, vx, vy, vz, dmg, kind) =>
            this.spawnEnemyProjectile(px, py, pz, vx, vy, vz, dmg, kind),
          damagePlayer: (dmg, label) => this.damagePlayer(dmg, label),
          removeCoins: (amount, label) => {
            const loss = Math.max(0, Math.floor(amount));
            if (loss > 0) {
              this.cb.onReward(-loss);
              this.cb.onFloat(label, '#fbbf24', 1.15);
              haptics.impact();
            }
          },
          onFloat: (text, color, scale) => this.cb.onFloat(text, color, scale),
          onShake: (amt, hitstop) => this.cb.onShake(amt, hitstop),
        });
      } else if (e.kind === 'krampus') {
        updateKrampusAI(e, player, dx, dz, dist, dt, nowSec, {
          state: this.state,
          spawnReinforcement: (kind, sx, sz) => {
            this.spawnEnemy(kind, sx, sz);
          },
          spawnRingVfx: (rx, rz, s, endS, col, life, dmg) =>
            this.spawnRingVfx(rx, rz, s, endS, col, life, dmg),
          spawnProjectile: (px, py, pz, vx, vy, vz, dmg, kind) =>
            this.spawnEnemyProjectile(px, py, pz, vx, vy, vz, dmg, kind),
          damagePlayer: (dmg, label) => this.damagePlayer(dmg, label),
          onFloat: (text, color, scale) => this.cb.onFloat(text, color, scale),
          onShake: (amt, hitstop) => this.cb.onShake(amt, hitstop),
        });
      } else if (e.kind === 'whiteoutWarden') {
        updateWhiteoutWardenAI(e, player, dt, nowSec, {
          state: this.state,
          spawnReinforcement: (kind, sx, sz) => this.spawnEnemy(kind, sx, sz),
          spawnRingVfx: (rx, rz, s, endS, col, life, dmg) =>
            this.spawnRingVfx(rx, rz, s, endS, col, life, dmg),
          spawnProjectile: (px, py, pz, vx, vy, vz, dmg, kind) =>
            this.spawnEnemyProjectile(px, py, pz, vx, vy, vz, dmg, kind),
          damagePlayer: (dmg, label) => this.damagePlayer(dmg, label),
          onFloat: (text, color, scale) => this.cb.onFloat(text, color, scale),
          onShake: (amt, hitstop) => this.cb.onShake(amt, hitstop),
        });
      } else if (e.stun <= 0) {
        this.updateStandardEnemyAI(e, player, dx, dz, dist, dt, nowSec);
      }

      e.x = clamp(e.x, -this.worldBounds, this.worldBounds);
      e.z = clamp(e.z, -this.worldBounds, this.worldBounds);
      e.mesh.position.x = e.x;
      e.mesh.position.z = e.z;
    }
  }

  private updateStandardEnemyAI(
    e: Enemy,
    player: { x: number; z: number; angle: number },
    dx: number,
    dz: number,
    dist: number,
    dt: number,
    nowSec: number
  ) {
    const isBigfoot = e.kind === 'bigfoot' || e.kind === 'bigfoot_miniboss';

    // Handle telegraphed Bigfoot Stomp Shockwave!
    if (isBigfoot && e.telegraphTimer > 0) {
      e.telegraphTimer -= dt;
      e.mesh.position.y = 0.35 * Math.sin((1 - e.telegraphTimer / 0.85) * Math.PI);
      if (e.telegraphTimer <= 0) {
        e.mesh.position.y = 0;
        soundManager.playBigfootStomp();
        this.cb.onShake(e.kind === 'bigfoot_miniboss' ? 0.8 : 0.55, 0.04);
        this.spawnRingVfx(e.x, e.z, 1.0, e.kind === 'bigfoot_miniboss' ? 8.5 : 6.2, 0xfb7185, 0.38);
        const shockRadius = e.kind === 'bigfoot_miniboss' ? 7.8 : 5.6;
        if (dist < shockRadius) {
          this.damagePlayer(e.kind === 'bigfoot_miniboss' ? 20 : 14, e.kind === 'bigfoot_miniboss' ? '💥 GORG STOMP!' : '💥 BIGFOOT STOMP!');
        }
      }
      return;
    }

    const chaseRange = e.kind === 'bigfoot_miniboss' ? 32 : isBigfoot ? 24 : 22;

    if (dist < chaseRange) {
      const invD = 1 / Math.max(0.001, dist);
      const dirX = dx * invD;
      const dirZ = dz * invD;

      if (e.kind === 'snowman_ranged') {
        // Ranged Snowman keeps ~9-12m spacing and throws snowballs
        if (dist > 12.5) {
          e.x += dirX * 2.1 * dt;
          e.z += dirZ * 2.1 * dt;
        } else if (dist < 6.5) {
          e.x -= dirX * 1.8 * dt;
          e.z -= dirZ * 1.8 * dt;
        }
        if (e.attackCooldown <= 0 && dist < 17) {
          e.attackCooldown = 2.2;
          this.spawnEnemyProjectile(e.x, 1.5, e.z, dirX * 12.5, 2.8, dirZ * 12.5, 7, 'snowball');
        }
      } else {
        const speedMap: Record<EnemyTier, number> = {
          snowman_basic: 2.4,
          snowman_fast: 3.9,
          snowman_ranged: 2.0,
          snowman_shield: 2.05,
          snowman_captain: 2.75,
          bigfoot: 2.15,
          bigfoot_miniboss: 2.45,
          frostKing: 1.2,
          scrooge: 2.15,
          krampus: 1.85,
          whiteoutWarden: 2.2,
        };
        const spd = speedMap[e.kind] * getScroogeSoldierSpeedMultiplier(e.commandedBy === 'scrooge');
        const stopDist = e.radius + 1.6;

        if (dist > stopDist) {
          // Fast scouts weave slightly
          const strafe = e.kind === 'snowman_fast' ? Math.sin(nowSec * 5 + e.wanderPhase) * 1.15 : 0;
          e.x += (dirX * spd - dirZ * strafe) * dt;
          e.z += (dirZ * spd + dirX * strafe) * dt;
        } else if (isBigfoot && e.specialCooldown <= 0) {
          // Initiate Stomp Telegraph!
          e.specialCooldown = e.kind === 'bigfoot_miniboss' ? 4.2 : 5.5;
          e.telegraphTimer = 0.85;
          this.spawnRingVfx(e.x, e.z, 0.8, e.kind === 'bigfoot_miniboss' ? 7.8 : 5.6, 0xef4444, 0.85);
          this.cb.onFloat('⚠️ BIGFOOT STOMP!', '#fda4af', 1.05);
        } else if (e.attackCooldown <= 0) {
          e.attackCooldown = isBigfoot ? 1.5 : e.kind === 'snowman_fast' ? 0.95 : 1.3;
          const dmg = e.kind === 'bigfoot_miniboss' ? 14 : isBigfoot ? 10 : e.kind === 'snowman_captain' ? 8 : 5;
          this.damagePlayer(dmg, isBigfoot ? '💥 HEAVY SWIPE!' : `☃️ -${dmg} HP`);
        }
      }

      e.mesh.rotation.y = Math.atan2(dx, dz);
      e.mesh.position.y = Math.abs(Math.sin(nowSec * (isBigfoot ? 5 : 8) + e.wanderPhase)) * (isBigfoot ? 0.08 : 0.06);
    } else {
      // Calm idle patrol near spawn
      const t = nowSec * 0.65 + e.wanderPhase;
      const targetX = e.spawnX + Math.cos(t) * 2.5;
      const targetZ = e.spawnZ + Math.sin(t * 0.9) * 2.5;
      e.x = THREE.MathUtils.lerp(e.x, targetX, dt * 0.9);
      e.z = THREE.MathUtils.lerp(e.z, targetZ, dt * 0.9);
      e.mesh.rotation.y += dt * 0.6;
    }
  }

  private updateFrostKingAI(
    king: Enemy,
    player: { x: number; z: number; angle: number },
    dx: number,
    dz: number,
    dist: number,
    dt: number,
    nowSec: number
  ) {
    const hpRatio = king.health / king.maxHealth;
    const newPhase = hpRatio > 0.75 ? 1 : hpRatio > 0.5 ? 2 : hpRatio > 0.25 ? 3 : 4;

    if (newPhase > this.state.bossPhase) {
      this.state.bossPhase = newPhase;
      soundManager.playBossPhaseChange();
      haptics.bossPhase();
      this.cb.onShake(0.95, 0.08);
      this.spawnRingVfx(king.x, king.z, 2, 16, 0x38bdf8, 0.55);

      if (newPhase === 2) {
        this.cb.onFloat('❄️ PHASE 2: FROST GUARDIANS SUMMONED!', '#38bdf8', 1.45);
        this.state.storyBeat = 'Phase 2: The Frost King calls his Abominable guard!';
        this.spawnEnemy('bigfoot', king.x - 10, king.z + 10);
        this.spawnEnemy('snowman_ranged', king.x + 10, king.z + 10);
      } else if (newPhase === 3) {
        this.cb.onFloat('⚡ PHASE 3: HIS ICE ARMOR IS CRACKING!', '#f43f5e', 1.5);
        this.state.storyBeat = 'Phase 3: Glowing fractures spread across the living ice cube!';
        king.crackMeshes?.forEach((c) => {
          c.visible = true;
        });
        this.spawnEnemy('snowman_captain', king.x + 8, king.z + 8);
      } else if (newPhase === 4) {
        this.cb.onFloat('🔥 FINAL PHASE: SHATTER THE FROST KING!', '#fbbf24', 1.6);
        this.state.storyBeat = 'Final Phase: His core is destabilizing! Finish him!';
        this.spawnEnemy('snowman_fast', king.x - 9, king.z + 9);
        this.spawnEnemy('snowman_fast', king.x + 9, king.z + 9);
      }
    }

    // Hover & spin majestic living Ice Cube
    const spinSpeed = 0.35 + (this.state.bossPhase - 1) * 0.28;
    king.mesh.rotation.y += dt * spinSpeed;
    king.mesh.position.y = 0.5 + Math.sin(nowSec * 1.8) * 0.28;
    if (king.coreMesh) {
      king.coreMesh.rotation.x += dt * 1.8;
      king.coreMesh.rotation.y -= dt * 2.2;
    }
    if (king.satellites) {
      king.satellites.rotation.y -= dt * (1.2 + this.state.bossPhase * 0.45);
    }

    // Keep inside Domain Arena (0, -74)
    if (dist < 44) {
      const invD = 1 / Math.max(0.001, dist);
      const dirX = dx * invD;
      const dirZ = dz * invD;
      const moveSpeed = 1.0 + this.state.bossPhase * 0.32;

      if (dist > 6.5) {
        king.x = clamp(king.x + dirX * moveSpeed * dt, -22, 22);
        king.z = clamp(king.z + dirZ * moveSpeed * dt, -86, -58);
      }

      // Ice Shard Volley Attack
      if (king.attackCooldown <= 0) {
        king.attackCooldown = Math.max(1.15, 2.2 - this.state.bossPhase * 0.25);
        const shardCount = this.state.bossPhase >= 3 ? 3 : this.state.bossPhase === 2 ? 2 : 1;
        const baseAngle = Math.atan2(dx, dz);
        for (let s = 0; s < shardCount; s++) {
          const offset = shardCount === 1 ? 0 : (s - (shardCount - 1) / 2) * 0.28;
          const ang = baseAngle + offset;
          this.spawnEnemyProjectile(
            king.x + Math.sin(ang) * 3.2,
            2.4,
            king.z + Math.cos(ang) * 3.2,
            Math.sin(ang) * 14.5,
            1.4,
            Math.cos(ang) * 14.5,
            12 + this.state.bossPhase * 2,
            'ice_shard'
          );
        }
      }

      // Telegraphed Frost Slam Shockwave
      if (king.specialCooldown <= 0) {
        king.specialCooldown = Math.max(3.6, 6.0 - this.state.bossPhase * 0.55);
        const slamRadius = 11 + this.state.bossPhase * 1.2;
        this.spawnRingVfx(king.x, king.z, 2.0, slamRadius, 0xf43f5e, 0.95, 18 + this.state.bossPhase * 2);
        this.cb.onFloat('⚠️ ICE CUBE SLAM — DODGE!', '#fda4af', 1.2);
      }
    }
  }

  private damagePlayer(amount: number, label: string) {
    if (this.invulnTimer > 0 || this.state.playerHealth <= 0) return;
    this.invulnTimer = 0.65;
    this.playerHitCooldown = 2.0;
    this.state.playerHealth = Math.max(0, this.state.playerHealth - amount);
    soundManager.playPlayerHurt();
    haptics.playerHurt();
    this.cb.onShake(0.45, 0.03);
    this.cb.onFloat(label, '#fb7185', 1.05);

    if (this.state.playerHealth <= 0) {
      this.cb.onFloat('💫 OVERWHELMED BY THE STORM!', '#ef4444', 1.4);
      this.cb.onPlayerDefeated();
    }
  }

  private spawnEnemyProjectile(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    kind: 'snowball' | 'ice_shard' | 'toy_ember' | 'scrooge_coin'
  ) {
    const slot = this.projectilePool.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.fromPlayer = false;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.life = 2.6;
    slot.damage = damage;
    slot.mesh.geometry =
      kind === 'snowball'
        ? SHARED_SNOWBALL_GEOM
        : kind === 'scrooge_coin'
        ? SHARED_COIN_GEOM
        : SHARED_ICESHARD_GEOM;
    const mat = slot.mesh.material as THREE.MeshStandardMaterial;
    if (kind === 'scrooge_coin') {
      mat.color.setHex(0xfbbf24);
      mat.emissive.setHex(0x92400e);
      mat.emissiveIntensity = 0.8;
      slot.mesh.scale.set(1.0, 0.4, 1.0);
    } else if (kind === 'toy_ember') {
      mat.color.setHex(0xfb7185);
      mat.emissive.setHex(0xe11d48);
      mat.emissiveIntensity = 1.1;
      slot.mesh.scale.setScalar(1.35);
    } else if (kind === 'ice_shard') {
      mat.color.setHex(0x38bdf8);
      mat.emissive.setHex(0x0284c7);
      mat.emissiveIntensity = 0.9;
      slot.mesh.scale.setScalar(1.45);
    } else {
      mat.color.setHex(0xe2e8f0);
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;
      slot.mesh.scale.setScalar(1.0);
    }
    slot.mesh.position.set(x, y, z);
    slot.mesh.visible = true;
  }

  private spawnRingVfx(
    x: number,
    z: number,
    startScale: number,
    endScale: number,
    colorHex: number,
    maxLife: number,
    damagePlayerOnEnd?: number
  ) {
    const slot = this.ringPool.find((r) => !r.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 0;
    slot.maxLife = maxLife;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.color = colorHex;
    slot.damagePlayerOnEnd = damagePlayerOnEnd;
    slot.x = x;
    slot.z = z;
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.85;
    slot.mesh.position.set(x, 0.16, z);
    slot.mesh.scale.setScalar(startScale);
    slot.mesh.visible = true;
  }

  private updateProjectiles(dt: number) {
    const player = this.cb.getPlayer();

    for (const p of this.projectilePool) {
      if (!p.active) continue;
      p.life -= dt;
      p.vy -= (p.kind === 'ice_shard' ? 2.6 : 6.8) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.x += dt * 8;
      p.mesh.rotation.z += dt * 6;

      let hit = false;

      if (p.fromPlayer) {
        // Check enemy hits
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - p.x, e.z - p.z);
          if (d < e.radius + 0.9 && p.y < 5.5) {
            this.damageEnemy(e, p.damage, 0.55, false);
            hit = true;
            break;
          }
        }
        // Check Snow Barriers
        if (!hit) {
          for (const b of this.barriers) {
            if (b.broken) continue;
            if (Math.hypot(b.x - p.x, b.z - p.z) < b.radius) {
              this.damageBarrier(b, p.damage * 0.65);
              hit = true;
              break;
            }
          }
        }
      } else {
        // Enemy projectile vs player
        const dPlayer = Math.hypot(player.x - p.x, player.z - p.z);
        if (dPlayer < 1.65 && p.y < 2.6) {
          this.damagePlayer(
            p.damage,
            p.kind === 'toy_ember'
              ? '🎁 STOLEN TOY BLAST!'
              : p.kind === 'ice_shard'
              ? '🧊 ICE SHARD HIT!'
              : p.kind === 'scrooge_coin'
              ? '🪙 SCROOGE INVOICE HIT!'
              : '☃️ SNOWBALL HIT!'
          );
          if (p.kind === 'scrooge_coin') {
            this.cb.onReward(-25);
            this.cb.onFloat('💸 INVOICE FEE: -25 COINS', '#fbbf24', 1.1);
          }
          hit = true;
        }
      }

      if (hit || p.life <= 0 || p.y < 0.08) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  private updateVfxPools(dt: number) {
    const player = this.cb.getPlayer();

    for (const r of this.ringPool) {
      if (!r.active) continue;
      r.life += dt;
      const t = clamp(r.life / r.maxLife, 0, 1);
      const scale = THREE.MathUtils.lerp(r.startScale, r.endScale, t);
      r.mesh.scale.setScalar(scale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      if (t >= 1) {
        r.active = false;
        r.mesh.visible = false;
        if (r.damagePlayerOnEnd) {
          const dist = Math.hypot(player.x - r.x, player.z - r.z);
          soundManager.playBigfootStomp();
          this.cb.onShake(0.65, 0.04);
          if (dist <= r.endScale) {
            this.damagePlayer(r.damagePlayerOnEnd, '❄️ FROST KING SLAM!');
          }
        }
      }
    }

    for (const s of this.slashPool) {
      if (!s.active) continue;
      s.life += dt;
      const t = clamp(s.life / s.maxLife, 0, 1);
      (s.mesh.material as THREE.MeshStandardMaterial).opacity = (1 - t) * 0.9;
      if (t >= 1) {
        s.active = false;
        s.mesh.visible = false;
      }
    }
  }

  /**
   * Soft aim-assist helper: returns angle toward nearest hostile in forward cone
   */
  private getSoftTargetAngle(px: number, pz: number, fallbackAngle: number, maxRange: number): number {
    const fx = Math.sin(fallbackAngle);
    const fz = Math.cos(fallbackAngle);
    let bestEnemy: Enemy | null = null;
    let bestScore = Infinity;

    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - px;
      const dz = e.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist > maxRange || dist < 0.1) continue;
      const dot = (dx * fx + dz * fz) / dist;
      if (dot > -0.25) {
        const score = dist * (1.25 - dot * 0.4);
        if (score < bestScore) {
          bestScore = score;
          bestEnemy = e;
        }
      }
    }
    return bestEnemy ? Math.atan2(bestEnemy.x - px, bestEnemy.z - pz) : fallbackAngle;
  }

  public attack() {
    if (this.attackCooldown > 0) return;
    const upg = this.cb.getUpgrades();
    this.attackCooldown = Math.max(0.24, 0.42 - (upg.frostBlade - 1) * 0.04);

    const p = this.cb.getPlayer();
    const aimAngle = this.getSoftTargetAngle(p.x, p.z, p.angle, 6.2);
    const fx = Math.sin(aimAngle);
    const fz = Math.cos(aimAngle);

    soundManager.playSmashSwing();

    const meleeBonus = 1 + (upg.frostBlade - 1) * 0.35;
    let hitCount = 0;

    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x;
      const dz = e.z - p.z;
      const d = Math.hypot(dx, dz);
      const reach =
        e.kind === 'frostKing'
          ? 6.5
          : e.kind === 'krampus'
          ? 5.8
          : e.kind === 'scrooge'

            ? 5.0

            : e.kind === 'whiteoutWarden'

            ? 5.4

            : e.kind === 'bigfoot' || e.kind === 'bigfoot_miniboss'
          ? 5.2
          : 4.5;
      if (d < reach) {
        const dot = (dx * fx + dz * fz) / Math.max(0.001, d);
        if (dot > -0.25 || d < 2.6) {
          const baseDmg =
            e.kind === 'frostKing'
              ? 85
              : e.kind === 'krampus'
              ? 95
              : e.kind === 'scrooge'

                ? 70

                : e.kind === 'whiteoutWarden'

                ? 100

                : e.kind.startsWith('bigfoot')
              ? 42
              : 30;
          this.damageEnemy(e, Math.round(baseDmg * meleeBonus), 1.45 * meleeBonus, true);
          e.stun = Math.max(
            e.stun,
            e.kind === 'frostKing' || e.kind === 'krampus' || e.kind === 'whiteoutWarden' ? 0.14 : 0.55
          );
          hitCount++;
        }
      }
    }

    // Also smash nearby Supply Crates & Snow Barriers!
    for (const c of this.crates) {
      if (!c.broken && Math.hypot(c.x - p.x, c.z - p.z) < 4.3) {
        this.breakCrate(c);
        hitCount++;
      }
    }
    for (const b of this.barriers) {
      if (!b.broken && Math.hypot(b.x - p.x, b.z - p.z) < b.radius + 2.8) {
        this.damageBarrier(b, Math.round(45 * meleeBonus));
        hitCount++;
      }
    }

    // Trigger pooled slash VFX
    const slash = this.slashPool.find((s) => !s.active);
    if (slash) {
      slash.active = true;
      slash.life = 0;
      slash.mesh.position.set(p.x + fx * 2.2, 0.95, p.z + fz * 2.2);
      slash.mesh.rotation.y = aimAngle;
      (slash.mesh.material as THREE.MeshStandardMaterial).opacity = 0.9;
      slash.mesh.visible = true;
    }

    if (hitCount > 0) {
      haptics.meleeHit(hitCount > 1);
      this.cb.onShake(0.32, 0.03);
      this.cb.onFloat(`❄️ PLOW SMASH ×${hitCount}!`, '#fde68a', 1.18);
    }
  }

  public throwSnowball() {
    if (this.snowballCooldown > 0) return;
    const upg = this.cb.getUpgrades();
    this.snowballCooldown = Math.max(0.16, 0.34 - (upg.snowCannon - 1) * 0.05);

    const slot = this.projectilePool.find((p) => !p.active);
    if (!slot) return;

    const p = this.cb.getPlayer();
    const aimAngle = this.getSoftTargetAngle(p.x, p.z, p.angle, 19);
    const fx = Math.sin(aimAngle);
    const fz = Math.cos(aimAngle);

    soundManager.playSnowballThrow();

    const speed = 18 + (upg.snowCannon - 1) * 2.5;
    const dmg = Math.round(42 * (1 + (upg.snowCannon - 1) * 0.3));

    slot.active = true;
    slot.fromPlayer = true;
    slot.kind = 'snowball';
    slot.x = p.x + fx * 2.2;
    slot.y = 1.25;
    slot.z = p.z + fz * 2.2;
    slot.vx = fx * speed;
    slot.vy = 3.2;
    slot.vz = fz * speed;
    slot.life = 1.6;
    slot.damage = dmg;
    slot.mesh.geometry = SHARED_SNOWBALL_GEOM;
    const mat = slot.mesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(0xffffff);
    mat.emissive.setHex(0x38bdf8);
    mat.emissiveIntensity = 0.25;
    slot.mesh.scale.setScalar(1.0);
    slot.mesh.position.set(slot.x, slot.y, slot.z);
    slot.mesh.visible = true;
  }

  public special() {
    if (this.specialCooldown > 0) return;
    const upg = this.cb.getUpgrades();
    this.specialCooldown = Math.max(3.8, 6.8 - (upg.cryoCore - 1) * 0.8);

    const p = this.cb.getPlayer();
    const radius = 9.0 + (upg.cryoCore - 1) * 1.4;
    const dmgMult = 1 + (upg.cryoCore - 1) * 0.3;

    soundManager.playFrostburst();
    haptics.frostburst();
    this.cb.onShake(0.65, 0.05);
    this.cb.onBurst(p.x, 1.0, p.z, 0.4, 0.9, 1.0, 22);
    this.spawnRingVfx(p.x, p.z, 1.2, radius, 0x67e8f9, 0.42);

    let hits = 0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) < radius) {
        const base =
          e.kind === 'frostKing'
            ? 185
            : e.kind === 'krampus'
            ? 195
            : e.kind === 'scrooge'

              ? 155

              : e.kind === 'whiteoutWarden'

              ? 210

              : e.kind.startsWith('bigfoot')
            ? 110
            : 95;
        this.damageEnemy(e, Math.round(base * dmgMult), 2.2, true);
        e.stun =
          e.kind === 'frostKing' || e.kind === 'krampus' || e.kind === 'whiteoutWarden' ? 0.35 : 1.45;
        hits++;
      }
    }

    for (const c of this.crates) {
      if (!c.broken && Math.hypot(c.x - p.x, c.z - p.z) < radius) {
        this.breakCrate(c);
      }
    }
    for (const b of this.barriers) {
      if (!b.broken && Math.hypot(b.x - p.x, b.z - p.z) < radius + 1.5) {
        this.damageBarrier(b, Math.round(90 * dmgMult));
      }
    }

    this.cb.onFloat(hits > 0 ? `⚡ FROSTBURST ×${hits}!` : '⚡ FROSTBURST!', '#67e8f9', 1.35);
  }

  public dodge() {
    if (this.dodgeCooldown > 0) return;
    const upg = this.cb.getUpgrades();
    this.dodgeCooldown = Math.max(1.2, 2.2 - (upg.cryoCore - 1) * 0.28);
    this.invulnTimer = 0.55;

    const p = this.cb.getPlayer();
    const dashSpeed = 19 + (upg.cryoCore - 1) * 2.2;
    this.cb.onDodgeDash(Math.sin(p.angle) * dashSpeed, Math.cos(p.angle) * dashSpeed);
    soundManager.playDodgeDash();
    haptics.dodge();
    this.cb.onBurst(p.x, 0.6, p.z, 0.85, 0.96, 1.0, 12);
    this.cb.onFloat('💨 DODGE!', '#bae6fd', 1.0);
  }

  public contextInteract(): boolean {
    const action = this.state.nearbyAction;
    if (!action) {
      return this.rescueNearest();
    }
    if (action.type === 'barrier') {
      this.attack();
      return true;
    }
    if (action.type === 'crate') {
      this.attack();
      return true;
    }
    if (action.type === 'awaken_scrooge') {
      if (!this.scroogeSpawned) {
        this.scroogeSpawned = true;
        this.spawnEnemy('scrooge', SCROOGE_CONFIG.spawnX, SCROOGE_CONFIG.spawnZ);
        this.cb.onFloat('🪙 SCROOGE CONFRONTATION!', '#fbbf24', 1.65);
      }
      return true;
    }
    if (action.type === 'awaken_boss') {
      if (!this.kingSpawned) {
        this.kingSpawned = true;
        this.spawnEnemy('frostKing', 0, -76);
        this.cb.onFloat('👑 THE FROST KING AWAKENS!', '#67e8f9', 1.65);
      }
      return true;
    }
    if (action.type === 'awaken_krampus') {

      if (!this.krampusSpawned) {

        this.krampusSpawned = true;

        this.spawnEnemy('krampus', KRAMPUS_CONFIG.spawnX, KRAMPUS_CONFIG.spawnZ);

        this.cb.onFloat('🔔 KRAMPUS • THE FUN-STEALER AWAKENS!', '#fb7185', 1.65);

      }

      return true;

    }

    if (action.type === 'awaken_whiteout') {

      if (!this.whiteoutWardenSpawned) {

        this.whiteoutWardenSpawned = true;

        this.spawnEnemy('whiteoutWarden', WHITEOUT_WARDEN_CONFIG.spawnX, WHITEOUT_WARDEN_CONFIG.spawnZ);

        this.cb.onFloat('🌪️ THE WHITEOUT WARDEN AWAKENS!', '#a78bfa', 1.65);

      }

      return true;

    }

    return this.rescueNearest();
  }

  public rescueNearest(): boolean {
    const p = this.cb.getPlayer();
    const target = this.houses.find((h) => !h.rescued && Math.hypot(h.x - p.x, h.z - p.z) < 7.2);
    if (!target) {
      this.cb.onFloat('🏠 Approach a snowed-in cottage to rescue!', '#fde68a', 0.95);
      return false;
    }

    const nearbyHostiles = this.enemies.some(
      (e) => !e.dead && Math.hypot(e.x - target.x, e.z - target.z) < 6.5
    );
    if (nearbyHostiles) {
      this.cb.onFloat('⚠️ Defeat nearby Snowmen before rescuing!', '#fb7185', 1.05);
      return false;
    }

    this.markHouseRescuedVisual(target);
    this.state.rescuedNeighbors++;
    this.state.playerHealth = Math.min(this.state.playerMaxHealth, this.state.playerHealth + 25);
    this.state.dialogueToast = `${target.name}: "${target.npcDialogue}"`;
    this.storyToastTimer = 5.5;

    soundManager.playRescueFanfare();
    haptics.rescue();
    this.cb.onBurst(target.x, 1.8, target.z, 0.3, 0.95, 0.5, 18);
    this.cb.onReward(90);
    this.cb.onFloat(`❤️ ${target.name} Rescued! +90 🪙`, '#4ade80', 1.25);

    CareerManager.addStat('totalRescues', 1);
    const { justCompleted } = updateChallengeProgress('unbury', 1, true);
    if (justCompleted) this.cb.onFloat(`🎯 Daily Task: ${justCompleted.title}!`, '#fbbf24', 1.3);

    this.persistStory();
    return true;
  }

  private breakCrate(c: SupplyCrateItem) {
    c.broken = true;
    c.mesh.visible = false;
    soundManager.playCrateBreak();
    this.cb.onBurst(c.x, 0.7, c.z, 0.75, 0.5, 0.25, 12);
    if (c.hasHeal) {
      this.state.playerHealth = Math.min(this.state.playerMaxHealth, this.state.playerHealth + 25);
      this.cb.onReward(25);
      this.cb.onFloat('☕ Warm Cocoa Crate! +25 HP & +25 🪙', '#4ade80', 1.15);
    } else {
      this.cb.onReward(40);
      this.cb.onFloat('📦 Supply Crate! +40 🪙', '#fbbf24', 1.15);
    }
  }

  private damageBarrier(b: SnowBarrierItem, dmg: number) {
    if (b.broken) return;
    b.health = Math.max(0, b.health - dmg);
    const ratio = Math.max(0.35, b.health / b.maxHealth);
    b.mesh.scale.set(1, ratio, ratio);
    this.cb.onBurst(b.x, 1.2, b.z, 0.7, 0.95, 1.0, 10);
    soundManager.playEnemyHit(true);

    if (b.health <= 0) {
      b.broken = true;
      b.mesh.visible = false;
      soundManager.playBarrierBreak();
      haptics.impact();
      this.cb.onReward(100);
      this.cb.onFloat(`💥 ${b.label} Shattered! +100 🪙`, '#38bdf8', 1.35);
      this.persistStory();
    }
  }

  private damageEnemy(enemy: Enemy, amount: number, knockback: number, pierceShield: boolean) {
    if (enemy.dead || enemy.hitCooldown > 0) return;
    enemy.hitCooldown = 0.08;

    let finalDmg = amount;
    if (enemy.kind === 'scrooge' && this.countCommandedScroogeSoldiers() > 0) {
      finalDmg = Math.max(1, Math.round(amount * 0.25));
    }
    // Shield Snowman reduces frontal damage unless bypassed by Frostburst / flanked
    if (enemy.kind === 'snowman_shield' && !pierceShield && enemy.stun <= 0) {
      finalDmg = Math.max(8, Math.round(amount * 0.45));
    }

    enemy.health = Math.max(0, enemy.health - finalDmg);
    enemy.hitFlash = 1.0;

    const p = this.cb.getPlayer();
    const dx = enemy.x - p.x;
    const dz = enemy.z - p.z;
    const len = Math.max(0.001, Math.hypot(dx, dz));
    const kbScale =
      enemy.kind === 'frostKing' || enemy.kind === 'krampus'
        ? 0.16
        : enemy.kind.startsWith('bigfoot')
        ? 0.45
        : 1.0;
    enemy.vx += (dx / len) * knockback * 4.5 * kbScale;
    enemy.vz += (dz / len) * knockback * 4.5 * kbScale;

    soundManager.playEnemyHit(enemy.kind !== 'snowman_basic');
    this.cb.onBurst(enemy.x, 1.4, enemy.z, 0.85, 0.95, 1.0, 8, 3.8);

    if (
      enemy.kind === 'frostKing' ||
      enemy.kind === 'scrooge' ||
      enemy.kind === 'krampus' ||
      enemy.kind === 'whiteoutWarden'
    ) {
      this.state.bossHealth = enemy.health;
    }

    if (enemy.health <= 0) {
      enemy.dead = true;
      enemy.mesh.visible = false;

      const reward =
        enemy.kind === 'whiteoutWarden'
          ? WHITEOUT_WARDEN_CONFIG.rewardCoins
          : enemy.kind === 'krampus'
          ? KRAMPUS_CONFIG.rewardCoins
          : enemy.kind === 'scrooge'
          ? SCROOGE_CONFIG.rewardCoins
          : enemy.kind === 'frostKing'
          ? 2000
          : enemy.kind === 'bigfoot_miniboss'
          ? 450
          : enemy.kind === 'bigfoot'
          ? 180
          : enemy.kind === 'snowman_captain'
          ? 70
          : 35;

      this.cb.onReward(reward);
      soundManager.playEnemyDefeat(
        enemy.kind.startsWith('bigfoot') ||
          enemy.kind === 'frostKing' ||
          enemy.kind === 'scrooge' ||
          enemy.kind === 'krampus' ||
          enemy.kind === 'whiteoutWarden'
      );

      if (enemy.kind.startsWith('snowman')) {
        this.state.defeatedSnowmen++;
        CareerManager.addStat('totalRescues', 1);
      } else if (enemy.kind === 'bigfoot') {
        this.state.defeatedBigfoots++;
      } else if (enemy.kind === 'bigfoot_miniboss') {
        this.state.defeatedBigfoots++;
        this.state.minibossDefeated = true;
        this.cb.onFloat('🏆 GORG THE ABOMINABLE DEFEATED! +450 🪙', '#fbbf24', 1.45);
        this.persistStory();
      } else if (enemy.kind === 'frostKing') {
        this.state.bossVisible = false;
        this.state.bossKind = null;
        this.state.bossDefeated = true;
        this.state.storyBeat =
          'The Frost King shatters, revealing Krampus fleeing northeast with Frostpine’s stolen winter fun!';
        soundManager.playBossShatter();
        haptics.bossDefeat();
        this.cb.onBurst(enemy.x, 3.5, enemy.z, 0.5, 0.95, 1.0, 45, 11);
        this.cb.onFloat('👑 THE FROST KING SHATTERS!', '#fde68a', 1.65);
        this.cb.onFloat('🔔 KRAMPUS STOLE THE WINTER FUN! HEAD NORTHEAST!', '#fb7185', 1.4);
        this.advanceMission(6);
        if (!this.krampusSpawned && !this.state.krampusDefeated) {
          this.krampusSpawned = true;
          this.spawnEnemy('krampus', KRAMPUS_CONFIG.spawnX, KRAMPUS_CONFIG.spawnZ);
        }
        this.persistStory();
        this.cb.onFrostKingDefeated?.();
      } else if (enemy.kind === 'scrooge') {
        this.state.bossVisible = false;
        this.state.bossKind = null;
        this.state.bossShieldActive = false;
        this.state.scroogeSoldiersAlive = 0;
        this.state.scroogeDefeated = true;
        this.state.storyBeat = 'Scrooge’s toll contract is broken! Frostpine’s roads are free again.';
        for (const soldier of this.enemies) {
          if (soldier.commandedBy === 'scrooge' && !soldier.dead) {
            soldier.dead = true;
            soldier.mesh.visible = false;
          }
        }
        soundManager.playBossShatter();
        haptics.bossDefeat();
        this.cb.onBurst(enemy.x, 2.2, enemy.z, 1.0, 0.78, 0.2, 36, 9);
        this.cb.onFloat('🪙 SCROOGE DEFEATED! +900 COINS!', '#fbbf24', 1.6);
        this.advanceMission(4);
        this.persistStory();
      } else if (enemy.kind === 'krampus') {
        this.state.bossVisible = false;
        this.state.bossKind = null;
        this.state.krampusDefeated = true;
        this.state.storyBeat =
          'Krampus is defeated! Toys, laughter, celebration, and warm winter fun return to Frostpine!';
        soundManager.playBossShatter();
        haptics.bossDefeat();
        this.cb.onBurst(enemy.x, 2.8, enemy.z, 1.0, 0.78, 0.25, 48, 11);
        this.cb.onFloat('🎁 KRAMPUS DEFEATED — WINTER FUN RESTORED!', '#fbbf24', 1.75);
        this.advanceMission(6);
        this.persistStory();
        this.cb.onBossDefeated();
      } else if (enemy.kind === 'whiteoutWarden') {
        this.state.bossVisible = false;
        this.state.bossKind = null;
        this.state.whiteoutWardenDefeated = true;
        this.state.storyBeat =
          'The Whiteout Warden falls. The Last Blizzard breaks, leaving Frostpine under a clear sky.';
        soundManager.playBossShatter();
        haptics.bossDefeat();
        this.cb.onBurst(enemy.x, 3.0, enemy.z, 0.55, 0.85, 1.0, 52, 12);
        this.cb.onFloat('🌪️ WHITEOUT WARDEN DEFEATED — THE LAST BLIZZARD BREAKS!', '#c4b5fd', 1.7);
        this.persistStory();
        this.cb.onOptionalBossDefeated?.(WHITEOUT_WARDEN_CONFIG.name);
      }

      if (
        enemy.kind !== 'frostKing' &&
        enemy.kind !== 'scrooge' &&
        enemy.kind !== 'krampus' &&
        enemy.kind !== 'whiteoutWarden' &&
        enemy.kind !== 'bigfoot_miniboss'
      ) {
        this.cb.onFloat(
          enemy.kind === 'bigfoot' ? `👣 Bigfoot Down! +${reward} 🪙` : `☃️ Defeated! +${reward} 🪙`,
          '#f8fafc',
          1.02
        );
      }
    }
  }

  private updateNearbyPrompt() {
    const p = this.cb.getPlayer();

    // 1. Rescue cottage nearby?
    for (const h of this.houses) {
      if (!h.rescued && Math.hypot(h.x - p.x, h.z - p.z) < 7.2) {
        this.state.nearbyAction = {
          type: 'rescue',
          label: `RESCUE ${h.name.toUpperCase()}`,
          sublabel: h.district,
        };
        return;
      }
    }

    // 2. Ice barrier nearby?
    for (const b of this.barriers) {
      if (!b.broken && Math.hypot(b.x - p.x, b.z - p.z) < b.radius + 3.8) {
        this.state.nearbyAction = {
          type: 'barrier',
          label: 'SMASH BARRIER',
          sublabel: `${Math.ceil(b.health)} HP left`,
        };
        return;
      }
    }

    // 3. Scrooge encounter prompt / campaign auto-spawn
    const scroogeDistance = Math.hypot(p.x - SCROOGE_CONFIG.plazaX, p.z - SCROOGE_CONFIG.plazaZ);
    if (!this.scroogeSpawned && !this.state.scroogeDefeated) {
      if (this.state.mode === 'campaign' && this.state.missionIndex === 3 && scroogeDistance < SCROOGE_CONFIG.aggroRadius) {
        this.scroogeSpawned = true;
        this.spawnEnemy('scrooge', SCROOGE_CONFIG.spawnX, SCROOGE_CONFIG.spawnZ);
        this.cb.onFloat('🪙 SCROOGE DEMANDS PAYMENT!', '#fbbf24', 1.55);
        return;
      }
      if (this.state.mode === 'zen' && scroogeDistance < 14) {
        this.state.nearbyAction = {
          type: 'awaken_scrooge',
          label: 'CONFRONT SCROOGE',
          sublabel: "Scrooge's Toll Plaza",
        };
        return;
      }
    }

    // 4. Frost King awaken prompt in Free Roam or Domain
    if (!this.kingSpawned && !this.state.bossDefeated && p.z < -58 && Math.abs(p.x) < 22) {
      if (this.state.mode === 'zen' || this.state.missionIndex >= 4) {
        this.state.nearbyAction = {
          type: 'awaken_boss',
          label: 'AWAKEN FROST KING',
          sublabel: "Frost King's Domain",
        };
        return;
      }
    }

    // 4. Krampus awaken prompt near Krampus Toyhouse Lair
    if (
      !this.krampusSpawned &&
      !this.state.krampusDefeated &&
      Math.hypot(p.x - KRAMPUS_CONFIG.lairX, p.z - KRAMPUS_CONFIG.lairZ) < 16 &&
      (this.state.mode === 'zen' || this.state.bossDefeated)
    ) {
      this.state.nearbyAction = {
        type: 'awaken_krampus',
        label: 'CHALLENGE KRAMPUS',
        sublabel: 'Krampus Toyhouse Lair',
      };
      return;
    }

    // 5. Optional endgame Whiteout Warden encounter
    if (
      !this.whiteoutWardenSpawned &&
      !this.state.whiteoutWardenDefeated &&
      Math.hypot(p.x - WHITEOUT_WARDEN_CONFIG.sanctumX, p.z - WHITEOUT_WARDEN_CONFIG.sanctumZ) < 15 &&
      (this.state.mode === 'zen' || this.state.krampusDefeated)
    ) {
      this.state.nearbyAction = {
        type: 'awaken_whiteout',
        label: 'CHALLENGE WHITEOUT WARDEN',
        sublabel: 'The Last Blizzard Sanctum',
      };
      return;
    }

    // 6. Supply crate nearby?
    for (const c of this.crates) {
      if (!c.broken && Math.hypot(c.x - p.x, c.z - p.z) < 4.2) {
        this.state.nearbyAction = {
          type: 'crate',
          label: 'OPEN CRATE',
          sublabel: c.hasHeal ? 'Warm Cocoa + Coins' : 'Supply Coins',
        };
        return;
      }
    }

    this.state.nearbyAction = null;
  }

  /**
   * Expose physical collision blockers (houses + unbroken barriers) for GameEngine
   */
  public getBlockingObstacles(): Array<{ x: number; z: number; radius: number; name: string }> {
    const list: Array<{ x: number; z: number; radius: number; name: string }> = [];
    for (const h of this.houses) {
      list.push({ x: h.x, z: h.z, radius: 3.1, name: h.name });
    }
    for (const b of this.barriers) {
      if (!b.broken) {
        list.push({ x: b.x, z: b.z, radius: b.radius, name: b.label });
      }
    }
    return list;
  }

  /**
   * Heated plow ramming can also chip snow barriers directly!
   */
  public checkVehicleBarrierRam(x: number, z: number, speed: number, hasHeatedBlade: boolean) {
    if (Math.abs(speed) < 3.0) return;
    for (const b of this.barriers) {
      if (b.broken) continue;
      if (Math.hypot(b.x - x, b.z - z) < b.radius + 1.8) {
        this.damageBarrier(b, hasHeatedBlade ? 35 : 15);
      }
    }
    for (const c of this.crates) {
      if (!c.broken && Math.hypot(c.x - x, c.z - z) < 2.2) {
        this.breakCrate(c);
      }
    }
  }

  private applyMissionText(index: number) {
    this.state.missionIndex = index;
    const storyDefs = [
      {
        title: 'The Frozen Village',
        obj: 'Rescue 2 Village neighbors and defeat 4 Snowmen.',
        beat: 'Frostpine is frozen solid. Rescue trapped neighbors around Village Square!',
      },
      {
        title: 'Something in the Forest',
        obj: 'Follow giant footprints east into Pine Forest and defeat 8 enemies.',
        beat: 'Giant tracks lead into Pine Forest! Rescue Ranger Higgins and push forward!',
      },
      {
        title: 'The Abominable',
        obj: 'Break into Abominable Mountain (North) and defeat Gorg the Brute!',
        beat: 'Smash the Mountain Pass Barrier and defeat Gorg the Abominable Brute!',
      },
      {
        title: 'The Toll Collector',
        obj: 'Approach Scrooge’s toll plaza and defeat Scrooge the Toll Collector.',
        beat: 'Scrooge has fenced off the mountain road and charges 500 coins per flake!',
      },
      {
        title: 'The Frozen Mountain',
        obj: 'Rescue the Mountain Hermit (4+ total rescues) and breach the North Gate!',
        beat: 'With Scrooge gone, the last mountain barricades can be broken safely.',
      },
      {
        title: 'Rise of the Frost King',
        obj: 'Enter the northern Ice Arena and shatter the Frost King!',
        beat: 'A colossal living cube of ancient ice rules the mountain peak.',
      },
      {
        title: 'A Warm Dawn',
        obj: 'Defeat Krampus, restore winter fun, and welcome the spring melt.',
        beat: 'Krampus stole the town’s toys and celebration. End the winter curse and bring back the laughter.',
      },
    ];
    const d = storyDefs[clamp(index, 0, storyDefs.length - 1)];
    this.state.missionTitle = d.title;
    this.state.objective = d.obj;
    this.state.storyBeat = d.beat;
  }

  private tryAdvanceCampaign() {
    if (this.state.mode !== 'campaign') return;
    const p = this.cb.getPlayer();

    if (this.state.missionIndex === 0 && this.state.rescuedNeighbors >= 2 && this.state.defeatedSnowmen >= 4) {
      this.advanceMission(1);
    } else if (
      this.state.missionIndex === 1 &&
      this.state.defeatedSnowmen + this.state.defeatedBigfoots >= 8 &&
      this.state.rescuedNeighbors >= 3
    ) {
      this.advanceMission(2);
    } else if (this.state.missionIndex === 2 && this.state.minibossDefeated) {
      this.advanceMission(3);
    } else if (this.state.missionIndex === 3 && this.state.scroogeDefeated) {
      this.advanceMission(4);
    } else if (
      this.state.missionIndex === 4 &&
      this.state.rescuedNeighbors >= 4 &&
      this.barriers.every((b) => b.broken)
    ) {
      this.advanceMission(5);
    } else if (this.state.missionIndex === 5 && !this.kingSpawned && !this.state.bossDefeated && p.z < -56) {
      this.kingSpawned = true;
      this.spawnEnemy('frostKing', 0, -76);
      this.cb.onFloat('👑 THE FROST KING HAS AWAKENED!', '#67e8f9', 1.7);
    } else if (this.state.missionIndex === 5 && this.state.bossDefeated && !this.state.krampusDefeated) {
      this.advanceMission(6);
      if (!this.krampusSpawned) {
        this.krampusSpawned = true;
        this.spawnEnemy('krampus', KRAMPUS_CONFIG.spawnX, KRAMPUS_CONFIG.spawnZ);
      }
    } else if (this.state.missionIndex === 6 && !this.krampusSpawned && !this.state.krampusDefeated) {
      this.krampusSpawned = true;
      this.spawnEnemy('krampus', KRAMPUS_CONFIG.spawnX, KRAMPUS_CONFIG.spawnZ);
    }
  }

  private advanceMission(nextIndex: number) {
    if (this.state.missionIndex >= nextIndex) return;
    this.applyMissionText(nextIndex);
    this.persistStory();
    this.cb.onMissionComplete(nextIndex);
    soundManager.playUpgradeFanfare();
    this.cb.onFloat(`📜 CHAPTER ${nextIndex + 1}: ${this.state.missionTitle}`, '#fbbf24', 1.3);
  }

  private persistStory() {
    if (this.state.mode !== 'campaign') return;
    updateSaveData({
      story: {
        missionIndex: this.state.missionIndex,
        rescuedHouseIds: this.houses.filter((h) => h.rescued).map((h) => h.id),
        clearedBarrierIds: this.barriers.filter((b) => b.broken).map((b) => b.id),
        bigfootMinibossDefeated: this.state.minibossDefeated,
        bossDefeated: this.state.bossDefeated,
        scroogeDefeated: this.state.scroogeDefeated,
        krampusDefeated: this.state.krampusDefeated,
        whiteoutWardenDefeated: this.state.whiteoutWardenDefeated,
      },
    });
  }

  public getState(): AdventureState {
    return { ...this.state };
  }

  public reset(keepStory: boolean = false) {
    this.enemies.forEach((e) => this.scene.remove(e.mesh));
    this.enemies = [];
    this.projectilePool.forEach((p) => {
      p.active = false;
      p.mesh.visible = false;
    });
    this.ringPool.forEach((r) => {
      r.active = false;
      r.mesh.visible = false;
    });
    this.slashPool.forEach((s) => {
      s.active = false;
      s.mesh.visible = false;
    });

    if (!keepStory) {
      this.rescuedVillagers.forEach((v) => this.scene.remove(v));
      this.rescuedVillagers = [];
      this.houses.forEach((h) => {
        h.rescued = false;
        h.sealMesh.visible = true;
      });
      this.barriers.forEach((b) => {
        b.broken = false;
        b.health = b.maxHealth;
        b.mesh.scale.set(1, 1, 1);
        b.mesh.visible = true;
      });
      this.state.defeatedSnowmen = 0;
      this.state.defeatedBigfoots = 0;
      this.state.minibossDefeated = false;
      this.state.rescuedNeighbors = 0;
      this.state.bossDefeated = false;
      this.state.scroogeDefeated = false;
      this.state.krampusDefeated = false;

      this.state.whiteoutWardenDefeated = false;
      this.applyMissionText(0);
    }

    this.crates.forEach((c) => {
      c.broken = false;
      c.mesh.visible = true;
    });
    this.state.bossVisible = false;
    this.state.bossKind = null;
    this.state.bossHealth = 0;
    this.state.bossMaxHealth = 0;
    this.kingSpawned = false;
    this.krampusSpawned = false;

    this.scroogeSpawned = false;

    this.whiteoutWardenSpawned = false;
    this.minibossSpawned = false;
    this.state.bossShieldActive = false;
    this.state.scroogeSoldiersAlive = 0;
    this.restoreFullHealth();
    this.spawnInitialWaves();
  }

  public dispose() {
    this.enemies.forEach((e) => {
      e.mesh.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      this.scene.remove(e.mesh);
    });
    this.projectilePool.forEach((p) => {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    });
    this.ringPool.forEach((r) => {
      this.scene.remove(r.mesh);
      (r.mesh.material as THREE.Material).dispose();
    });
    this.slashPool.forEach((s) => {
      this.scene.remove(s.mesh);
      (s.mesh.material as THREE.Material).dispose();
    });
    this.houses.forEach((h) => {
      this.scene.remove(h.mesh);
      this.scene.remove(h.sealMesh);
    });
    this.barriers.forEach((b) => this.scene.remove(b.mesh));
    this.crates.forEach((c) => this.scene.remove(c.mesh));
    this.worldDecor.forEach((d) => this.scene.remove(d));
    this.rescuedVillagers.forEach((v) => this.scene.remove(v));

    this.enemies = [];
    this.projectilePool = [];
    this.ringPool = [];
    this.slashPool = [];
    this.houses = [];
    this.barriers = [];
    this.crates = [];
    this.worldDecor = [];
    this.rescuedVillagers = [];
  }
}
