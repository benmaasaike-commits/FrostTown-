import * as THREE from 'three';
import { haptics } from './haptics';

export const WHITEOUT_WARDEN_CONFIG = {
  name: 'THE WHITEOUT WARDEN',
  hp: 3200,
  scale: 1.15,
  radius: 2.3,
  rewardCoins: 4000,
  sanctumX: -56,
  sanctumZ: -58,
  spawnX: -56,
  spawnZ: -62,
} as const;

export interface WhiteoutWardenActor {
  health: number;
  maxHealth: number;
  x: number;
  z: number;
  attackCooldown: number;
  specialCooldown: number;
  mesh: THREE.Group;
}

export interface WhiteoutWardenAIHost {
  state: { bossPhase: number };
  spawnReinforcement: (
    kind: 'snowman_fast' | 'snowman_ranged' | 'bigfoot',
    x: number,
    z: number
  ) => void;
  spawnRingVfx: (
    x: number,
    z: number,
    startScale: number,
    endScale: number,
    color: number,
    life: number,
    damage?: number
  ) => void;
  spawnProjectile: (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    kind: 'ice_shard'
  ) => void;
  damagePlayer: (damage: number, label: string) => void;
  onFloat: (text: string, color?: string, scale?: number) => void;
  onShake: (amount: number, hitstop?: number) => void;
}

export function getWhiteoutWardenPhase(health: number, maxHealth: number): number {
  const ratio = maxHealth > 0 ? health / maxHealth : 0;
  return ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
}

export function createWhiteoutWardenMesh(): THREE.Group {
  const g = new THREE.Group();
  const cloak = new THREE.MeshStandardMaterial({
    color: 0x172554,
    roughness: 0.82,
    metalness: 0.08,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.18,
  });
  const ice = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    roughness: 0.18,
    metalness: 0.35,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.85,
  });
  const darkIce = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.22,
    metalness: 0.55,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.65,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.72,
    emissive: 0x082f49,
    emissiveIntensity: 0.35,
  });
  const eye = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x22d3ee,
    emissiveIntensity: 2.5,
  });

  const cloakBody = new THREE.Mesh(new THREE.ConeGeometry(1.75, 3.2, 8), cloak);
  cloakBody.position.y = 1.65;
  cloakBody.scale.z = 0.82;

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), darkIce);
  hood.position.set(0, 3.18, 0.02);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), faceMat);
  face.position.set(0, 3.15, 0.55);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.08), eye);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.22, 3.22, 1.05);
  eyeR.position.set(0.22, 3.22, 1.05);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), ice);
  core.position.set(0, 2.05, 0.92);

  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.9, 8), darkIce);
  staff.position.set(1.1, 1.7, 0.18);
  staff.rotation.z = -0.12;

  const staffCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.33, 0), ice);
  staffCrystal.position.set(1.1, 3.15, 0.18);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.11, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  halo.position.y = 2.9;
  halo.rotation.x = Math.PI / 2;

  const crown = new THREE.Group();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 5), ice);
    spike.position.set(Math.cos(a) * 0.68, 3.88, Math.sin(a) * 0.68);
    crown.add(spike);
  }

  g.add(cloakBody, hood, face, eyeL, eyeR, core, staff, staffCrystal, halo, crown);
  return g;
}

export function createWhiteoutWardenSanctum(): THREE.Group {
  const g = new THREE.Group();
  const ice = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.24,
    metalness: 0.4,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.32,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95 });

  const altar = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 7.2, 0.42, 28), dark);
  altar.position.y = 0.05;

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.8, 0), ice);
  crystal.position.y = 1.85;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(5.5, 0.16, 8, 40),
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.36;

  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.3, 0.7), ice);
    pillar.position.set(Math.cos(a) * 5.2, 1.1, Math.sin(a) * 5.2);
    pillar.rotation.y = a;
    g.add(pillar);
  }

  g.add(altar, crystal, ring);
  return g;
}

