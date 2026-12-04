import * as THREE from 'three';
import { soundManager } from '../audio/synthAudio';
import { haptics } from './haptics';
import {
  getScroogeDamageMultiplier,
  getScroogeInvoiceDamage,
  getScroogeInvoiceVolleyCount,
  getScroogePhase,
  getScroogeRallyCap,
  getScroogeRallyInterval,
  getScroogeRallyKinds,
  getScroogeSoldierSpeedMultiplier,
  getScroogeTollSlamRadius,
  ScroogePhase,
} from './scroogeLogic';

export const SCROOGE_CONFIG = {
  name: 'SCROOGE • THE TOLL COLLECTOR',
  hp: 900,
  radius: 1.85,
  rewardCoins: 900,
  plazaX: 26,
  plazaZ: -40,
  spawnX: 28,
  spawnZ: -42,
  tetherRadius: 26,
  aggroRadius: 34,
  kiteNear: 8,
  kiteFar: 13.5,
} as const;

export interface ScroogeMeshParts {
  group: THREE.Group;
  shieldBubble: THREE.Mesh;
  orbitCoins: THREE.Group;
}

export interface ScroogeAIHost {
  state: {
    bossPhase: number;
    bossShieldActive: boolean;
    scroogeSoldiersAlive: number;
    storyBeat: string;
  };
  getCommandedSoldiers: () => number;
  spawnCommandedSoldier: (
    kind: 'snowman_basic' | 'snowman_fast' | 'snowman_ranged' | 'snowman_shield' | 'snowman_captain',
    x: number,
    z: number
  ) => void;
  spawnRingVfx: (
    x: number,
    z: number,
    startScale: number,
    endScale: number,
    colorHex: number,
    maxLife: number
  ) => void;
  spawnProjectile: (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    kind: 'scrooge_coin'
  ) => void;
  damagePlayer: (amount: number, label: string) => void;
  removeCoins: (amount: number, label: string) => void;
  onFloat: (text: string, color?: string, scale?: number) => void;
  onShake: (amount: number, hitstop?: number) => void;
}

export interface ScroogeActor {
  x: number;
  z: number;
  health: number;
  maxHealth: number;
  attackCooldown: number;
  specialCooldown: number;
  telegraphTimer: number;
  rallyTimer: number;
  mesh: THREE.Group;
  shieldBubble?: THREE.Mesh;
  orbitCoins?: THREE.Group;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function createScroogeMesh(): ScroogeMeshParts {
  const g = new THREE.Group();

  const burgundy = new THREE.MeshStandardMaterial({ color: 0x6b1f2a, roughness: 0.88 });
  const burgundyDark = new THREE.MeshStandardMaterial({ color: 0x3b1118, roughness: 0.92 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.28,
    metalness: 0.8,
    emissive: 0x92400e,
    emissiveIntensity: 0.18,
  });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf1c7a1, roughness: 0.92 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 });

  // Long burgundy coat
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.55, 5, 8), burgundy);
  torso.position.y = 1.55;
  torso.scale.set(0.9, 1.0, 0.72);

  const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.09), gold);
  lapelL.position.set(-0.27, 1.88, 0.52);
  lapelL.rotation.z = -0.32;
  const lapelR = lapelL.clone();
  lapelR.position.x = 0.27;
  lapelR.rotation.z = 0.32;

  // Head + round gold spectacles
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), skin);
  head.position.y = 2.82;

  const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 12), gold);
  rimL.position.set(-0.17, 2.83, 0.44);
  const rimR = rimL.clone();
  rimR.position.x = 0.17;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.03), gold);
  bridge.position.set(0, 2.83, 0.44);

  const chopL = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.45, 6), white);
  chopL.position.set(-0.38, 2.62, 0.25);
  chopL.rotation.z = 0.55;
  const chopR = chopL.clone();
  chopR.position.x = 0.38;
  chopR.rotation.z = -0.55;

  // Top hat with gold band
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.1, 12), burgundyDark);
  brim.position.y = 3.36;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.82, 12), burgundyDark);
  hat.position.y = 3.78;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.11, 12), gold);
  hatBand.position.y = 3.64;

  // Crook cane
  const cane = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.55, 8), gold);
  shaft.position.y = 0.8;
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 6, 12, Math.PI), gold);
  hook.position.set(0, 1.58, 0);
  hook.rotation.z = Math.PI;
  cane.position.set(0.88, 0.05, 0.06);
  cane.add(shaft, hook);

  // Money bag
  const moneyBag = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), burgundyDark);
  moneyBag.scale.set(1.0, 1.2, 0.9);
  moneyBag.position.set(-0.8, 0.8, -0.1);
  const bagTie = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 10), gold);
  bagTie.position.set(-0.8, 1.25, -0.1);
  bagTie.rotation.x = Math.PI / 2;

  g.add(torso, lapelL, lapelR, head, rimL, rimR, bridge, chopL, chopR, brim, hat, hatBand, cane, moneyBag, bagTie);

  const orbitCoins = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.035, 10),
      gold
    );
    coin.rotation.z = Math.PI / 2;
    const a = (i / 6) * Math.PI * 2;
    coin.position.set(Math.cos(a) * 1.2, 1.8 + Math.sin(a) * 0.85, Math.sin(a) * 0.55);
    orbitCoins.add(coin);
  }
  g.add(orbitCoins);

  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 20, 14),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.2,
      roughness: 0.2,
      metalness: 0.35,
    })
  );
  shieldBubble.visible = false;
  g.add(shieldBubble);

  return { group: g, shieldBubble, orbitCoins };
}

