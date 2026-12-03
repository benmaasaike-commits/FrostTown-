import * as THREE from 'three';
import { createCozyCottage } from './proceduralModels';
import { COMBAT_CONFIG, ENEMY_SPAWNS, ENEMY_STATS, GAMEPLAY_CONFIG, MISSION_CONFIGS, RESCUE_HOUSES, STORY_BEATS } from './gameConfig';
import { loadSaveData, updateSaveData } from './persistence';

export type AdventureEnemyKind = 'snowman' | 'bigfoot' | 'frostKing' | 'krampus';

interface Enemy {
  id: string;
  kind: AdventureEnemyKind;
  mesh: THREE.Group;
  x: number;
  z: number;
  health: number;
  maxHealth: number;
  attackCooldown: number;
  hitCooldown: number;
  stun: number;
  wanderPhase: number;
  dead: boolean;
}

interface Projectile {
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

interface RescueHouse {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  rescued: boolean;
  name: string;
}

export interface AdventureState {
  missionIndex: number;
  missionTitle: string;
  objective: string;
  storyBeat: string;
  defeatedSnowmen: number;
  defeatedBigfoots: number;
  rescuedNeighbors: number;
  totalNeighbors: number;
  enemiesAlive: number;
  bossVisible: boolean;
  bossKind: 'frostKing' | 'krampus' | null;
  bossName: string;
  bossHealth: number;
  bossMaxHealth: number;
  bossPhase: 1 | 2 | 3 | 4;
  frostKingDefeated: boolean;
  krampusDefeated: boolean;
  playerHealth: number;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function forwardDistance(dx: number, dz: number, angle: number) {
  const fx = Math.sin(angle);
  const fz = Math.cos(angle);
  return dx * fx + dz * fz;
}

function makeSnowman(): THREE.Group {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.85 });
  const hat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), white);
  body.position.y = 0.72;
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), white);
  chest.position.y = 1.45;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), white);
  head.position.y = 2.05;

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), dark);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.15, 2.1, 0.36);
  eyeR.position.set(0.15, 2.1, 0.36);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 8), orange);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 2.03, 0.4);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.09, 12), hat);
  brim.position.y = 2.42;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.42, 12), hat);
  crown.position.y = 2.64;

  g.add(body, chest, head, eyeL, eyeR, nose, brim, crown);

  const armMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 1 });
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 6), armMat);
    arm.rotation.z = side * 1.05;
    arm.position.set(side * 0.62, 1.35, 0);
    g.add(arm);
  }
  return g;
}

function makeBigfoot(): THREE.Group {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 1 });
  const belly = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.95 });
  const ice = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 0.3 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10), fur);
  torso.scale.set(1.05, 1.25, 0.8);
  torso.position.y = 1.25;
  const bellyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.63, 12, 10), belly);
  bellyMesh.scale.z = 0.48;
  bellyMesh.position.set(0, 1.25, 0.72);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), fur);
  head.position.y = 2.55;
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.18), ice);
  brow.position.set(0, 2.65, 0.58);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 1.15, 4, 8), fur);
    arm.rotation.z = side * 0.35;
    arm.position.set(side * 0.95, 1.35, 0.05);
    g.add(arm);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), fur);
    foot.scale.set(1.35, 0.55, 1.55);
    foot.position.set(side * 0.48, 0.35, 0.35);
    g.add(foot);
  }

  g.add(torso, bellyMesh, head, brow);
  return g;
}

function makeFrostKing(): THREE.Group {
  const g = new THREE.Group();
  const ice = new THREE.MeshPhysicalMaterial({
    color: 0x9fe8ff,
    roughness: 0.12,
    metalness: 0.05,
    transmission: 0.12,
    thickness: 0.5,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.35,
  });
  const darkIce = new THREE.MeshStandardMaterial({
    color: 0x0f4c81,
    roughness: 0.22,
    emissive: 0x0369a1,
    emissiveIntensity: 0.2,
  });

  const cube = new THREE.Mesh(new THREE.BoxGeometry(5.8, 5.8, 5.8), ice);
  cube.position.y = 3.1;
  cube.rotation.set(0.06, Math.PI / 4, -0.04);

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), darkIce);
  const eye2 = eye.clone();
  eye.position.set(-0.95, 3.5, 2.62);
  eye2.position.set(0.95, 3.5, 2.62);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.65), darkIce);
  core.position.set(0, 2.6, 2.78);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.7, 6), darkIce);
  crown.position.y = 6.6;

  g.add(cube, eye, eye2, core, crown);
  return g;
}

