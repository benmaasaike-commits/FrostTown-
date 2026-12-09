import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundManager } from '../audio/synthAudio';
import { CareerManager } from './achievements';
import { AdventureSystem } from './adventureSystem';
import { updateChallengeProgress } from './dailyChallenges';
import { haptics } from './haptics';
import { detectSoftwareWebGL, getMobileProfile, MobileProfile } from './mobile';
import { ParticleSystem } from './particleSystem';
import { loadSaveData, resetStoryProgress, updateSaveData } from './persistence';
import {
  createBuriedCar,
  createCozyCottage,
  createDistrictSignpost,
  createFrozenMailbox,
  createIcyPatchMesh,
  createMountainBoulder,
  createSnowman,
  createSnowplow,
  createSnowyPine,
  createStreetLamp,
  createTownSquareTree,
  createTrafficCone,
} from './proceduralModels';
import { SnowDriftItem, SnowSimulation } from './snowGrid';
import {
  DistrictId,
  DistrictInfo,
  FloatingText,
  GameMode,
  Mission,
  ObstacleType,
  TimeOfDay,
  VehicleUpgrades,
  VisualCustomization,
  WeatherForecastItem,
  WeatherState,
  WeatherType,
} from './types';

export interface EnvironmentalObstacleItem {
  id: string;
  type: ObstacleType;
  x: number;
  z: number;
  radius: number;
  name: string;
  mesh: THREE.Group;
  knocked?: boolean;
  vx?: number;
  vz?: number;
  rotVel?: number;
  tiltAngle?: number;
  isMelted?: boolean;
  nearMissAwarded?: boolean;
}

interface ChunkProp {
  mesh: THREE.Object3D;
  x: number;
  z: number;
  light?: THREE.PointLight;
}

const _camTarget = new THREE.Vector3();

const DISTRICTS: Record<DistrictId, DistrictInfo> = {
  village: {
    id: 'village',
    name: 'Frostpine Village',
    subtitle: 'Heart of the Snowbound Town',
    accentColor: '#fbbf24',
  },
  forest: {
    id: 'forest',
    name: 'Pine Forest',
    subtitle: 'Giant Tracks in the Deep Woods',
    accentColor: '#34d399',
  },
  lake: {
    id: 'lake',
    name: 'Frozen Lake',
    subtitle: 'Slick Alpine Mirror Pond',
    accentColor: '#67e8f9',
  },
  mountain: {
    id: 'mountain',
    name: 'Abominable Mountain',
    subtitle: 'Guarded Northern Ridge',
    accentColor: '#818cf8',
  },
  domain: {
    id: 'domain',
    name: "Frost King's Domain",
    subtitle: 'Throne of the Living Ice Cube',
    accentColor: '#38bdf8',
  },
};

export interface GameEngineCallbacks {
  onScoreUpdate: (coins: number, combo: number, clearancePct: number, currentScore: number) => void;
  onMissionProgress: (mission: Mission, completed: boolean) => void;
  onFloatingText: (item: FloatingText) => void;
  onSpeedUpdate: (speedKmH: number, boostPct: number) => void;
  onWeatherUpdate: (weather: WeatherState) => void;
  onDistrictChange?: (district: DistrictInfo) => void;
  onAdventureVictory?: () => void;
  onAdventureDefeat?: () => void;
}

export class GameEngine {
  public container: HTMLElement;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  private animFrameId: number | null = null;
  private clock: THREE.Clock;
  private isDisposed = false;
  private contextLost = false;

  public snowSim: SnowSimulation;
  public particles: ParticleSystem;
  public callbacks: GameEngineCallbacks;
  public adventure: AdventureSystem | null = null;

  // Player Vehicle
  public plowMesh: THREE.Group | null = null;
  public playerX = 0;
  public playerZ = 14;
  public playerAngle = Math.PI;
  public playerSpeed = 0;
  public playerSteer = 0;
  public isBoosting = false;
  public boostGauge = 100;
  private dashVelX = 0;
  private dashVelZ = 0;
  private dashTimer = 0;

  // Persistent Stats & Upgrades
  public upgrades: VehicleUpgrades;
  public vehicleColorTheme = 0;
  public visualCustomization: VisualCustomization;
  public coins = 150;

  // Weather & Snow Accumulation
  private hasWarnedUpcomingBlizzard = false;
  public weatherState: WeatherState = {
    current: 'flurries',
    intensity: 0.35,
    name: 'Gentle Flurries',
    icon: '❄️',
    durationLeft: 45,
    totalDuration: 45,
    nextWeather: 'steady',
    forecast: [],
  };
  public missionElapsedSeconds = 0;

  // Game Progress
  public gameMode: GameMode = 'campaign';
  public currentMissionIndex = 0;
  public currentDistrict: DistrictInfo = DISTRICTS.village;
  public missions: Mission[] = [
    {
      id: 'm1',
      title: 'The Frozen Village',
      district: 'Frostpine Village',
      description: 'Rescue two neighbors and defeat the first Snowman patrols.',
      targetClearPercentage: 35,
      rewardCoins: 300,
    },
    {
      id: 'm2',
      title: 'Something in the Forest',
      district: 'Pine Forest',
      description: 'Follow the giant footprints and clear the forest route.',
      targetClearPercentage: 50,
      rewardCoins: 500,
    },
    {
      id: 'm3',
      title: 'The Abominable',
      district: 'Abominable Mountain',
      description: 'Break the pass barrier and defeat Gorg the Abominable Brute.',
      targetClearPercentage: 65,
      rewardCoins: 850,
    },
    {
      id: 'm4',
      title: 'The Toll Collector',
      district: 'Mountain Road',
      description: 'Confront Scrooge and break his 500-coins-per-flake toll contract.',
      targetClearPercentage: 65,
      rewardCoins: 900,
    },
    {
      id: 'm5',
      title: 'The Frozen Mountain',
      district: 'Abominable Mountain',
      description: 'Rescue four neighbors and breach the northern gate.',
      targetClearPercentage: 80,
      rewardCoins: 1200,
    },
    {
      id: 'm6',
      title: 'Rise of the Frost King',
      district: "Frost King's Domain",
      description: 'Enter the northern Ice Arena and shatter the living Frost King.',
      targetClearPercentage: 90,
      rewardCoins: 2000,
    },
    {
      id: 'm7',
      title: 'A Warm Dawn',
      district: 'Frostpine Finale',
      description: 'Defeat Krampus, recover the stolen winter fun, and trigger the spring melt.',
      targetClearPercentage: 100,
      rewardCoins: 3000,
    },
  ];

  public comboStreak = 0;
  public comboTimer = 0;
  public maxCombo = 1;
  public unburiedItemsCount = 0;

  // Environment & Lighting
  public timeOfDay: TimeOfDay = 'morning';
  private dirLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private groundMesh!: THREE.Mesh;

  private obstacles: { x: number; z: number; radius: number; name: string }[] = [];
  private chunkProps: ChunkProp[] = [];
  private chunkUpdateTimer = 0;
  public envObstacles: EnvironmentalObstacleItem[] = [];
  private lastSkidAudioTime = 0;
  private lastCoinsSavedAt = 0;

  // Input state
  public keys: Record<string, boolean> = {};
  public virtualInput = { forward: 0, steer: 0, boost: false };
  public cameraViewMode: 'iso' | 'chase' | 'top' = 'iso';

  // State
  public isPaused = false;
  public isTitleScreen = true;
  private hitstopTimer = 0;
  private cameraShake = 0;
  private achievementUnsubscribe: (() => void) | null = null;
  private mobileProfile: MobileProfile;

