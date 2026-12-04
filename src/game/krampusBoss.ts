import * as THREE from 'three';
import { soundManager } from '../audio/synthAudio';
import { haptics } from './haptics';

export const KRAMPUS_CONFIG = {
  name: 'KRAMPUS • THE FUN-STEALER',
  hp: 2600,
  scale: 1.2,
  radius: 2.6,
  rewardCoins: 3000,
  spawnX: 28,
  spawnZ: -64,
  lairX: 32,
  lairZ: -68,
} as const;

export interface KrampusMeshParts {
  group: THREE.Group;
  bell: THREE.Mesh;
  sack: THREE.Group;
}

export function createKrampusMesh(): KrampusMeshParts {
  const g = new THREE.Group();

  const fur = new THREE.MeshStandardMaterial({ color: 0x5b1f20, roughness: 0.96 });
  const belly = new THREE.MeshStandardMaterial({ color: 0x9f3b3d, roughness: 0.9 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.12 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x24130f, roughness: 0.85 });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.28,
    metalness: 0.78,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
  });
  const ember = new THREE.MeshStandardMaterial({
    color: 0xfef2f2,
    emissive: 0xef4444,
    emissiveIntensity: 1.6,
  });

  // Shaggy torso & crimson chest
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10), fur);
  torso.scale.set(1.05, 1.32, 0.84);
  torso.position.y = 1.45;
  torso.castShadow = true;

  const bellyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), belly);
  bellyMesh.scale.z = 0.48;
  bellyMesh.position.set(0, 1.42, 0.72);

  // Head, snout & glowing ember eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.74, 12, 10), fur);
  head.position.y = 2.82;
  head.castShadow = true;

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), ember);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.23, 2.9, 0.65);
  eyeR.position.set(0.23, 2.9, 0.65);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), belly);
  snout.scale.z = 1.25;
  snout.position.set(0, 2.6, 0.58);

  // Curved Horns + Brass Bands + Arms + Cloven Hooves
  for (const side of [-1, 1]) {
    const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.05, 8), hornMat);
    hornBase.position.set(side * 0.46, 3.5, -0.02);
    hornBase.rotation.z = side * -0.32;
    hornBase.rotation.x = -0.15;
    g.add(hornBase);

    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 7), hornMat);
    hornTip.position.set(side * 0.66, 3.96, 0.14);
    hornTip.rotation.z = side * 0.25;
    hornTip.rotation.x = 0.35;
    g.add(hornTip);

    const hornRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12), brass);
    hornRing.position.set(side * 0.41, 3.25, -0.02);
    hornRing.rotation.x = Math.PI / 2;
    g.add(hornRing);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.15, 4, 8), fur);
    arm.rotation.z = side * 0.38;
    arm.position.set(side * 0.98, 1.55, 0.06);
    g.add(arm);

    const hoof = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), leather);
    hoof.scale.set(1.2, 0.7, 1.48);
    hoof.position.set(side * 0.54, 0.36, 0.28);
    g.add(hoof);
  }

  // Leather Harness Belt & Heavy Brass Sleigh Bell
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.1, 8, 20), leather);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.52;

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), brass);
  bell.position.set(0, 1.45, 0.88);
  const bellLip = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.12, 10), brass);
  bellLip.position.set(0, 1.33, 0.88);

  // Bulging Leather Sack of Stolen Toys slung over shoulder
  const sack = new THREE.Group();
  sack.position.set(-1.05, 1.48, -0.18);
  sack.rotation.z = -0.22;

  const sackBag = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), leather);
  sackBag.scale.set(1.0, 1.28, 0.8);
  const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 6, 12), brass);
  sackTie.position.y = 0.78;
  sackTie.rotation.x = Math.PI / 2;

  // Stolen brightly colored toy boxes poking out of the sack top
  const toyColors = [0xef4444, 0x22c55e, 0x38bdf8, 0xfacc15];
  toyColors.forEach((hex, idx) => {
    const toy = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.28),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45 })
    );
    const a = (idx / toyColors.length) * Math.PI * 2;
    toy.position.set(Math.cos(a) * 0.2, 0.96 + (idx % 2) * 0.12, Math.sin(a) * 0.18);
    toy.rotation.set(0.3 * idx, 0.5 * idx, 0.2);
    sack.add(toy);
  });

  sack.add(sackBag, sackTie);
  g.add(torso, bellyMesh, head, eyeL, eyeR, snout, belt, bell, bellLip, sack);

  return { group: g, bell, sack };
}