export function updateWhiteoutWardenAI(
  warden: WhiteoutWardenActor,
  player: { x: number; z: number },
  dt: number,
  nowSec: number,
  host: WhiteoutWardenAIHost
) {
  const phase = getWhiteoutWardenPhase(warden.health, warden.maxHealth);
  const previousPhase = host.state.bossPhase;

  host.state.bossPhase = phase;
  warden.attackCooldown = Math.max(0, warden.attackCooldown - dt);
  warden.specialCooldown = Math.max(0, warden.specialCooldown - dt);

  const dx = player.x - warden.x;
  const dz = player.z - warden.z;
  const dist = Math.max(0.001, Math.hypot(dx, dz));
  const speed = phase === 1 ? 1.45 : phase === 2 ? 1.8 : 2.2;

  if (dist > 7) {
    warden.x += (dx / dist) * speed * dt;
    warden.z += (dz / dist) * speed * dt;
  } else {
    const orbit = nowSec * (phase === 3 ? 0.95 : 0.62);
    warden.x += Math.cos(orbit) * 0.72 * dt;
    warden.z += Math.sin(orbit) * 0.72 * dt;
  }

  warden.mesh.rotation.y += dt * (0.5 + phase * 0.28);
  warden.mesh.position.y = Math.sin(nowSec * (1.7 + phase * 0.35)) * 0.18;

  if (phase !== previousPhase) {
    host.onShake(0.8, 0.06);
    haptics.bossPhase();
    host.spawnRingVfx(warden.x, warden.z, 1.4, 12, 0x67e8f9, 0.55, phase === 3 ? 18 : 12);
    host.onFloat(
      phase === 2
        ? '🌨️ PHASE 2: THE WHITEOUT CLOSES IN!'
        : '🌪️ FINAL PHASE: THE WARDEN SUMMONS THE GREAT BLIZZARD!',
      phase === 2 ? '#67e8f9' : '#a78bfa',
      1.45
    );

    if (phase === 2) {
      host.spawnReinforcement('snowman_ranged', warden.x + 8, warden.z + 5);
      host.spawnReinforcement('snowman_fast', warden.x - 8, warden.z + 5);
    } else if (phase === 3) {
      host.spawnReinforcement('bigfoot', warden.x + 10, warden.z - 6);
      host.spawnReinforcement('snowman_ranged', warden.x - 10, warden.z - 5);
    }
  }

  if (warden.attackCooldown <= 0) {
    const count = phase === 1 ? 3 : phase === 2 ? 4 : 5;
    const spread = phase === 3 ? 0.55 : 0.42;
    const baseAngle = Math.atan2(dx, dz);
    const projectileSpeed = 11.5 + phase * 1.5;

    for (let i = 0; i < count; i += 1) {
      const offset = (i - (count - 1) / 2) * spread;
      const angle = baseAngle + offset;
      host.spawnProjectile(
        warden.x,
        2.2,
        warden.z,
        Math.sin(angle) * projectileSpeed,
        4.6 + phase * 0.45,
        Math.cos(angle) * projectileSpeed,
        10 + phase * 5,
        'ice_shard'
      );
    }

    warden.attackCooldown = phase === 3 ? 1.0 : phase === 2 ? 1.2 : 1.5;
    host.onFloat('🧊 WHITEOUT SHARDS!', '#bae6fd', 0.82);
  }

  if (warden.specialCooldown <= 0) {
    const endScale = phase === 3 ? 12 : phase === 2 ? 10 : 8;
    const damage = phase === 3 ? 34 : phase === 2 ? 26 : 20;
    host.spawnRingVfx(warden.x, warden.z, 1.1, endScale, 0xa78bfa, 0.58, damage);
    host.onShake(0.55 + phase * 0.12, 0.03);
    warden.specialCooldown = phase === 3 ? 4.2 : 5.4;
    host.onFloat('🌨️ WHITEOUT WAVE!', '#c4b5fd', 1.12);
  }

  if (dist < 4.1) {
    host.damagePlayer(9 + phase * 3, '🌪️ WHITEOUT WARDEN STRIKE!');
  }
}