  constructor(container: HTMLElement, callbacks: GameEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.clock = new THREE.Clock();

    const save = loadSaveData();
    this.coins = save.coins;
    this.upgrades = { ...save.upgrades };
    this.visualCustomization = { ...save.customization };
    this.vehicleColorTheme = save.customization.colorIndex;
    this.cameraViewMode = save.settings.cameraView;
    this.timeOfDay = save.settings.timeOfDay;
    soundManager.setMuted(save.settings.isMuted);
    soundManager.setMusicEnabled(save.settings.musicEnabled);
    haptics.setEnabled(save.settings.hapticsEnabled);

    this.mobileProfile = getMobileProfile(false);

    // 1. Scene & Camera
    this.scene = new THREE.Scene();
    const aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.5, 240);
    this.camera.position.set(24, 24, 24);

    // 2. Renderer with adaptive quality + software WebGL check
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.mobileProfile.isLowEnd,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
      depth: true,
    });

    const isSwGl = detectSoftwareWebGL(this.renderer.getContext());
    if (isSwGl) {
      this.mobileProfile = getMobileProfile(true);
    }

    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobileProfile.pixelRatioCap));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = this.mobileProfile.enableShadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // 3. Lightweight Studio Environment
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 4. Initialize Subsystems
    this.snowSim = new SnowSimulation(180, this.mobileProfile.snowGridRes);
    this.particles = new ParticleSystem(
      this.scene,
      this.mobileProfile.maxParticles,
      this.mobileProfile.snowFallCount
    );

    this.weatherState.forecast = this.buildForecast('flurries', 45);

    // 5. Build Open World
    this.setupLighting();
    this.setupGround();
    this.buildOpenWorld();
    this.rebuildPlayerPlow();

    // 6. Bind events & achievement rewards
    this.bindEvents();
    this.achievementUnsubscribe = CareerManager.onUnlock((badge) => {
      this.addCoins(badge.coinBonus);
      this.triggerFloatingText(`🏆 BADGE: ${badge.title}! +${badge.coinBonus} 🪙`, '#fbbf24', 1.35);
    });

    this.startLoop();
  }

  public addCoins(delta: number) {
    this.coins = Math.max(0, this.coins + Math.round(delta));
    const now = performance.now();
    if (now - this.lastCoinsSavedAt > 1000) {
      this.lastCoinsSavedAt = now;
      updateSaveData({ coins: this.coins });
    }
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.15);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffaed, 2.2);
    this.dirLight.position.set(35, 52, 30);
    this.dirLight.castShadow = this.mobileProfile.enableShadows;
    this.dirLight.shadow.mapSize.width = this.mobileProfile.shadowMapSize;
    this.dirLight.shadow.mapSize.height = this.mobileProfile.shadowMapSize;
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 140;
    const d = this.mobileProfile.isMobile ? 42 : 56;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;

    this.scene.add(this.dirLight);
    this.setTimeOfDay(this.timeOfDay);
  }

  public setTimeOfDay(time: TimeOfDay) {
    this.timeOfDay = time;
    const farFog = this.mobileProfile.isLowEnd ? 78 : this.mobileProfile.isMobile ? 96 : 128;
    const nearFog = this.mobileProfile.isMobile ? 28 : 42;

    if (time === 'dawn') {
      // Golden Spring Dawn after shattering the Frost King
      this.scene.background = new THREE.Color(0xfef3c7);
      this.scene.fog = new THREE.Fog(0xfef3c7, nearFog, farFog + 15);
      this.dirLight.color.setHex(0xfde68a);
      this.dirLight.intensity = 2.6;
      this.hemiLight.color.setHex(0xfef08a);
      this.hemiLight.groundColor.setHex(0x334155);
      this.hemiLight.intensity = 1.3;
      this.renderer.toneMappingExposure = 1.25;
    } else if (time === 'morning') {
      this.scene.background = new THREE.Color(0xdbeafe);
      this.scene.fog = new THREE.Fog(0xdbeafe, nearFog, farFog);
      this.dirLight.color.setHex(0xfffaed);
      this.dirLight.intensity = 2.35;
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x1e293b);
      this.hemiLight.intensity = 1.1;
      this.renderer.toneMappingExposure = 1.15;
    } else if (time === 'sunset') {
      this.scene.background = new THREE.Color(0xfbcfe8);
      this.scene.fog = new THREE.Fog(0xfbcfe8, nearFog - 4, farFog - 6);
      this.dirLight.color.setHex(0xf97316);
      this.dirLight.intensity = 2.0;
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x312e81);
      this.hemiLight.intensity = 0.9;
      this.renderer.toneMappingExposure = 1.22;
    } else {
      this.scene.background = new THREE.Color(0x0f172a);
      this.scene.fog = new THREE.Fog(0x0f172a, nearFog - 8, farFog - 16);
      this.dirLight.color.setHex(0x60a5fa);
      this.dirLight.intensity = 0.65;
      this.hemiLight.color.setHex(0x38bdf8);
      this.hemiLight.groundColor.setHex(0x020617);
      this.hemiLight.intensity = 0.5;
      this.renderer.toneMappingExposure = 1.0;
    }
  }

  private setupGround() {
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 256;
    roadCanvas.height = 256;
    const rctx = roadCanvas.getContext('2d')!;
    rctx.fillStyle = '#1e293b';
    rctx.fillRect(0, 0, 256, 256);
    rctx.strokeStyle = '#0f172a';
    rctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 16) {
      rctx.beginPath();
      rctx.moveTo(x, 0);
      rctx.lineTo(x, 256);
      rctx.stroke();
    }
    for (let y = 0; y < 256; y += 12) {
      rctx.beginPath();
      rctx.moveTo(0, y);
      rctx.lineTo(256, y);
      rctx.stroke();
    }
    for (let i = 0; i < 320; i++) {
      rctx.fillStyle = Math.random() > 0.5 ? '#334155' : '#111827';
      rctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }

    const roadTexture = new THREE.CanvasTexture(roadCanvas);
    roadTexture.wrapS = THREE.RepeatWrapping;
    roadTexture.wrapT = THREE.RepeatWrapping;
    roadTexture.colorSpace = THREE.SRGBColorSpace;

    const segs = this.mobileProfile.isLowEnd ? 32 : 56;
    const groundGeom = new THREE.PlaneGeometry(180, 180, segs, segs);
    groundGeom.rotateX(-Math.PI / 2);

    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.04,
    });

    groundMat.onBeforeCompile = (shader) => {
      shader.uniforms.snowMask = { value: this.snowSim.texture };
      shader.uniforms.roadMap = { value: roadTexture };

      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vWorldUv;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvWorldUv = uv;');

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform sampler2D snowMask;\nuniform sampler2D roadMap;\nvarying vec2 vWorldUv;'
        )
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          vec4 snowCol = texture2D(snowMask, vWorldUv);
          vec4 roadCol = texture2D(roadMap, vWorldUv * 40.0);
          float snowFactor = snowCol.a * snowCol.r;
          diffuseColor.rgb = mix(roadCol.rgb, vec3(0.95, 0.98, 1.0), clamp(snowFactor, 0.0, 1.0));
          `
        );
    };

    this.groundMesh = new THREE.Mesh(groundGeom, groundMat);
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    // Frozen Lake Ice Sheet at (-56, -4) in West District
    const lakeGeom = new THREE.CylinderGeometry(14.5, 14.5, 0.14, 28);
    const lakeMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.1,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    });
    const lakeMesh = new THREE.Mesh(lakeGeom, lakeMat);
    lakeMesh.position.set(-56, 0.02, -4);
    lakeMesh.receiveShadow = true;
    this.scene.add(lakeMesh);
  }

  private addChunkProp(mesh: THREE.Object3D, x: number, z: number) {
    this.scene.add(mesh);
    const light = mesh.userData.pointLight as THREE.PointLight | undefined;
    this.chunkProps.push({ mesh, x, z, light });
  }

  /**
   * Build 5 interconnected Frostpine districts:
   * Village, Pine Forest, Frozen Lake, Abominable Mountain, Frost King's Domain
   */
  private buildOpenWorld() {
    // 1. Town Square Festive Centerpiece Tree
    const townTree = createTownSquareTree();
    townTree.position.set(0, 0, 0);
    this.addChunkProp(townTree, 0, 0);
    this.obstacles.push({ x: 0, z: 0, radius: 1.8, name: 'Town Tree' });

    // 2. Non-rescue decorative cottages in outer village
    const decoHouses = [
      { x: -28, z: -24, rot: Math.PI, style: 0 },
      { x: 28, z: -22, rot: -Math.PI / 2, style: 2 },
      { x: 28, z: 28, rot: -0.4, style: 1 },
    ];
    decoHouses.forEach((cfg) => {
      const h = createCozyCottage(cfg.style);
      h.position.set(cfg.x, 0, cfg.z);
      h.rotation.y = cfg.rot;
      this.addChunkProp(h, cfg.x, cfg.z);
      this.obstacles.push({ x: cfg.x, z: cfg.z, radius: 3.1, name: 'Village Cottage' });
    });

    // 3. Street Lamps along Village Avenue & Trail Crossroads
    const lampPositions = [
      [-7, 12], [7, 12], [-7, -12], [7, -12],
      [-18, 0], [18, 0], [-7, 28], [7, 28],
      [-32, 0], [32, 0], [0, -28], [-44, 0], [44, 0],
    ];
    lampPositions.forEach(([lx, lz]) => {
      const lamp = createStreetLamp();
      lamp.position.set(lx, 0, lz);
      this.addChunkProp(lamp, lx, lz);
      this.obstacles.push({ x: lx, z: lz, radius: 0.6, name: 'Street Lamp' });
    });

    // 4. District Signposts at border gates
    const signs = [
      { x: 28, z: -4, color: 0x34d399, rot: Math.PI / 2 },   // East -> Pine Forest
      { x: -28, z: -4, color: 0x67e8f9, rot: -Math.PI / 2 }, // West -> Frozen Lake
      { x: -5, z: -26, color: 0x818cf8, rot: 0 },            // North -> Abominable Mountain
      { x: -5, z: -53, color: 0x38bdf8, rot: 0 },            // North -> Frost King's Domain
    ];
    signs.forEach((s) => {
      const post = createDistrictSignpost(s.color);
      post.position.set(s.x, 0, s.z);
      post.rotation.y = s.rot;
      this.addChunkProp(post, s.x, s.z);
      this.obstacles.push({ x: s.x, z: s.z, radius: 0.55, name: 'District Signpost' });
    });

    // 5. Pine Forest & Perimeter Snowy Pines
    const treePositions = [
      // Pine Forest dense woods (East: x 36..82)
      [42, 18], [50, 26], [62, 22], [74, 16], [76, -4], [68, -22], [54, -26], [42, -22],
      [48, -2], [65, 6], [78, 28], [38, 30], [58, 34],
      // Frozen Lake shoreline pines (West: x -82..-36)
      [-38, -22], [-48, -28], [-66, -26], [-78, -12], [-78, 12], [-68, 24], [-48, 26],
      // Village corner gardens
      [-14, -8], [14, 8], [-24, 30], [24, -30],
      // Perimeter border woods
      [-84, -40], [-84, 0], [-84, 40], [84, -40], [84, 0], [84, 40],
      [-40, 80], [0, 80], [40, 80],
    ];
    treePositions.forEach(([tx, tz], i) => {
      const scale = 0.85 + (i % 4) * 0.16;
      const tree = createSnowyPine(scale);
      tree.position.set(tx, 0, tz);
      this.addChunkProp(tree, tx, tz);
      this.obstacles.push({ x: tx, z: tz, radius: 1.05 * scale, name: 'Pine Tree' });
    });

    // 6. Abominable Mountain & Frost King's Domain Boulders (North ridge framing)
    const boulderCoords = [
      [-20, -32, 1.3], [20, -32, 1.4], [-26, -46, 1.5], [26, -46, 1.5],
      [-16, -56, 1.2], [16, -56, 1.2], [-30, -68, 1.6], [30, -68, 1.6],
      [-26, -84, 1.7], [26, -84, 1.7], [0, -88, 1.8],
    ];
    boulderCoords.forEach(([bx, bz, sc]) => {
      const rock = createMountainBoulder(sc);
      rock.position.set(bx, 0, bz);
      this.addChunkProp(rock, bx, bz);
      this.obstacles.push({ x: bx, z: bz, radius: 1.85 * sc, name: 'Alpine Ridge Boulder' });
    });

    // 7. Interactive Snow Drifts & Buried Treasures across districts
    this.spawnInteractiveDrifts();

    // 8. Dynamic Environmental Obstacles (Frozen Mailboxes, Traffic Cones, Black Ice Patches)
    this.spawnEnvironmentalObstacles();
  }

  private spawnInteractiveDrifts() {
    const driftConfigs: Array<{
      x: number;
      z: number;
      type: 'drift' | 'snowman' | 'buried_car' | 'ice';
      health: number;
    }> = [
      { x: -34, z: -4, type: 'buried_car', health: 4 },
      { x: 24, z: 24, type: 'buried_car', health: 4 },
      { x: 16, z: 14, type: 'snowman', health: 3 },
      { x: -16, z: 24, type: 'snowman', health: 3 },
      { x: 46, z: 12, type: 'snowman', health: 3 },
      { x: -48, z: -18, type: 'snowman', health: 3 },
      { x: 0, z: 20, type: 'drift', health: 2 },
      { x: 0, z: -18, type: 'drift', health: 2 },
      { x: 18, z: 0, type: 'drift', health: 2 },
      { x: -18, z: 0, type: 'drift', health: 2 },
      { x: 42, z: -4, type: 'drift', health: 2 },
      { x: -44, z: 6, type: 'drift', health: 2 },
      { x: 0, z: -40, type: 'drift', health: 3 },
      { x: -8, z: -2, type: 'ice', health: 3 },
      { x: 8, z: 2, type: 'ice', health: 3 },
    ];

    const moundGeom = new THREE.SphereGeometry(1.4, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const iceMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.25, metalness: 0.3 });

    driftConfigs.forEach((cfg, idx) => {
      let mesh: THREE.Group | THREE.Mesh;
      if (cfg.type === 'buried_car') mesh = createBuriedCar();
      else if (cfg.type === 'snowman') mesh = createSnowman();
      else if (cfg.type === 'ice') mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.12, 14), iceMat);
      else {
        mesh = new THREE.Mesh(moundGeom, snowMat);
        mesh.scale.set(1.2, 0.7, 1.2);
      }

      mesh.position.set(cfg.x, 0, cfg.z);
      this.scene.add(mesh);

      this.snowSim.drifts.push({
        id: `drift_${idx}`,
        x: cfg.x,
        z: cfg.z,
        radius: cfg.type === 'buried_car' ? 1.8 : 1.3,
        type: cfg.type,
        health: cfg.health,
        maxHealth: cfg.health,
        mesh,
        cleared: false,
      });
    });
  }

  public spawnEnvironmentalObstacles() {
    this.envObstacles.forEach((obs) => this.scene.remove(obs.mesh));
    this.envObstacles = [];

    const obstacleConfigs: Array<{
      type: ObstacleType;
      x: number;
      z: number;
      rotY?: number;
      radius: number;
    }> = [
      // Frozen Mailboxes
      { type: 'mailbox', x: -11, z: 20.5, rotY: 0, radius: 0.65 },
      { type: 'mailbox', x: 11, z: 20.5, rotY: 0, radius: 0.65 },
      { type: 'mailbox', x: -11, z: -18.5, rotY: Math.PI, radius: 0.65 },
      { type: 'mailbox', x: 11, z: -18.5, rotY: Math.PI, radius: 0.65 },
      { type: 'mailbox', x: -40, z: 12, rotY: Math.PI / 2, radius: 0.65 },
      { type: 'mailbox', x: 52, z: 11, rotY: -Math.PI / 2, radius: 0.65 },

      // Traffic Cones
      { type: 'cone', x: -2.2, z: 14.0, radius: 0.48 },
      { type: 'cone', x: 2.2, z: 18.5, radius: 0.48 },
      { type: 'cone', x: -2.2, z: 23.0, radius: 0.48 },
      { type: 'cone', x: 2.2, z: -13.0, radius: 0.48 },
      { type: 'cone', x: -2.2, z: -17.5, radius: 0.48 },
      { type: 'cone', x: 18.0, z: -2.2, radius: 0.48 },
      { type: 'cone', x: -18.0, z: 2.2, radius: 0.48 },
      { type: 'cone', x: 35.0, z: 2.0, radius: 0.48 },

      // Black Ice Patches
      { type: 'ice_patch', x: 0, z: 7.0, radius: 2.5 },
      { type: 'ice_patch', x: 0, z: -7.0, radius: 2.5 },
      { type: 'ice_patch', x: -34, z: 2.0, radius: 2.6 },
      { type: 'ice_patch', x: -46, z: -14.0, radius: 2.8 },
      { type: 'ice_patch', x: 16, z: 12.0, radius: 2.3 },
      { type: 'ice_patch', x: 4, z: -48.0, radius: 2.7 },
    ];

    obstacleConfigs.forEach((cfg, idx) => {
      let mesh: THREE.Group;
      let name = '';
      if (cfg.type === 'mailbox') {
        mesh = createFrozenMailbox();
        mesh.rotation.y = cfg.rotY ?? 0;
        name = 'Frozen Mailbox';
      } else if (cfg.type === 'cone') {
        mesh = createTrafficCone();
        name = 'Traffic Cone';
      } else {
        mesh = createIcyPatchMesh(cfg.radius, cfg.radius * 0.85);
        name = 'Black Ice Patch';
      }

      mesh.position.set(cfg.x, 0, cfg.z);
      this.scene.add(mesh);

      this.envObstacles.push({
        id: `env_obs_${idx}`,
        type: cfg.type,
        x: cfg.x,
        z: cfg.z,
        radius: cfg.radius,
        name,
        mesh,
        knocked: false,
        vx: 0,
        vz: 0,
        rotVel: 0,
        tiltAngle: 0,
        isMelted: false,
        nearMissAwarded: false,
      });
    });
  }

  public rebuildPlayerPlow() {
    if (this.plowMesh) {
      this.scene.remove(this.plowMesh);
    }

    this.plowMesh = createSnowplow({
      plowWidthLevel: this.upgrades.plowWidth,
      heatedBlade: this.upgrades.heatedBlade > 0,
      colorTheme: this.visualCustomization.colorIndex ?? this.vehicleColorTheme,
      tireTraction: this.upgrades.tireTraction,
      gritSpreader: this.upgrades.gritSpreader,
      beaconStyle: this.visualCustomization.beaconStyle,
      bladeDecal: this.visualCustomization.bladeDecal,
      licensePlate: this.visualCustomization.licensePlate,
    });

    this.plowMesh.position.set(this.playerX, 0, this.playerZ);
    this.plowMesh.rotation.y = this.playerAngle;
    this.scene.add(this.plowMesh);
  }

  private bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('resize', this.onWindowResize);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    this.keys[e.key.toLowerCase()] = true;
    soundManager.ensureRunning();

    if (this.isTitleScreen || this.isPaused) return;
    if (e.key === 'z' || e.key === 'Z' || e.key === 'j' || e.key === 'J') this.adventure?.attack();
    if (e.key === 'x' || e.key === 'X' || e.key === 'k' || e.key === 'K') this.adventure?.throwSnowball();
    if (e.key === 'b' || e.key === 'B' || e.key === 'u' || e.key === 'U') this.adventure?.special();
    if (e.key === 'v' || e.key === 'V' || e.key === 'r' || e.key === 'R') this.adventure?.contextInteract();
    if (e.key === 'q' || e.key === 'Q') this.adventure?.dodge();

    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.key.toLowerCase()] = false;
  };

  private handleWindowBlur = () => {
    this.keys = {};
    this.virtualInput = { forward: 0, steer: 0, boost: false };
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = () => {
    this.contextLost = false;
    this.onWindowResize();
  };

  private onWindowResize = () => {
    if (!this.container || !this.renderer || !this.camera) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobileProfile.pixelRatioCap));
  };

  private startLoop() {
    const tick = () => {
      if (this.isDisposed) return;
      this.animFrameId = requestAnimationFrame(tick);
      if (this.contextLost) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.render();
    };
    this.animFrameId = requestAnimationFrame(tick);
  }

  public getDistrictAt(x: number, z: number): DistrictInfo {
    if (z <= -58) return DISTRICTS.domain;
    if (z <= -28 && Math.abs(x) <= 44) return DISTRICTS.mountain;
    if (x <= -32) return DISTRICTS.lake;
    if (x >= 32) return DISTRICTS.forest;
    return DISTRICTS.village;
  }

  private updateChunkVisibility() {
    const maxDistSq = this.mobileProfile.chunkCullDistance * this.mobileProfile.chunkCullDistance;
    const maxLights = this.mobileProfile.maxActivePointLights;
    let activeLights = 0;

    for (let i = 0; i < this.chunkProps.length; i++) {
      const prop = this.chunkProps[i];
      const dx = prop.x - this.playerX;
      const dz = prop.z - this.playerZ;
      const dSq = dx * dx + dz * dz;
      const visible = dSq <= maxDistSq;
      prop.mesh.visible = visible;
      if (prop.light) {
        if (visible && dSq < 1100 && activeLights < maxLights) {
          prop.light.visible = true;
          activeLights++;
        } else {
          prop.light.visible = false;
        }
      }
    }
  }

  private update(dt: number) {
    if (this.isPaused) return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 6.0);
    }

    if (this.isTitleScreen) {
      const time = this.clock.getElapsedTime();
      this.camera.position.x = 24 * Math.cos(time * 0.14);
      this.camera.position.z = 24 * Math.sin(time * 0.14);
      this.camera.position.y = 18;
      this.camera.lookAt(0, 1.5, 0);
      this.particles.update(dt, 0, 0, this.weatherState.intensity);
      return;
    }

    // 1. Input processing
    let forwardInput = 0;
    let steerInput = 0;

    if (this.keys['w'] || this.keys['arrowup']) forwardInput += 1;
    if (this.keys['s'] || this.keys['arrowdown']) forwardInput -= 0.65;
    if (this.keys['a'] || this.keys['arrowleft']) steerInput += 1;
    if (this.keys['d'] || this.keys['arrowright']) steerInput -= 1;

    if (this.virtualInput.forward !== 0) forwardInput = this.virtualInput.forward;
    if (this.virtualInput.steer !== 0) steerInput = this.virtualInput.steer;

    const wantBoost = this.keys[' '] || this.keys['shift'] || this.virtualInput.boost;
    if (wantBoost && this.boostGauge > 5 && forwardInput !== 0) {
      this.isBoosting = true;
      this.boostGauge = Math.max(0, this.boostGauge - dt * 28);
      this.particles.emitBoostTrail(
        this.playerX,
        0.4,
        this.playerZ,
        Math.sin(this.playerAngle),
        Math.cos(this.playerAngle)
      );
      CareerManager.addStat('totalBoostSeconds', dt);
      const { justCompleted } = updateChallengeProgress('boost_time', dt, true);
      if (justCompleted) this.onChallengeCompleted(justCompleted);
    } else {
      this.isBoosting = false;
      const rechargeRate = 14 + this.upgrades.turboTank * 9;
      this.boostGauge = Math.min(100, this.boostGauge + dt * rechargeRate);
    }

    // Weather cycle & snow accumulation
    this.missionElapsedSeconds += dt;
    this.weatherState.durationLeft -= dt;

    if (
      this.weatherState.nextWeather === 'blizzard' &&
      this.weatherState.durationLeft <= 14 &&
      !this.hasWarnedUpcomingBlizzard
    ) {
      this.hasWarnedUpcomingBlizzard = true;
      soundManager.playWeatherWarning();
      haptics.blizzardAlert();
      this.triggerFloatingText('⚠️ BLIZZARD ALERT: Whiteout in 14s!', '#f87171', 1.3);
    }

    if (this.weatherState.durationLeft <= 0) {
      this.cycleWeather();
    }

    const gritFactor = 1.0 + (this.upgrades.gritSpreader || 0) * 2.2;
    this.snowSim.accumulateSnow(dt, this.weatherState.intensity, gritFactor);

    // 2. Ice & Black Ice Physics
    const distToLake = Math.hypot(this.playerX - -56, this.playerZ - -4);
    const isOnLakeIce = distToLake < 14.5;

    let isOnBlackIce = false;
    for (const obs of this.envObstacles) {
      if (obs.type === 'ice_patch' && !obs.isMelted) {
        const dSq = (this.playerX - obs.x) ** 2 + (this.playerZ - obs.z) ** 2;
        if (dSq < obs.radius * obs.radius) {
          if (this.upgrades.heatedBlade > 0 || this.upgrades.gritSpreader > 0) {
            obs.isMelted = true;
            obs.mesh.visible = false;
            this.particles.emitSnowSpray(obs.x, 0.35, obs.z, 0, 1, 2.5, 12, true);
            soundManager.playIceMeltSteam();
            haptics.unbury();
            this.addCoins(this.upgrades.heatedBlade > 0 ? 50 : 35);
            this.triggerFloatingText(
              this.upgrades.heatedBlade > 0 ? '♨️ Black Ice Melted! +50 🪙' : '🧂 Road Salted! +35 🪙',
              '#38bdf8',
              1.15
            );
            CareerManager.addStat('totalSnowCleared', 30);
          } else {
            isOnBlackIce = true;
          }
          break;
        }
      }
    }

    const isOnIce = isOnLakeIce || isOnBlackIce;
    const iceGrip = this.upgrades.tireTraction >= 3 ? 1.0 : this.upgrades.tireTraction === 2 ? 0.72 : 0.28;
    const gripFactor = isOnIce ? iceGrip : 1.0;

    if (isOnBlackIce && Math.abs(this.playerSpeed) > 2.4 && performance.now() - this.lastSkidAudioTime > 1000) {
      this.lastSkidAudioTime = performance.now();
      soundManager.playIceSkid();
      haptics.skid();
      this.triggerFloatingText('❄️ Black Ice Slip!', '#67e8f9', 1.0);
    }

    for (const obs of this.envObstacles) {
      if (obs.type === 'cone' && obs.knocked) {
        obs.x += (obs.vx || 0) * dt;
        obs.z += (obs.vz || 0) * dt;
        obs.vx = THREE.MathUtils.damp(obs.vx || 0, 0, 3.0, dt);
        obs.vz = THREE.MathUtils.damp(obs.vz || 0, 0, 3.0, dt);
        obs.mesh.position.set(obs.x, 0, obs.z);
        obs.mesh.rotation.y += (obs.rotVel || 0) * dt;
        obs.mesh.rotation.z = THREE.MathUtils.damp(obs.mesh.rotation.z, Math.PI / 2.2, 4.5, dt);
      }
    }

    const maxSpeed = (9 + this.upgrades.enginePower * 2.8) * (this.isBoosting ? 1.55 : 1.0);
    const accel = (14 + this.upgrades.enginePower * 3.5) * (this.isBoosting ? 1.45 : 1.0) * gripFactor;
    const turnRate = 2.6 * (isOnIce ? 0.45 + gripFactor * 0.55 : 1.0);

    if (forwardInput !== 0) {
      this.playerSpeed += forwardInput * accel * dt;
      this.playerSpeed = THREE.MathUtils.clamp(this.playerSpeed, -maxSpeed * 0.55, maxSpeed);
    } else {
      const friction = isOnIce ? 1.1 + gripFactor * 3.0 : 4.8;
      this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, 0, friction, dt);
    }

    if (Math.abs(this.playerSpeed) > 0.1 || Math.abs(steerInput) > 0.1) {
      const dirSign = this.playerSpeed >= -0.05 ? 1 : -1;
      this.playerAngle += steerInput * turnRate * dt * dirSign;
    }

    const forwardX = Math.sin(this.playerAngle);
    const forwardZ = Math.cos(this.playerAngle);

    let nextX = this.playerX + forwardX * this.playerSpeed * dt;
    let nextZ = this.playerZ + forwardZ * this.playerSpeed * dt;

    // Apply Dodge dash velocity if active
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      nextX += this.dashVelX * dt;
      nextZ += this.dashVelZ * dt;
      this.dashVelX = THREE.MathUtils.damp(this.dashVelX, 0, 4.5, dt);
      this.dashVelZ = THREE.MathUtils.damp(this.dashVelZ, 0, 4.5, dt);
    }

    // Open-world perimeter clamp (-86 to +86)
    const bound = 86;
    if (Math.abs(nextX) > bound || Math.abs(nextZ) > bound) {
      nextX = THREE.MathUtils.clamp(nextX, -bound, bound);
      nextZ = THREE.MathUtils.clamp(nextZ, -bound, bound);
      this.playerSpeed *= -0.2;
      this.onVehicleCollide('Mountain Border');
    }

    // Check vehicle ramming crates/barriers
    this.adventure?.checkVehicleBarrierRam(nextX, nextZ, this.playerSpeed, this.upgrades.heatedBlade > 0);

    // Static obstacles + adventure rescue cottages/unbroken barriers
    const blockingList = this.adventure
      ? [...this.obstacles, ...this.adventure.getBlockingObstacles()]
      : this.obstacles;

    for (const obs of blockingList) {
      const dx = nextX - obs.x;
      const dz = nextZ - obs.z;
      const distSq = dx * dx + dz * dz;
      const minRadius = obs.radius + 1.1;
      if (distSq < minRadius * minRadius) {
        const dist = Math.sqrt(distSq) || 0.001;
        nextX = obs.x + (dx / dist) * minRadius;
        nextZ = obs.z + (dz / dist) * minRadius;
        this.playerSpeed *= -0.25;
        this.onVehicleCollide(obs.name);
        break;
      }
    }

    // Dynamic Environmental Obstacles (mailboxes & cones)
    const bladeOffset = 2.15;
    const bladeX = nextX + forwardX * bladeOffset;
    const bladeZ = nextZ + forwardZ * bladeOffset;
    const bladeWidths = [1.8, 2.4, 3.0, 3.8];
    const plowWidth = bladeWidths[Math.min(this.upgrades.plowWidth - 1, 3)];

    for (const obs of this.envObstacles) {
      if (obs.type === 'mailbox') {
        const distSq = (nextX - obs.x) ** 2 + (nextZ - obs.z) ** 2;
        const hitRadius = obs.radius + 1.1;
        if (distSq < hitRadius * hitRadius) {
          const dist = Math.sqrt(distSq) || 0.001;
          nextX = obs.x + ((nextX - obs.x) / dist) * hitRadius;
          nextZ = obs.z + ((nextZ - obs.z) / dist) * hitRadius;
          this.playerSpeed *= -0.28;
          this.cameraShake = 0.6;
          this.hitstopTimer = 0.06;
          soundManager.playMailboxClang();
          haptics.obstacleStreakBreak();
          this.triggerFloatingText('📬 Mailbox Hit! Streak Broken!', '#f87171', 1.2);
          this.comboStreak = 0;
          this.maxCombo = 1;
        } else if (!obs.nearMissAwarded && Math.abs(this.playerSpeed) > 2.8) {
          const dist = Math.sqrt(distSq);
          if (dist > hitRadius && dist < hitRadius + 1.5) {
            obs.nearMissAwarded = true;
            this.addCoins(25);
            soundManager.playNearMissChime();
            this.comboTimer = Math.min(4.5, this.comboTimer + 1.2);
            this.triggerFloatingText('🎯 Mailbox Slalom! +25 🪙', '#34d399', 1.12);
          }
        }
      } else if (obs.type === 'cone' && !obs.knocked) {
        const distBodySq = (nextX - obs.x) ** 2 + (nextZ - obs.z) ** 2;
        const distBladeSq = (bladeX - obs.x) ** 2 + (bladeZ - obs.z) ** 2;
        const hitDist = obs.radius + plowWidth * 0.45;
        if (distBladeSq < hitDist * hitDist || distBodySq < (obs.radius + 1.0) ** 2) {
          obs.knocked = true;
          obs.vx = forwardX * (Math.abs(this.playerSpeed) + 3.8) * 0.85 + (Math.random() - 0.5) * 2;
          obs.vz = forwardZ * (Math.abs(this.playerSpeed) + 3.8) * 0.85 + (Math.random() - 0.5) * 2;
          obs.rotVel = (Math.random() - 0.5) * 12;
          this.playerSpeed *= 0.72;
          this.cameraShake = 0.32;
          soundManager.playConeThud();
          haptics.obstacleStreakBreak();
          this.triggerFloatingText('⚠️ Cone Struck!', '#fb923c', 1.15);
          this.comboStreak = 0;
          this.maxCombo = 1;
        } else if (!obs.nearMissAwarded && Math.abs(this.playerSpeed) > 2.8) {
          const dist = Math.sqrt(distBladeSq);
          if (dist > hitDist && dist < hitDist + 1.3) {
            obs.nearMissAwarded = true;
            this.addCoins(15);
            soundManager.playNearMissChime();
            this.comboTimer = Math.min(4.5, this.comboTimer + 0.9);
            this.triggerFloatingText('⛷️ Clean Slalom! +15 🪙', '#38bdf8', 1.08);
          }
        }
      }
    }

    this.playerX = nextX;
    this.playerZ = nextZ;

    // District Transition Detection
    const nextDistrict = this.getDistrictAt(this.playerX, this.playerZ);
    if (nextDistrict.id !== this.currentDistrict.id) {
      this.currentDistrict = nextDistrict;
      this.callbacks.onDistrictChange?.(nextDistrict);
      this.triggerFloatingText(`📍 ${nextDistrict.name}`, nextDistrict.accentColor, 1.25);
    }

    // Distance-based Chunk Prop & Light Culling (5 Hz)
    this.chunkUpdateTimer += dt;
    if (this.chunkUpdateTimer >= 0.2) {
      this.chunkUpdateTimer = 0;
      this.updateChunkVisibility();
    }

    // 3. Update Plow 3D Mesh
    if (this.plowMesh) {
      this.plowMesh.position.set(this.playerX, 0, this.playerZ);
      this.plowMesh.rotation.y = this.playerAngle;

      const wheels = (this.plowMesh as unknown as { wheels?: THREE.Group[] }).wheels;
      if (wheels) {
        const wheelRoll = (this.playerSpeed * dt) / 0.42;
        wheels.forEach((w) => {
          w.children[0].rotation.x += wheelRoll;
          w.children[1].rotation.x += wheelRoll;
        });
      }

      const beacon = (this.plowMesh as unknown as { beacon?: THREE.Mesh }).beacon;
      if (beacon) beacon.rotation.y += dt * 10;
    }

    // 4. Snow Plowing & Drift Clearing
    const plowBladeX = this.playerX + forwardX * bladeOffset;
    const plowBladeZ = this.playerZ + forwardZ * bladeOffset;
    const isMoving = Math.abs(this.playerSpeed) > 0.55;
    let clearedThisFrame = 0;

    if (isMoving) {
      clearedThisFrame = this.snowSim.plowSnow(
        plowBladeX,
        plowBladeZ,
        this.playerAngle,
        plowWidth,
        0.9,
        this.upgrades.heatedBlade > 0
      );

      this.particles.emitSnowSpray(
        plowBladeX,
        0.2,
        plowBladeZ,
        forwardX,
        forwardZ,
        plowWidth,
        this.isBoosting ? 5 : 2,
        this.upgrades.heatedBlade > 0
      );

      if (Math.random() < 0.3) {
        this.particles.emitExhaust(this.playerX + 0.68, 2.1, this.playerZ - 0.8, 1);
      }
    }

    this.snowSim.drifts.forEach((drift) => {
      if (drift.cleared) return;
      const dSq = (plowBladeX - drift.x) ** 2 + (plowBladeZ - drift.z) ** 2;
      const hitDist = drift.radius + plowWidth * 0.45;
      if (dSq < hitDist * hitDist && isMoving) {
        const hitDamage = this.upgrades.heatedBlade > 0 ? 2 : 1;
        drift.health -= hitDamage;
        if (drift.mesh) {
          const ratio = Math.max(0.2, drift.health / drift.maxHealth);
          drift.mesh.scale.set(ratio, ratio, ratio);
        }
        this.particles.emitSnowSpray(drift.x, 0.4, drift.z, forwardX, forwardZ, 2.0, 6);
        if (drift.health <= 0) {
          drift.cleared = true;
          if (drift.mesh) drift.mesh.visible = false;
          this.onDriftCleared(drift);
        }
      }
    });

    // 5. Combo & Scoring
    if (clearedThisFrame > 0) {
      this.comboTimer = 2.6;
      this.comboStreak++;
      const multiplier = Math.min(5, Math.floor(this.comboStreak / 10) + 1);
      if (multiplier > this.maxCombo) {
        this.maxCombo = multiplier;
        soundManager.playComboChime(multiplier);
        haptics.combo(multiplier);
        this.triggerFloatingText(`COMBO x${multiplier}!`, '#38bdf8', 1.28);
        const { justCompleted } = updateChallengeProgress('combo', multiplier, false);
        if (justCompleted) this.onChallengeCompleted(justCompleted);
      }

      const coinGain = Math.max(1, Math.floor(clearedThisFrame * 0.14 * multiplier));
      this.addCoins(coinGain);

      CareerManager.addStat('totalSnowCleared', Math.max(1, Math.round(clearedThisFrame * 0.4)));
      CareerManager.recordMax('highestComboStreak', this.comboStreak);

      if (this.weatherState.current === 'blizzard' || this.weatherState.current === 'steady') {
        const movedMeters = Math.abs(this.playerSpeed) * dt * 1.5;
        CareerManager.addStat('totalBlizzardDistance', Math.round(movedMeters));
        const { justCompleted } = updateChallengeProgress('blizzard_plow', movedMeters, true);
        if (justCompleted) this.onChallengeCompleted(justCompleted);
      }

      const clearance = this.snowSim.getClearPercentage();
      CareerManager.recordMax('highestClearancePct', Math.round(clearance));
      const { justCompleted: clearCompleted } = updateChallengeProgress('clearance', Math.round(clearance), false);
      if (clearCompleted) this.onChallengeCompleted(clearCompleted);
    } else if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboStreak = 0;
        this.maxCombo = 1;
      }
    }

    // 6. Audio & Particles
    const normSpeed = Math.abs(this.playerSpeed) / maxSpeed;
    soundManager.updateVehicleAudio(normSpeed, clearedThisFrame > 0, this.isBoosting);
    this.particles.update(dt, this.playerX, this.playerZ, this.weatherState.intensity);
    soundManager.updateWeatherAudio(this.weatherState.intensity);

    // 7. Camera Follow
    this.updateCamera(dt);

    // 8. Adventure Layer
    if (this.adventure) {
      this.adventure.update(dt);
    }

    // 9. UI Callbacks
    const kmh = Math.round(Math.abs(this.playerSpeed) * 3.6);
    this.callbacks.onSpeedUpdate(kmh, Math.round(this.boostGauge));
    this.callbacks.onScoreUpdate(
      this.coins,
      this.maxCombo,
      this.snowSim.getClearPercentage(),
      this.calculateCurrentScore()
    );
    this.callbacks.onWeatherUpdate(this.weatherState);
  }

  public cycleWeather() {
    const sequence: WeatherType[] = ['flurries', 'steady', 'blizzard', 'clear'];
    const curIdx = sequence.indexOf(this.weatherState.current);
    const nextType = sequence[(curIdx + 1) % sequence.length];
    const nextNextType = sequence[(curIdx + 2) % sequence.length];

    let intensity = 0.35;
    let name = 'Gentle Flurries';
    let duration = 45;

    if (nextType === 'steady') {
      intensity = 0.6;
      name = 'Steady Snowfall';
      duration = 45;
      this.triggerFloatingText('🌨️ Heavy Snowfall Rolling In', '#93c5fd', 1.15);
    } else if (nextType === 'blizzard') {
      intensity = 1.0;
      name = 'Blizzard Whiteout!';
      duration = 32;
      this.triggerFloatingText('⚠️ BLIZZARD WHITEOUT!', '#f87171', 1.35);
    } else if (nextType === 'clear') {
      intensity = 0.05;
      name = 'Crisp Sun Break';
      duration = 32;
      this.triggerFloatingText('☀️ Calm Alpine Skies', '#fbbf24', 1.1);
    }

    this.weatherState = {
      current: nextType,
      intensity,
      name,
      icon: nextType === 'blizzard' ? '🌪️' : nextType === 'steady' ? '🌨️' : nextType === 'clear' ? '☀️' : '❄️',
      durationLeft: duration,
      totalDuration: duration,
      nextWeather: nextNextType,
      forecast: this.buildForecast(nextType, duration),
    };
    this.hasWarnedUpcomingBlizzard = false;
    this.callbacks.onWeatherUpdate(this.weatherState);
  }

  public buildForecast(currentType: WeatherType, currentDurationLeft: number): WeatherForecastItem[] {
    const sequence: WeatherType[] = ['flurries', 'steady', 'blizzard', 'clear'];
    const curIdx = sequence.indexOf(currentType);
    const forecast: WeatherForecastItem[] = [];
    let cumTime = currentDurationLeft;

    for (let step = 1; step <= 3; step++) {
      const type = sequence[(curIdx + step) % sequence.length];
      let name = 'Gentle Flurries';
      let icon = '❄️';
      let intensity = 0.35;
      let duration = 45;
      let alertLevel: WeatherForecastItem['alertLevel'] = 'normal';
      let impactDescription = 'Light snow accumulation. Roads remain manageable.';

      if (type === 'steady') {
        name = 'Steady Snowfall';
        icon = '🌨️';
        intensity = 0.6;
        duration = 45;
        alertLevel = 'advisory';
        impactDescription = 'Moderate build-up. Re-accumulates faster on trails.';
      } else if (type === 'blizzard') {
        name = 'Blizzard Whiteout';
        icon = '🌪️';
        intensity = 1.0;
        duration = 32;
        alertLevel = 'severe';
        impactDescription = 'Severe storm! Rapid snowdrifts & fierce gusts.';
      } else if (type === 'clear') {
        name = 'Crisp Sun Break';
        icon = '☀️';
        intensity = 0.05;
        duration = 32;
        alertLevel = 'normal';
        impactDescription = 'Calm skies. Ideal window for exploration & combat.';
      }

      forecast.push({
        type,
        name,
        icon,
        intensity,
        startsInSeconds: Math.round(cumTime),
        durationSeconds: duration,
        alertLevel,
        impactDescription,
      });
      cumTime += duration;
    }

    return forecast;
  }

  public calculateCurrentScore(): number {
    const adv = this.adventure?.state;
    const combatScore = adv
      ? adv.defeatedSnowmen * 120 +
        adv.defeatedBigfoots * 650 +
        adv.rescuedNeighbors * 500 +
        (adv.bossDefeated ? 3500 : 0) +
        (adv.krampusDefeated ? 5000 : 0)
      : 0;
    const clearance = this.snowSim.getClearPercentage();
    const comboBonus = this.maxCombo * 300;
    const unburiedBonus = this.unburiedItemsCount * 250;
    return Math.round(clearance * 60 + comboBonus + unburiedBonus + combatScore);
  }

  private onVehicleCollide(obstacleName: string) {
    this.cameraShake = 0.45;
    this.hitstopTimer = 0.05;
    soundManager.playBumpSound();
    haptics.impact();
    if (this.comboStreak > 12) {
      this.triggerFloatingText(`${obstacleName} Bump!`, '#f87171', 1.0);
    }
    this.comboStreak = 0;
    this.maxCombo = 1;
  }

  private onDriftCleared(drift: SnowDriftItem) {
    this.particles.emitSparkles(drift.x, 0.8, drift.z, 18);
    soundManager.playCoinSparkle();

    if (drift.type === 'buried_car') {
      this.addCoins(250);
      this.unburiedItemsCount++;
      CareerManager.addStat('totalRescues', 1);
      this.triggerFloatingText('Rescued Classic Car! +250 🪙', '#34d399', 1.35);
      haptics.unbury();
      const { justCompleted } = updateChallengeProgress('unbury', 1, true);
      if (justCompleted) this.onChallengeCompleted(justCompleted);
    } else if (drift.type === 'snowman') {
      this.addCoins(140);
      this.unburiedItemsCount++;
      CareerManager.addStat('totalRescues', 1);
      this.triggerFloatingText('Snowman Unearthed! +140 🪙', '#60a5fa', 1.25);
      haptics.unbury();
      const { justCompleted } = updateChallengeProgress('unbury', 1, true);
      if (justCompleted) this.onChallengeCompleted(justCompleted);
    } else if (drift.type === 'ice') {
      this.addCoins(100);
      this.triggerFloatingText('Ice Cracked! +100 🪙', '#a78bfa', 1.15);
      haptics.impact();
    } else {
      this.addCoins(50);
      this.triggerFloatingText('Drift Cleared! +50 🪙', '#fbbf24', 1.1);
      const { justCompleted } = updateChallengeProgress('drifts', 1, true);
      if (justCompleted) this.onChallengeCompleted(justCompleted);
    }
  }

  public onChallengeCompleted(challenge: { title: string; rewardCoins: number }) {
    this.addCoins(challenge.rewardCoins);
    soundManager.playVictoryFanfare();
    haptics.challengeComplete();
    this.triggerFloatingText(`🎯 Challenge: ${challenge.title}! +${challenge.rewardCoins} 🪙`, '#fbbf24', 1.35);
  }

  private triggerFloatingText(text: string, color: string, scale: number = 1.0) {
    this.callbacks.onFloatingText({
      id: `${Date.now()}_${Math.random()}`,
      text,
      x: window.innerWidth / 2 + (Math.random() - 0.5) * 60,
      y: window.innerHeight * 0.34 + (Math.random() - 0.5) * 35,
      color,
      scale,
      createdAt: Date.now(),
    });
  }

  private updateCamera(dt: number) {
    const targetX = this.playerX;
    const targetY = 1.2;
    const targetZ = this.playerZ;

    const isMobile = window.innerWidth < 760 || this.camera.aspect < 1.0;
    let camOffsetX = isMobile ? 21 : 18;
    let camOffsetY = isMobile ? 22 : 19;
    let camOffsetZ = isMobile ? 21 : 18;

    if (this.cameraViewMode === 'chase') {
      const backAngle = this.playerAngle + Math.PI;
      camOffsetX = Math.sin(backAngle) * (isMobile ? 12 : 10);
      camOffsetY = isMobile ? 6.8 : 5.8;
      camOffsetZ = Math.cos(backAngle) * (isMobile ? 12 : 10);
    } else if (this.cameraViewMode === 'top') {
      camOffsetX = 0.1;
      camOffsetY = isMobile ? 38 : 32;
      camOffsetZ = 0.1;
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX + camOffsetX, 5.2, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camOffsetY, 5.2, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ + camOffsetZ, 5.2, dt);

    if (this.cameraShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.6;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.4;
      this.camera.position.z += (Math.random() - 0.5) * this.cameraShake * 0.6;
    }

    _camTarget.set(targetX, targetY, targetZ);
    this.camera.lookAt(_camTarget);
  }

  private render() {
    this.renderer.render(this.scene, this.camera);
  }

  public startGame(mode: GameMode = 'campaign', resetCampaign: boolean = false) {
    this.gameMode = mode;
    this.isTitleScreen = false;
    this.isPaused = false;
    soundManager.ensureRunning();
    soundManager.playVictoryFanfare();

    if (resetCampaign) {
      resetStoryProgress();
    }

    if (this.adventure) {
      this.adventure.dispose();
      this.adventure = null;
    }

    this.adventure = new AdventureSystem(
      this.scene,
      {
        getPlayer: () => ({ x: this.playerX, z: this.playerZ, angle: this.playerAngle }),
        getUpgrades: () => this.upgrades,
        onFloat: (text, color = '#f8fafc', scale = 1) => this.triggerFloatingText(text, color, scale),
        onReward: (reward) => this.addCoins(reward),
        onBurst: (x, y, z, r, g, b, count, speed) => this.particles.emitBurst(x, y, z, r, g, b, count, speed),
        onShake: (amount, hitstop = 0) => {
          this.cameraShake = Math.max(this.cameraShake, amount);
          if (hitstop > 0) this.hitstopTimer = Math.max(this.hitstopTimer, hitstop);
        },
        onDodgeDash: (vx, vz) => {
          this.dashVelX = vx;
          this.dashVelZ = vz;
          this.dashTimer = 0.28;
        },
        onMissionComplete: (index) => {
          this.currentMissionIndex = Math.min(index, this.missions.length - 1);
          CareerManager.addStat('missionsCompleted', 1);
        },
        onFrostKingDefeated: () => {
          // Frost King shatters, revealing Krampus — do NOT end the campaign yet
          this.setTimeOfDay('sunset');
          CareerManager.addStat('missionsCompleted', 1);
          updateSaveData({ coins: this.coins });
        },
        onBossDefeated: () => {
          // True campaign finale occurs ONLY after Krampus is defeated
          this.setTimeOfDay('dawn');
          this.snowSim.triggerSpringMelt();
          this.weatherState = {
            current: 'clear',
            intensity: 0.02,
            name: 'Warm Spring Dawn',
            icon: '☀️',
            durationLeft: 999,
            totalDuration: 999,
            nextWeather: 'clear',
            forecast: this.buildForecast('clear', 120),
          };
          this.callbacks.onWeatherUpdate(this.weatherState);
          CareerManager.addStat('missionsCompleted', 1);
          updateSaveData({ coins: this.coins });
          window.setTimeout(() => {
            if (!this.isDisposed && !this.isTitleScreen) {
              this.callbacks.onAdventureVictory?.();
            }
          }, 1600);
        },
        onOptionalBossDefeated: (name) => {
          updateSaveData({ coins: this.coins });
          this.triggerFloatingText('🎖️ ' + name + ' CONQUERED — ENDGAME CHALLENGE COMPLETE!', '#c4b5fd', 1.3);
        },
        onPlayerDefeated: () => {
          this.isPaused = true;
          this.callbacks.onAdventureDefeat?.();
        },
      },
      mode
    );

    this.playerX = 0;
    this.playerZ = 14;
    this.playerAngle = Math.PI;
    this.playerSpeed = 0;
    this.updateChunkVisibility();
  }

  public respawnAtVillage() {
    this.playerX = 0;
    this.playerZ = 14;
    this.playerAngle = Math.PI;
    this.playerSpeed = 0;
    this.dashTimer = 0;
    this.adventure?.restoreFullHealth();
    this.isPaused = false;
    this.triggerFloatingText('❤️ Back at Frostpine Square!', '#4ade80', 1.25);
  }

  public resetLevel() {
    this.snowSim.resetSnow();
    this.spawnEnvironmentalObstacles();
    this.playerX = 0;
    this.playerZ = 14;
    this.playerAngle = Math.PI;
    this.playerSpeed = 0;
    this.comboStreak = 0;
    this.maxCombo = 1;
    this.unburiedItemsCount = 0;
    this.missionElapsedSeconds = 0;
    this.setTimeOfDay('morning');
    this.weatherState = {
      current: 'flurries',
      intensity: 0.35,
      name: 'Gentle Flurries',
      icon: '❄️',
      durationLeft: 45,
      totalDuration: 45,
      nextWeather: 'steady',
      forecast: this.buildForecast('flurries', 45),
    };
    this.hasWarnedUpcomingBlizzard = false;
    if (this.adventure) this.adventure.reset(false);
    this.updateChunkVisibility();
  }

  public nextMission() {
    this.currentMissionIndex = 0;
    resetStoryProgress();
    this.resetLevel();
  }

  public dispose() {
    this.isDisposed = true;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
    }
    this.achievementUnsubscribe?.();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('resize', this.onWindowResize);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.particles.dispose();
    this.snowSim.dispose();
    this.adventure?.dispose();
    this.renderer.dispose();
    soundManager.destroy();
  }
}