export function createScroogeTollPlaza(): THREE.Group {
  const plaza = new THREE.Group();

  const wood = new THREE.MeshStandardMaterial({ color: 0x4b3428, roughness: 0.96 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x25160f, roughness: 0.96 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.3 });

  const booth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.0, 3.8), wood);
  booth.position.y = 1.5;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.6, 4), darkWood);
  roof.position.y = 3.8;
  roof.rotation.y = Math.PI / 4;

  const window = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 1.25, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x0ea5e9, emissiveIntensity: 0.35 })
  );
  window.position.set(0, 1.8, 1.94);

  // Striped toll gate arm
  const gate = new THREE.Group();
  const arm = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 0.18), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.65 }));
  arm.position.set(2.4, 1.5, 0);
  gate.add(arm);
  for (let i = 0; i < 8; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.2, 0.23),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xdc2626 : 0xf8fafc })
    );
    stripe.position.set(0.25 + i * 0.62, 1.5, 0.02);
    gate.add(stripe);
  }

  const coinPile = () => {
    const stack = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 10), gold);
      coin.rotation.x = Math.PI / 2;
      coin.position.set((i % 2) * 0.28 - 0.14, 0.05 + Math.floor(i / 2) * 0.09, (i % 3) * 0.16 - 0.16);
      stack.add(coin);
    }
    return stack;
  };
  const pileL = coinPile();
  pileL.position.set(-3.3, 0, 1.9);
  const pileR = coinPile();
  pileR.position.set(3.3, 0, 1.9);

  // Canvas-textured sign, generated locally so there are no external assets.
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 260;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#b89a72';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 0.14;
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 ? '#6f553a' : '#e7d4b5';
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#3b2417';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = '#3b2417';
  ctx.font = '900 58px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText("SCROOGE'S SNOW PLOWING", canvas.width / 2, 92);
  ctx.font = '900 62px Georgia';
  ctx.fillText('500 COINS PER FLAKE', canvas.width / 2, 176);

  const signTexture = new THREE.CanvasTexture(canvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.85, 0.14),
    new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.82 })
  );
  sign.position.set(0, 5.15, 1.65);

  const snowMound = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.18, 36), snow);
  snowMound.position.y = -0.06;

  plaza.add(booth, roof, window, gate, pileL, pileR, sign, snowMound);
  return plaza;
}