export function createKrampusToyhouseLair(): THREE.Group {
  const lair = new THREE.Group();

  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b181c, roughness: 0.92 });
  const crimsonTrim = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });

  // Sinister crooked toyhouse gate / workshop frame
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.8, 4.4), darkWood);
  base.position.y = 1.9;
  base.castShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.8, 4), crimsonTrim);
  roof.position.y = 5.1;
  roof.rotation.y = Math.PI / 4;

  const snowCap = new THREE.Mesh(new THREE.ConeGeometry(4.35, 1.4, 4), snowMat);
  snowCap.position.y = 5.8;
  snowCap.rotation.y = Math.PI / 4;

  const doorGlow = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.2, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xfef2f2, emissive: 0xdc2626, emissiveIntensity: 1.1 })
  );
  doorGlow.position.set(0, 1.15, 2.22);

  // Brass bell sign above door
  const archBell = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), brass);
  archBell.position.set(0, 3.0, 2.35);

  // Spilled stolen toy crates outside
  const crateColors = [0xef4444, 0x22c55e, 0xfbbf24, 0x38bdf8];
  crateColors.forEach((c, i) => {
    const gift = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.75, 0.75),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })
    );
    gift.position.set(-2.4 + i * 1.55, 0.38, 3.0 + (i % 2) * 0.6);
    gift.rotation.y = i * 0.45;
    lair.add(gift);
  });

  lair.add(base, roof, snowCap, doorGlow, archBell);
  return lair;
}

export interface KrampusAIHost {
  state: {
    bossPhase: number;
    storyBeat: string;
  };
  spawnReinforcement: (
    kind: 'snowman_fast' | 'snowman_ranged' | 'snowman_shield' | 'snowman_captain' | 'bigfoot',
    x: number,
    z: number
  ) => void;
  spawnRingVfx: (
    x: number,
    z: number,
    startScale: number,
    endScale: number,
    colorHex: number,
    maxLife: number,
    damagePlayerOnEnd?: number
  ) => void;
  spawnProjectile: (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    kind: 'snowball' | 'ice_shard' | 'toy_ember'
  ) => void;
  damagePlayer: (amount: number, label: string) => void;
  onFloat: (text: string, color?: string, scale?: number) => void;
  onShake: (amount: number, hitstop?: number) => void;
}