function makeKrampus(): THREE.Group {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0x5b1f20, roughness: 0.98 });
  const belly = new THREE.MeshStandardMaterial({ color: 0x9f3b3d, roughness: 0.92 });
  const horn = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.68, metalness: 0.08 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x24130f, roughness: 0.88 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.75 });
  const ember = new THREE.MeshStandardMaterial({ color: 0xfef2f2, emissive: 0xef4444, emissiveIntensity: 1.4 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 12), fur);
  torso.scale.set(1.0, 1.3, 0.8);
  torso.position.y = 1.3;

  const bellyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), belly);
  bellyMesh.scale.z = 0.5;
  bellyMesh.position.set(0, 1.28, 0.68);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 12), fur);
  head.position.y = 2.65;

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), ember);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.22, 2.72, 0.64);
  eyeR.position.set(0.22, 2.72, 0.64);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), belly);
  snout.scale.z = 1.25;
  snout.position.set(0, 2.43, 0.58);

  for (const side of [-1, 1]) {
    const hornMesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 8), horn);
    hornMesh.position.set(side * 0.46, 3.3, -0.02);
    hornMesh.rotation.z = side * -0.28;
    g.add(hornMesh);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.1, 4, 8), fur);
    arm.rotation.z = side * 0.38;
    arm.position.set(side * 0.92, 1.45, 0.04);
    g.add(arm);

    const hoof = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), leather);
    hoof.scale.set(1.2, 0.7, 1.45);
    hoof.position.set(side * 0.52, 0.36, 0.3);
    g.add(hoof);
  }

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.09, 8, 24), leather);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.4;

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), brass);
  bell.position.set(0, 1.35, 0.82);
  const bellCut = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.03, 0.08, 10), leather);
  bellCut.position.set(0, 1.29, 0.82);

  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), leather);
  sack.scale.set(1.0, 1.25, 0.75);
  sack.position.set(-1.02, 1.25, -0.05);
  sack.rotation.z = -0.2;

  const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 12), brass);
  sackTie.position.set(-1.02, 2.0, -0.05);
  sackTie.rotation.y = Math.PI / 2;

  g.add(torso, bellyMesh, head, eyeL, eyeR, snout, belt, bell, bellCut, sack, sackTie);
  return g;
}

export class AdventureSystem {
  public readonly state: AdventureState = {
    missionIndex: 0,
    missionTitle: 'The Frozen Village',
    objective: 'Rescue 2 neighbors and defeat 5 Snowmen.',
    storyBeat: STORY_BEATS.opening,
    defeatedSnowmen: 0,
    defeatedBigfoots: 0,
    rescuedNeighbors: 0,
    totalNeighbors: RESCUE_HOUSES.length,
    enemiesAlive: 0,
    bossVisible: false,
    bossKind: null,
    bossName: '',
    bossHealth: 0,
    bossMaxHealth: 0,
    bossPhase: 1,
    frostKingDefeated: false,
    krampusDefeated: false,
    playerHealth: GAMEPLAY_CONFIG.baseHealth,
  };

  private scene: THREE.Scene;
  private getPlayer: () => { x: number; z: number; angle: number };
  private onFloat: (text: string, color?: string, scale?: number) => void;
  private onReward: (coins: number) => void;
  private onMissionComplete: (index: number) => void;
  private onPlayerDefeated: () => void;

  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private houses: RescueHouse[] = [];
  private attackCooldown = 0;
  private specialCooldown = 0;
  private storyCooldown = 0;
  private playerHitCooldown = 0;
  private kingSpawned = false;
  private krampusSpawned = false;
  private nextEnemyId = 0;
  private lastBossPhase: 1 | 2 | 3 | 4 = 1;