export function updateScroogeAI(
  scrooge: ScroogeActor,
  player: { x: number; z: number },
  dt: number,
  host: ScroogeAIHost
) {
  const phase = getScroogePhase(scrooge.health, scrooge.maxHealth);
  host.state.bossPhase = phase;

  const soldiers = host.getCommandedSoldiers();
  host.state.scroogeSoldiersAlive = soldiers;
  host.state.bossShieldActive = soldiers > 0;
  if (scrooge.shieldBubble) {
    scrooge.shieldBubble.visible = soldiers > 0;
  }

  const dx = player.x - scrooge.x;
  const dz = player.z - scrooge.z;
  const dist = Math.hypot(dx, dz);

  scrooge.mesh.rotation.y = Math.atan2(dx, dz);
  scrooge.mesh.position.y = Math.sin(performance.now() * 0.0026) * 0.05;
  if (scrooge.orbitCoins) {
    scrooge.orbitCoins.rotation.y += dt * (1.2 + phase * 0.35);
  }

  // Rally timer: whistle in reinforcements at the phase's cadence, capped by living commanded soldiers.
  scrooge.rallyTimer -= dt;
  if (scrooge.rallyTimer <= 0) {
    scrooge.rallyTimer = getScroogeRallyInterval(phase);
    if (soldiers < getScroogeRallyCap(phase)) {
      const kinds = getScroogeRallyKinds(phase);
      const kind = kinds[Math.floor(Math.random() * kinds.length)] as
        'snowman_basic' | 'snowman_fast' | 'snowman_ranged' | 'snowman_shield' | 'snowman_captain';
      const angle = Math.random() * Math.PI * 2;
      host.spawnCommandedSoldier(
        kind,
        SCROOGE_CONFIG.plazaX + Math.cos(angle) * (4 + Math.random() * 5),
        SCROOGE_CONFIG.plazaZ + Math.sin(angle) * (4 + Math.random() * 5)
      );
      soundManager.playHorn();
      haptics.impact();
      host.onFloat('📯 SCROOGE RALLIES A SNOWMAN!', '#fbbf24', 1.15);
    }
  }

  // Phase-based invoice toss.
  scrooge.attackCooldown -= dt;
  if (scrooge.attackCooldown <= 0 && dist < 28) {
    scrooge.attackCooldown = Math.max(1.0, 1.9 - phase * 0.18);
    const volleyCount = getScroogeInvoiceVolleyCount(phase);
    const baseAngle = Math.atan2(dz, dx) + Math.PI / 2;
    for (let i = 0; i < volleyCount; i++) {
      const offset = volleyCount === 1 ? 0 : (i - (volleyCount - 1) / 2) * 0.24;
      const a = baseAngle + offset;
      const targetAngle = Math.atan2(player.x - scrooge.x, player.z - scrooge.z) + (i - (volleyCount - 1) / 2) * 0.16;
      host.spawnProjectile(
        scrooge.x + Math.sin(a) * 1.3,
        2.25,
        scrooge.z + Math.cos(a) * 1.3,
        Math.sin(targetAngle) * 13.5,
        2.4,
        Math.cos(targetAngle) * 13.5,
        getScroogeInvoiceDamage(phase),
        'scrooge_coin'
      );
    }
    host.onFloat('🧾 INVOICE TOSS — PAY UP!', '#fbbf24', 1.1);
  }

  // Telegraphed Toll Slam: 0.9s wind-up, then damage and coin loss inside the ring.
  if (scrooge.telegraphTimer > 0) {
    scrooge.telegraphTimer -= dt;
    if (scrooge.telegraphTimer <= 0) {
      const radius = getScroogeTollSlamRadius(phase);
      const inside = dist <= radius;
      if (inside) {
        host.damagePlayer(12 + phase * 3, '💥 TOLL SLAM! PAY THE FEE!');
        host.removeCoins(25, '💸 SCROOGE TAKES 25 COINS!');
      }
      host.onShake(0.7, 0.05);
      haptics.impact();
    }
  }

  scrooge.specialCooldown -= dt;
  if (scrooge.specialCooldown <= 0 && dist < 18 && scrooge.telegraphTimer <= 0) {
    scrooge.specialCooldown = Math.max(3.8, 5.8 - phase * 0.5);
    scrooge.telegraphTimer = 0.9;
    host.spawnRingVfx(
      scrooge.x,
      scrooge.z,
      1.2,
      getScroogeTollSlamRadius(phase),
      0xfbbf24,
      0.9
    );
    host.onFloat('⚠️ TOLL SLAM — GET OUT!', '#fde68a', 1.25);
  }

  // Kite between 8 and 13.5 units. Stay inside the 26-unit plaza tether.
  let moveX = 0;
  let moveZ = 0;
  if (dist < SCROOGE_CONFIG.kiteNear) {
    const invD = 1 / Math.max(0.001, dist);
    moveX = -dx * invD;
    moveZ = -dz * invD;
  } else if (dist > SCROOGE_CONFIG.kiteFar && dist < SCROOGE_CONFIG.aggroRadius + 4) {
    const invD = 1 / Math.max(0.001, dist);
    moveX = dx * invD;
    moveZ = dz * invD;
  } else if (dist >= SCROOGE_CONFIG.kiteNear && dist <= SCROOGE_CONFIG.kiteFar) {
    const orbit = Math.atan2(dz, dx) + Math.PI / 2;
    moveX = Math.cos(orbit);
    moveZ = Math.sin(orbit);
  }

  const plazaDx = scrooge.x - SCROOGE_CONFIG.plazaX;
  const plazaDz = scrooge.z - SCROOGE_CONFIG.plazaZ;
  const plazaDist = Math.hypot(plazaDx, plazaDz);
  if (plazaDist > SCROOGE_CONFIG.tetherRadius) {
    const inv = 1 / Math.max(0.001, plazaDist);
    moveX = moveX * 0.35 - plazaDx * inv * 1.8;
    moveZ = moveZ * 0.35 - plazaDz * inv * 1.8;
  }

  const moveLen = Math.hypot(moveX, moveZ);
  if (moveLen > 0.001) {
    const speed = 2.15 + phase * 0.35;
    scrooge.x += (moveX / moveLen) * speed * dt;
    scrooge.z += (moveZ / moveLen) * speed * dt;
  }

  // Keep Scrooge tethered hard to the toll plaza.
  const postDx = scrooge.x - SCROOGE_CONFIG.plazaX;
  const postDz = scrooge.z - SCROOGE_CONFIG.plazaZ;
  const postDist = Math.hypot(postDx, postDz);
  if (postDist > SCROOGE_CONFIG.tetherRadius) {
    scrooge.x = SCROOGE_CONFIG.plazaX + (postDx / postDist) * SCROOGE_CONFIG.tetherRadius;
    scrooge.z = SCROOGE_CONFIG.plazaZ + (postDz / postDist) * SCROOGE_CONFIG.tetherRadius;
  }

  host.state.storyBeat =
    phase === 1
      ? 'Scrooge guards his toll plaza with a golden contract shield.'
      : phase === 2
      ? 'Scrooge raises the price of winter and rallies faster soldiers.'
      : 'Scrooge is in his final phase — break the contract and reclaim Frostpine!';
}

export { getScroogeDamageMultiplier, getScroogeSoldierSpeedMultiplier, ScroogePhase };