export interface KrampusActor {
  x: number;
  z: number;
  health: number;
  maxHealth: number;
  attackCooldown: number;
  specialCooldown: number;
  mesh: THREE.Group;
  bellMesh?: THREE.Mesh;
  sackGroup?: THREE.Group;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function updateKrampusAI(
  krampus: KrampusActor,
  player: { x: number; z: number },
  dx: number,
  dz: number,
  dist: number,
  dt: number,
  nowSec: number,
  host: KrampusAIHost
) {
  const hpRatio = krampus.health / Math.max(1, krampus.maxHealth);
  const newPhase = hpRatio > 0.75 ? 1 : hpRatio > 0.5 ? 2 : hpRatio > 0.25 ? 3 : 4;

  if (newPhase > host.state.bossPhase) {
    host.state.bossPhase = newPhase;
    soundManager.playBossPhaseChange();
    haptics.bossPhase();
    host.onShake(1.0, 0.08);
    host.spawnRingVfx(krampus.x, krampus.z, 2, 14, 0xfb7185, 0.55);

    if (newPhase === 2) {
      host.onFloat('🔔 PHASE 2: THE STOLEN TOYS TAKE FLIGHT!', '#fb7185', 1.45);
      host.state.storyBeat = 'Krampus Phase 2: He unleashes stolen holiday mischief!';
      host.spawnReinforcement('snowman_fast', krampus.x - 7, krampus.z + 6);
      host.spawnReinforcement('snowman_ranged', krampus.x + 7, krampus.z + 6);
    } else if (newPhase === 3) {
      host.onFloat('🔥 PHASE 3: MISCHIEF UNLEASHED!', '#f97316', 1.55);
      host.state.storyBeat = 'Krampus Phase 3: An Abominable Bigfoot joins the Fun-Stealer!';
      host.spawnReinforcement('bigfoot', krampus.x + 8, krampus.z + 4);
      host.spawnReinforcement('snowman_shield', krampus.x - 8, krampus.z + 4);
    } else if (newPhase === 4) {
      host.onFloat('🎁 FINAL PHASE: RECLAIM WINTER FUN!', '#fbbf24', 1.7);
      host.state.storyBeat = 'Final Phase: Stop Krampus and restore Frostpine’s joy!';
      host.spawnReinforcement('snowman_captain', krampus.x + 6, krampus.z - 5);
      host.spawnReinforcement('snowman_fast', krampus.x - 6, krampus.z - 5);
    }
  }

  // Menacing stride / sway with swinging brass bell & bouncing toy sack
  krampus.mesh.rotation.y = Math.atan2(dx, dz);
  krampus.mesh.position.y = Math.abs(Math.sin(nowSec * 3.6)) * 0.24;
  if (krampus.bellMesh) {
    krampus.bellMesh.rotation.z = Math.sin(nowSec * 9.0) * 0.28;
  }
  if (krampus.sackGroup) {
    krampus.sackGroup.rotation.z = -0.22 + Math.sin(nowSec * 4.5) * 0.08;
  }

  // Engage player inside northern territory
  if (dist < 52) {
    const invD = 1 / Math.max(0.001, dist);
    const dirX = dx * invD;
    const dirZ = dz * invD;
    const moveSpeed = 1.65 + host.state.bossPhase * 0.38;

    if (dist > 4.2) {
      krampus.x = clamp(krampus.x + dirX * moveSpeed * dt, -35, 58);
      krampus.z = clamp(krampus.z + dirZ * moveSpeed * dt, -86, -24);
    } else if (krampus.attackCooldown <= 0) {
      krampus.attackCooldown = Math.max(0.75, 1.45 - host.state.bossPhase * 0.16);
      const dmg = 14 + (host.state.bossPhase - 1) * 4;
      host.damagePlayer(dmg, `🔔 MISCHIEF STRIKE! -${dmg}`);
    }

    // Ranged stolen-toy / coal ember volley
    if (krampus.attackCooldown <= 0 && dist >= 4.2) {
      krampus.attackCooldown = Math.max(1.0, 2.0 - host.state.bossPhase * 0.24);
      const volleyCount = host.state.bossPhase >= 3 ? 3 : host.state.bossPhase === 2 ? 2 : 1;
      const baseAngle = Math.atan2(dx, dz);
      for (let i = 0; i < volleyCount; i++) {
        const offset = volleyCount === 1 ? 0 : (i - (volleyCount - 1) / 2) * 0.3;
        const ang = baseAngle + offset;
        host.spawnProjectile(
          krampus.x + Math.sin(ang) * 2.4,
          2.2,
          krampus.z + Math.cos(ang) * 2.4,
          Math.sin(ang) * 15.5,
          2.2,
          Math.cos(ang) * 15.5,
          12 + host.state.bossPhase * 2,
          'toy_ember'
        );
      }
    }

    // Telegraphed Bell Toll Shockwave
    if (krampus.specialCooldown <= 0) {
      krampus.specialCooldown = Math.max(3.4, 5.6 - host.state.bossPhase * 0.5);
      const slamRadius = 9.5 + host.state.bossPhase * 1.1;
      host.spawnRingVfx(krampus.x, krampus.z, 1.6, slamRadius, 0xf43f5e, 0.9, 17 + host.state.bossPhase * 2);
      host.onFloat('🔔 KRAMPUS BELL SHOCKWAVE — DODGE!', '#fb7185', 1.25);
    }
  }
}