  constructor(
    scene: THREE.Scene,
    getPlayer: () => { x: number; z: number; angle: number },
    onFloat: (text: string, color?: string, scale?: number) => void,
    onReward: (coins: number) => void,
    onMissionComplete: (index: number) => void,
    onPlayerDefeated: () => void = () => {}
  ) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.onFloat = onFloat;
    this.onReward = onReward;
    this.onMissionComplete = onMissionComplete;
    this.onPlayerDefeated = onPlayerDefeated;
    this.buildRescueHouses();
    this.restoreSavedProgress();
    this.spawnWave();
  }

  private restoreSavedProgress() {
    const saved = loadSaveData().story;
    this.state.missionIndex = Math.max(0, Math.min(4, saved.missionIndex));
    this.state.frostKingDefeated = Boolean(saved.frostKingDefeated);
    this.state.krampusDefeated = Boolean(saved.krampusDefeated);
    for (const house of this.houses) {
      if (saved.rescuedHouseIds.includes(house.id)) {
        house.rescued = true;
        this.state.rescuedNeighbors += 1;
      }
    }
    if (this.state.missionIndex > 0) {
      const mission = MISSION_CONFIGS[Math.min(this.state.missionIndex, MISSION_CONFIGS.length - 1)];
      this.state.missionTitle = mission.title;
      this.state.objective = mission.description;
    }
  }

  private persistStory() {
    updateSaveData({
      story: {
        missionIndex: this.state.missionIndex,
        rescuedHouseIds: this.houses.filter((house) => house.rescued).map((house) => house.id),
        frostKingDefeated: this.state.frostKingDefeated,
        krampusDefeated: this.state.krampusDefeated,
      },
    });
  }

  private buildRescueHouses() {
    RESCUE_HOUSES.slice(0, 6).forEach((d, i) => {
      const mesh = createCozyCottage(i % 3);
      mesh.position.set(d.x, 0, d.z);
      mesh.scale.setScalar(0.95);
      this.scene.add(mesh);
      this.houses.push({ id: d.id, mesh, x: d.x, z: d.z, rescued: false, name: d.name });
    });
  }

  private spawnEnemy(kind: AdventureEnemyKind, x: number, z: number) {
    const mesh =
      kind === 'snowman'
        ? makeSnowman()
        : kind === 'bigfoot'
          ? makeBigfoot()
          : kind === 'frostKing'
            ? makeFrostKing()
            : makeKrampus();
    const stats = ENEMY_STATS[kind];
    const hp = stats.hp;
    const scale = stats.scale;
    mesh.scale.setScalar(scale);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    const enemy: Enemy = {
      id: `enemy_${this.nextEnemyId++}`,
      kind,
      mesh,
      x,
      z,
      health: hp,
      maxHealth: hp,
      attackCooldown: 0.3 + Math.random(),
      hitCooldown: 0,
      stun: 0,
      wanderPhase: Math.random() * Math.PI * 2,
      dead: false,
    };
    this.enemies.push(enemy);

    if (kind === 'frostKing' || kind === 'krampus') {
      this.state.bossVisible = true;
      this.state.bossKind = kind;
      this.state.bossName = stats.name;
      this.state.bossHealth = hp;
      this.state.bossMaxHealth = hp;
      this.state.bossPhase = 1;
      this.lastBossPhase = 1;
      this.state.storyBeat =
        kind === 'frostKing'
          ? 'The mountain moves. The Frost King has awakened.'
          : 'A sack full of stolen toys swings in the storm. Krampus is stealing the winter fun.';
    }
  }

  private spawnWave() {
    ENEMY_SPAWNS.snowmen.forEach((p) => this.spawnEnemy('snowman', p[0], p[1]));
    ENEMY_SPAWNS.bigfoots.forEach((p) => this.spawnEnemy('bigfoot', p[0], p[1]));
  }

  public update(dt: number) {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    this.storyCooldown = Math.max(0, this.storyCooldown - dt);
    this.playerHitCooldown = Math.max(0, this.playerHitCooldown - dt);
    if (this.playerHitCooldown === 0 && this.state.playerHealth < 100) {
      this.state.playerHealth = Math.min(GAMEPLAY_CONFIG.baseHealth, this.state.playerHealth + dt * 5);
    }

    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateRescuePrompts();
    this.tryAdvanceMission();

    if (
      !this.kingSpawned &&
      !this.state.frostKingDefeated &&
      this.state.missionIndex >= 2 &&
      this.state.defeatedBigfoots >= 2 &&
      this.state.rescuedNeighbors >= 4
    ) {
      this.kingSpawned = true;
      this.onFloat('👑 THE FROST KING IS AWAKE!', '#67e8f9', 1.8);
      this.onFloat('Reach the frozen mountain!', '#f8fafc', 1.2);
      this.spawnEnemy('frostKing', 0, -42);
    }

    if (
      !this.krampusSpawned &&
      this.state.missionIndex >= 3 &&
      this.state.frostKingDefeated &&
      !this.state.krampusDefeated
    ) {
      this.krampusSpawned = true;
      this.onFloat('🔔 KRAMPUS HAS STOLEN THE WINTER FUN!', '#fb7185', 1.8);
      this.onFloat('Recover the toys and stop the Fun-Stealer!', '#fde68a', 1.2);
      this.spawnEnemy('krampus', GAMEPLAY_CONFIG.krampusSpawn[0], GAMEPLAY_CONFIG.krampusSpawn[1]);
    }

    this.state.enemiesAlive = this.enemies.filter(e => !e.dead).length;
    if (this.state.bossVisible && this.state.bossKind) {
      const boss = this.enemies.find(e => e.kind === this.state.bossKind && !e.dead);
      this.state.bossHealth = boss?.health ?? 0;
      if (boss) {
        const ratio = boss.health / Math.max(1, boss.maxHealth);
        const phase: 1 | 2 | 3 | 4 = ratio > 0.75 ? 1 : ratio > 0.5 ? 2 : ratio > 0.25 ? 3 : 4;
        this.state.bossPhase = phase;
        if (phase !== this.lastBossPhase) {
          this.lastBossPhase = phase;
          if (boss.kind === 'frostKing') {
            const phaseMessages: Record<1 | 2 | 3 | 4, string> = {
              1: 'THE FROST KING AWAKENS!',
              2: 'PHASE 2 — THE KING CALLS THE STORM!',
              3: 'PHASE 3 — THE ICE IS CRACKING!',
              4: 'FINAL PHASE — THE MELTDOWN!',
            };
            this.onFloat(phaseMessages[phase], '#67e8f9', phase === 4 ? 1.7 : 1.4);
            if (phase === 2 || phase === 3) {
              this.spawnEnemy('snowman', boss.x + (phase === 2 ? 5 : -5), boss.z + 3);
            }
            if (phase === 4) {
              this.spawnEnemy('bigfoot', boss.x + 7, boss.z);
            }
          } else {
            const phaseMessages: Record<1 | 2 | 3 | 4, string> = {
              1: 'KRAMPUS HAS ARRIVED!',
              2: 'PHASE 2 — THE TOYS TAKE FLIGHT!',
              3: 'PHASE 3 — MISCHIEF UNLEASHED!',
              4: 'FINAL PHASE — SAVE WINTER FUN!',
            };
            this.onFloat(phaseMessages[phase], '#fb7185', phase === 4 ? 1.75 : 1.4);
            if (phase === 2) {
              this.spawnEnemy('snowman', boss.x - 5, boss.z + 3);
            }
            if (phase === 3) {
              this.spawnEnemy('bigfoot', boss.x + 5, boss.z);
            }
            if (phase === 4) {
              this.spawnEnemy('snowman', boss.x + 4, boss.z - 4);
              this.spawnEnemy('snowman', boss.x - 4, boss.z - 4);
            }
          }
        }
      }
    }
  }

  private updateEnemies(dt: number) {
    const player = this.getPlayer();

    for (const e of this.enemies) {
      if (e.dead) continue;
      e.attackCooldown -= dt;
      e.hitCooldown = Math.max(0, e.hitCooldown - dt);
      e.stun = Math.max(0, e.stun - dt);

      const dx = player.x - e.x;
      const dz = player.z - e.z;
      const dist = Math.hypot(dx, dz);
      const enemyTuning = COMBAT_CONFIG.enemies[e.kind];
      const chaseRange = enemyTuning.chaseRange;

      if (e.stun <= 0 && dist < chaseRange) {
        const speed = enemyTuning.speed;
        if (dist > 3.0) {
          e.x += (dx / Math.max(0.001, dist)) * speed * dt;
          e.z += (dz / Math.max(0.001, dist)) * speed * dt;
        } else if (e.attackCooldown <= 0) {
          const isBoss = e.kind === 'frostKing' || e.kind === 'krampus';
          const phaseBonus = isBoss ? (this.state.bossPhase - 1) * 5 : 0;
          e.attackCooldown = isBoss
            ? Math.max(0.55, enemyTuning.attackCooldown - (this.state.bossPhase - 1) * 0.12)
            : enemyTuning.attackCooldown;
          const dmg = enemyTuning.damage + phaseBonus;
          this.state.playerHealth = Math.max(0, this.state.playerHealth - dmg);
          this.playerHitCooldown = 1.0;
          const attackLabel = e.kind === 'frostKing' ? '❄️ FROST BLAST' : e.kind === 'krampus' ? '🔔 MISCHIEF STRIKE' : '💥 HIT';
          this.onFloat(`${attackLabel}! -${dmg}`, '#fda4af', 1.0);
          if (this.state.playerHealth <= 0) {
            this.state.playerHealth = 0;
            this.onReward(-50);
            this.onFloat('💫 KNOCKED OUT! -50 🪙', '#f87171', 1.25);
            this.onPlayerDefeated();
          }
        }
      } else {
        const t = performance.now() * 0.00045 + e.wanderPhase;
        e.x += Math.cos(t) * dt * 0.35;
        e.z += Math.sin(t * 1.13) * dt * 0.35;
      }

      e.x = clamp(e.x, -46, 46);
      e.z = clamp(e.z, -46, 46);
      e.mesh.position.x = e.x;
      e.mesh.position.z = e.z;

      if (e.kind === 'frostKing' || e.kind === 'krampus') {
        e.mesh.rotation.y += dt * 0.3;
        e.mesh.position.y = 0.6 + Math.sin(performance.now() * 0.0012) * 0.25;
      } else {
        e.mesh.rotation.y = Math.atan2(player.x - e.x, player.z - e.z);
        e.mesh.position.y = e.kind === 'snowman' ? 0.03 : 0.06 + Math.sin(performance.now() * 0.004 + e.wanderPhase) * 0.04;
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vy -= COMBAT_CONFIG.projectileGravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.z += dt * 5;

      let hit = false;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - p.x, e.z - p.z);
        const isBoss = e.kind === 'frostKing' || e.kind === 'krampus';
        const vertical = Math.abs((isBoss ? 2.8 : 1.2) - p.y);
        if (d < (isBoss ? 3.4 : 1.6) && vertical < 2.4) {
          this.damageEnemy(e, p.damage, 0.35);
          hit = true;
          break;
        }
      }

      if (hit || p.life <= 0 || p.y < 0.1) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  public attack() {
    if (this.attackCooldown > 0) return;
    this.attackCooldown = COMBAT_CONFIG.player.meleeCooldown;

    const p = this.getPlayer();
    const fx = Math.sin(p.angle);
    const fz = Math.cos(p.angle);

    let hitCount = 0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x;
      const dz = e.z - p.z;
      const d = Math.hypot(dx, dz);
      const forward = forwardDistance(dx, dz, p.angle);
      const lateral = Math.abs(-fz * dx + fx * dz);
      const isBoss = e.kind === 'frostKing' || e.kind === 'krampus';
      const reach = isBoss ? 5.5 : 3.7;
      if (d < reach && forward > -1 && lateral < reach * 0.8) {
        const damage = e.kind === 'snowman'
          ? COMBAT_CONFIG.player.meleeSnowmanDamage
          : e.kind === 'bigfoot'
            ? COMBAT_CONFIG.player.meleeBigfootDamage
            : e.kind === 'frostKing'
              ? COMBAT_CONFIG.player.meleeFrostKingDamage
              : COMBAT_CONFIG.player.meleeKrampusDamage;
        this.damageEnemy(e, damage, COMBAT_CONFIG.meleeKnockback);
        e.stun = e.kind === 'snowman' ? 0.45 : 0.7;
        hitCount++;
      }
    }

    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.18, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.5 })
    );
    blade.position.set(p.x + fx * 2.1, 0.9, p.z + fz * 2.1);
    blade.rotation.y = p.angle;
    this.scene.add(blade);
    setTimeout(() => {
      this.scene.remove(blade);
      blade.geometry.dispose();
      (blade.material as THREE.Material).dispose();
    }, 110);

    this.onFloat(hitCount > 0 ? `❄️ PLOW SMASH ×${hitCount}!` : 'SWOOSH!', '#f8fafc', 1.15);
  }

  public throwSnowball() {
    if (this.attackCooldown > 0) return;
    this.attackCooldown = COMBAT_CONFIG.player.snowballCooldown;

    const p = this.getPlayer();
    const fx = Math.sin(p.angle);
    const fz = Math.cos(p.angle);

    const mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.34, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
    );
    mesh.position.set(p.x + fx * 2.3, 1.25, p.z + fz * 2.3);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      x: mesh.position.x,
      y: mesh.position.y,
      z: mesh.position.z,
      vx: fx * COMBAT_CONFIG.player.snowballSpeed,
      vy: COMBAT_CONFIG.player.snowballVerticalVelocity,
      vz: fz * COMBAT_CONFIG.player.snowballSpeed,
      life: COMBAT_CONFIG.player.snowballLife,
      damage: COMBAT_CONFIG.player.snowballDamage,
    });
    this.onFloat('☃️ SNOWBALL!', '#bae6fd', 1.05);
  }

  public special() {
    if (this.specialCooldown > 0) return;
    this.specialCooldown = COMBAT_CONFIG.player.specialCooldown;

    const p = this.getPlayer();
    let hits = 0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d < COMBAT_CONFIG.player.specialRadius) {
        const specialDamage = e.kind === 'frostKing' || e.kind === 'krampus'
          ? COMBAT_CONFIG.player.specialBossDamage
          : COMBAT_CONFIG.player.specialEnemyDamage;
        this.damageEnemy(e, specialDamage, COMBAT_CONFIG.meleeKnockback);
        e.stun = 1.3;
        hits++;
      }
    }

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(7.4, 0.22, 8, 40),
      new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0284c7, emissiveIntensity: 0.8 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(p.x, 0.25, p.z);
    this.scene.add(ring);

    const start = performance.now();
    const animate = () => {
      const t = (performance.now() - start) / 360;
      ring.scale.setScalar(1 + t * 0.25);
      (ring.material as THREE.MeshStandardMaterial).opacity = 1 - Math.min(1, t);
      (ring.material as THREE.MeshStandardMaterial).transparent = true;
      if (t < 1) requestAnimationFrame(animate);
      else {
        this.scene.remove(ring);
        ring.geometry.dispose();
        (ring.material as THREE.Material).dispose();
      }
    };
    animate();

    this.onFloat(hits > 0 ? `⚡ FROSTBURST ×${hits}!` : '⚡ FROSTBURST!', '#67e8f9', 1.35);
  }

  public rescueNearest() {
    const p = this.getPlayer();
    const target = this.houses.find(h => !h.rescued && Math.hypot(h.x - p.x, h.z - p.z) < GAMEPLAY_CONFIG.rescueDistance);
    if (!target) {
      this.onFloat('🏠 Find a house with trapped neighbors!', '#fde68a', 0.95);
      return false;
    }

    const nearbyHostiles = this.enemies.some(e => !e.dead && Math.hypot(e.x - target.x, e.z - target.z) < GAMEPLAY_CONFIG.rescueEnemyDistance);
    if (nearbyHostiles) {
      this.onFloat('⚠️ Clear the Snowmen around the house first!', '#fb7185', 0.95);
      return false;
    }

    target.rescued = true;
    target.mesh.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        (obj.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x16a34a);
        (obj.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.12;
      }
    });

    this.state.rescuedNeighbors++;
    this.persistStory();
    this.onReward(GAMEPLAY_CONFIG.rescueRewardCoins);
    this.onFloat(`❤️ ${target.name} rescued! +${GAMEPLAY_CONFIG.rescueRewardCoins} 🪙`, '#4ade80', 1.15);
    this.state.storyBeat =
      this.state.rescuedNeighbors >= 3
        ? STORY_BEATS.afterFirstRescues
        : 'The village is counting on you. Keep going!';
    return true;
  }

  private damageEnemy(enemy: Enemy, amount: number, knockback: number) {
    if (enemy.dead || enemy.hitCooldown > 0) return;
    enemy.hitCooldown = 0.08;
    enemy.health = Math.max(0, enemy.health - amount);

    const p = this.getPlayer();
    const dx = enemy.x - p.x;
    const dz = enemy.z - p.z;
    const len = Math.max(0.001, Math.hypot(dx, dz));
    enemy.x += (dx / len) * knockback;
    enemy.z += (dz / len) * knockback;
    enemy.mesh.position.set(enemy.x, enemy.mesh.position.y, enemy.z);

    if (enemy.kind === 'frostKing' || enemy.kind === 'krampus') {
      this.state.bossHealth = enemy.health;
    }

    if (enemy.health <= 0) {
      enemy.dead = true;
      enemy.mesh.visible = false;
      const reward = enemy.kind === 'snowman'
        ? GAMEPLAY_CONFIG.snowmanRewardCoins
        : enemy.kind === 'bigfoot'
          ? GAMEPLAY_CONFIG.bigfootRewardCoins
          : enemy.kind === 'frostKing'
            ? GAMEPLAY_CONFIG.frostKingRewardCoins
            : GAMEPLAY_CONFIG.krampusRewardCoins;
      this.onReward(reward);

      if (enemy.kind === 'snowman') this.state.defeatedSnowmen++;
      if (enemy.kind === 'bigfoot') this.state.defeatedBigfoots++;

      if (enemy.kind === 'frostKing') {
        this.state.bossVisible = false;
        this.state.bossKind = null;
        this.state.frostKingDefeated = true;
        this.persistStory();
        this.state.storyBeat = STORY_BEATS.afterFrostKing;
        this.onFloat('👑 THE FROST KING HAS FALLEN!', '#fde68a', 1.6);
        this.onFloat('🔔 BUT KRAMPUS STOLE THE WINTER FUN!', '#fb7185', 1.35);
      } else if (enemy.kind === 'krampus') {
        this.state.bossVisible = false;
        this.state.bossKind = null;
        this.state.krampusDefeated = true;
        this.persistStory();
        this.state.storyBeat = STORY_BEATS.final;
        this.onFloat('🎁 KRAMPUS HAS FALLEN — WINTER FUN RESTORED!', '#fbbf24', 1.65);
      } else {
        this.onFloat(enemy.kind === 'bigfoot' ? `💥 BIGFOOT DOWN! +${GAMEPLAY_CONFIG.bigfootRewardCoins} 🪙` : `☃️ Snowman defeated! +${GAMEPLAY_CONFIG.snowmanRewardCoins} 🪙`, '#f8fafc', 1.0);
      }
    }
  }

  private updateRescuePrompts() {
    if (this.storyCooldown > 0) return;
    const p = this.getPlayer();
    for (const h of this.houses) {
      if (!h.rescued && Math.hypot(h.x - p.x, h.z - p.z) < 7) {
        this.storyCooldown = 4;
        this.onFloat(`🏠 ${h.name} needs help — tap RESCUE`, '#fde68a', 1.0);
        break;
      }
    }
  }

  private tryAdvanceMission() {
    if (this.state.missionIndex === 0 && this.state.rescuedNeighbors >= 2 && this.state.defeatedSnowmen >= 5) {
      this.completeMission(1, MISSION_CONFIGS[1].title, MISSION_CONFIGS[1].description, STORY_BEATS.afterVillage);
    } else if (this.state.missionIndex === 1 && this.state.defeatedBigfoots >= 2 && this.state.rescuedNeighbors >= 3) {
      this.completeMission(2, MISSION_CONFIGS[2].title, MISSION_CONFIGS[2].description, STORY_BEATS.mountain);
    } else if (this.state.missionIndex === 2 && this.state.rescuedNeighbors >= 4 && this.state.frostKingDefeated) {
      this.completeMission(3, MISSION_CONFIGS[3].title, MISSION_CONFIGS[3].description, STORY_BEATS.afterFrostKing);
    } else if (this.state.missionIndex === 3 && this.state.krampusDefeated) {
      this.completeMission(4, MISSION_CONFIGS[4].title, MISSION_CONFIGS[4].description, STORY_BEATS.final);
    }
  }

  private completeMission(index: number, title: string, objective: string, storyBeat: string) {
    if (this.state.missionIndex >= index) return;
    this.state.missionIndex = index;
    this.persistStory();
    this.state.missionTitle = title;
    this.state.objective = objective;
    this.state.storyBeat = storyBeat;
    this.onMissionComplete(index);
    this.onFloat(`📜 NEW MISSION: ${title}`, '#fbbf24', 1.25);
  }

  public getState(): AdventureState {
    return { ...this.state };
  }

  public reset() {
    this.enemies.forEach(e => this.scene.remove(e.mesh));
    this.projectiles.forEach(p => this.scene.remove(p.mesh));
    this.enemies = [];
    this.projectiles = [];
    this.houses.forEach(h => {
      h.rescued = false;
      h.mesh.visible = true;
    });

    const saved = loadSaveData().story;
    this.state.missionIndex = Math.max(0, Math.min(4, saved.missionIndex));
    this.state.missionTitle = MISSION_CONFIGS[this.state.missionIndex]?.title ?? MISSION_CONFIGS[0].title;
    this.state.objective = MISSION_CONFIGS[this.state.missionIndex]?.description ?? MISSION_CONFIGS[0].description;
    this.state.storyBeat = this.state.missionIndex >= 4
      ? STORY_BEATS.final
      : this.state.missionIndex >= 3
        ? 'The Frost King is gone. A darker thief has stolen the winter toys.'
        : 'Frostpine is under unnatural winter. Someone is controlling the storm.';
    this.state.defeatedSnowmen = 0;
    this.state.defeatedBigfoots = 0;
    this.state.rescuedNeighbors = 0;
    this.state.enemiesAlive = 0;
    this.state.bossVisible = false;
    this.state.bossKind = null;
    this.state.bossName = '';
    this.state.bossHealth = 0;
    this.state.bossMaxHealth = ENEMY_STATS.frostKing.hp;
    this.state.bossPhase = 1;
    this.lastBossPhase = 1;
    this.state.frostKingDefeated = Boolean(saved.frostKingDefeated);
    this.state.krampusDefeated = Boolean(saved.krampusDefeated);
    this.state.playerHealth = GAMEPLAY_CONFIG.baseHealth;
    this.kingSpawned = false;
    this.krampusSpawned = false;

    for (const house of this.houses) {
      if (saved.rescuedHouseIds.includes(house.id)) {
        house.rescued = true;
        house.mesh.traverse(obj => {
          if (obj instanceof THREE.Mesh) {
            (obj.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x16a34a);
            (obj.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.12;
          }
        });
        this.state.rescuedNeighbors += 1;
      }
    }

    this.spawnWave();
  }

  public dispose() {
    this.enemies.forEach(e => {
      e.mesh.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const material = obj.material;
          if (Array.isArray(material)) material.forEach(m => m.dispose());
          else material.dispose();
        }
      });
      this.scene.remove(e.mesh);
    });
    this.projectiles.forEach(p => {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    });
    this.houses.forEach(h => this.scene.remove(h.mesh));
    this.enemies = [];
    this.projectiles = [];
    this.houses = [];
  }
}
