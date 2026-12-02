import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundManager } from '../audio/synthAudio';
import { ParticleSystem } from './particleSystem';
import {
  createBuriedCar,
  createCozyCottage,
  createFrozenMailbox,
  createIcyPatchMesh,
  createSnowman,
  createSnowplow,
  createSnowyPine,
  createStreetLamp,
  createTownSquareTree,
  createTrafficCone,
} from './proceduralModels';
import { SnowDriftItem, SnowSimulation } from './snowGrid';
import { FloatingText, GameMode, Mission, ObstacleType, TimeOfDay, VehicleUpgrades, VisualCustomization, WeatherForecastItem, WeatherState, WeatherType } from './types';
import { haptics } from './haptics';
import { updateChallengeProgress } from './dailyChallenges';
import { CareerManager } from './achievements';
import { AdventureSystem } from './adventureSystem';
import { getMobileProfile } from './mobile';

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

// Pre-allocated math helpers for zero GC in loop
const _vec3 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

export interface GameEngineCallbacks {
  onScoreUpdate: (coins: number, combo: number, clearancePct: number, currentScore: number) => void;
  onMissionProgress: (mission: Mission, completed: boolean) => void;
  onFloatingText: (item: FloatingText) => void;
  onSpeedUpdate: (speedKmH: number, boostPct: number) => void;
  onWeatherUpdate: (weather: WeatherState) => void;
  onAdventureDefeat?: () => void;
}

export class GameEngine {
  public container: HTMLElement;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  private animFrameId: number | null = null;
  private clock: THREE.Clock;

  // Systems
  public snowSim: SnowSimulation;
  public particles: ParticleSystem;
  public callbacks: GameEngineCallbacks;
  public adventure: AdventureSystem | null = null;

  // Player Vehicle
  public plowMesh: THREE.Group | null = null;
  public playerX = 0;
  public playerZ = 0;
  public playerAngle = 0;
  public playerSpeed = 0;
  public playerSteer = 0;
  public isBoosting = false;
  public boostGauge = 100; // 0 to 100

  // Upgrades & Stats
  public upgrades: VehicleUpgrades = {
    plowWidth: 1,
    enginePower: 1,
    tireTraction: 1,
    heatedBlade: 0,
    snowChute: 0,
    gritSpreader: 0,
    turboTank: 1,
  };
  public vehicleColorTheme = 0;
  public visualCustomization: VisualCustomization = {
    colorIndex: 0,
    bladeDecal: 'standard',
    beaconStyle: 'amber_single',
    licensePlate: 'SNOW-01',
  };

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
    forecast: [
      {
        type: 'steady',
        name: 'Steady Snowfall',
        icon: '🌨️',
        intensity: 0.6,
        startsInSeconds: 45,
        durationSeconds: 45,
        alertLevel: 'advisory',
        impactDescription: 'Moderate snowfall. Roads accumulate snow 2x faster.',
      },
      {
        type: 'blizzard',
        name: 'Blizzard Whiteout',
        icon: '🌪️',
        intensity: 1.0,
        startsInSeconds: 90,
        durationSeconds: 32,
        alertLevel: 'severe',
        impactDescription: 'Extreme snowfall & howling wind! Snowdrifts reform rapidly!',
      },
      {
        type: 'clear',
        name: 'Crisp Sun Break',
        icon: '☀️',
        intensity: 0.05,
        startsInSeconds: 122,
        durationSeconds: 30,
        alertLevel: 'normal',
        impactDescription: 'Calm skies. Zero snow accumulation, ideal for 100% sweep.',
      },
    ],
  };
  public missionElapsedSeconds = 0;

  // Game Progress
  public gameMode: GameMode = 'campaign';
  public currentMissionIndex = 0;
  public missions: Mission[] = [
    {
      id: 'm1',
      title: 'Main Avenue Morning Rush',
      district: 'Village Square',
      description: 'Clear at least 45% of the snow on Main Avenue to let the school bus pass!',
      targetClearPercentage: 45,
      rewardCoins: 250,
    },
    {
      id: 'm2',
      title: 'North-East Cottage Rescue',
      district: 'Pine Haven',
      description: 'Plow the residential lane to 65% and unbury 2 stranded snowmen!',
      targetClearPercentage: 65,
      targetBuryPoints: 2,
      rewardCoins: 450,
    },
    {
      id: 'm3',
      title: 'Lakeside Vintage Buggy',
      district: 'Frozen Pond',
      description: 'Clear the ice loop road to 75% and unbury the vintage teal buggy!',
      targetClearPercentage: 75,
      targetBuryPoints: 1,
      rewardCoins: 700,
    },
    {
      id: 'm4',
      title: 'Grand Winter Festival Clean Sweep',
      district: 'Whole Village',
      description: 'Clear 85% of all Frostpine Village streets and alleys for the holiday parade!',
      targetClearPercentage: 85,
      rewardCoins: 1200,
    },
  ];

  public coins = 150;
  public comboStreak = 0;
  public comboTimer = 0;
  public maxCombo = 1;
  public unburiedItemsCount = 0;

  // Environment & Lighting
  public timeOfDay: TimeOfDay = 'morning';
  private dirLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private groundMesh!: THREE.Mesh;

  // Obstacle collision boxes (buildings, trees, fences)
  private obstacles: { x: number; z: number; radius: number; name: string }[] = [];

  // Dynamic Environmental Obstacles (Frozen mailboxes, Traffic Cones, Black Ice Patches)
  public envObstacles: EnvironmentalObstacleItem[] = [];
  private lastSkidAudioTime = 0;
  private lastNearMissTime = 0;

  // Input state
  public keys: Record<string, boolean> = {};
  public virtualInput = { forward: 0, steer: 0, boost: false };
  public isCameraFree = false;
  public cameraViewMode: 'iso' | 'chase' | 'top' = 'iso';

  // State
  public isPaused = false;
  public isTitleScreen = true;
  private hitstopTimer = 0;
  private cameraShake = 0;
  private achievementUnsubscribe: (() => void) | null = null;
  private mobileProfile = getMobileProfile();

  constructor(container: HTMLElement, callbacks: GameEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.clock = new THREE.Clock();

    // 1. Scene setup
    this.scene = new THREE.Scene();

    // 2. Camera (Isometric angled perspective)
    const aspect = container.clientWidth / container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.5, 300);
    this.camera.position.set(24, 25, 24);

    // 3. Renderer with PBR color settings
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.mobileProfile.isLowEnd,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
      depth: true,
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobileProfile.pixelRatioCap));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.mobileProfile.isLowEnd;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // 4. Studio Environment
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 5. Initialize Subsystems
    this.snowSim = new SnowSimulation(100, this.mobileProfile.isLowEnd ? 384 : 512);
    this.particles = new ParticleSystem(this.scene);

    // 6. Build World
    this.setupLighting();
    this.setupGround();
    this.buildVillage();
    this.rebuildPlayerPlow();

    // 7. Event Listeners & Career Achievements Unlocks
    this.bindEvents();
    this.achievementUnsubscribe = CareerManager.onUnlock((badge) => {
      this.coins += badge.coinBonus;
      this.triggerFloatingText(`🏆 BADGE UNLOCKED: ${badge.title}! +${badge.coinBonus} 🪙`, '#fbbf24', 1.4);
    });

    // 8. Start Loop
    this.startLoop();
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.1);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffaed, 2.2);
    this.dirLight.position.set(30, 45, 25);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = this.mobileProfile.shadowMapSize;
    this.dirLight.shadow.mapSize.height = this.mobileProfile.shadowMapSize;
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 120;
    const d = this.mobileProfile.isMobile ? 46 : 52;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0004;
    this.dirLight.shadow.normalBias = 0.02;

    this.scene.add(this.dirLight);
    this.setTimeOfDay('morning');
  }

  public setTimeOfDay(time: TimeOfDay) {
    this.timeOfDay = time;
    if (time === 'morning') {
      this.scene.background = new THREE.Color(0xdbeafe);
      this.scene.fog = new THREE.Fog(0xdbeafe, this.mobileProfile.isMobile ? 35 : 45, this.mobileProfile.isMobile ? 95 : 120);
      this.dirLight.color.setHex(0xfffaed);
      this.dirLight.intensity = 2.4;
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x1e293b);
      this.hemiLight.intensity = 1.1;
      this.renderer.toneMappingExposure = 1.15;
    } else if (time === 'sunset') {
      this.scene.background = new THREE.Color(0xfbcfe8);
      this.scene.fog = new THREE.Fog(0xfbcfe8, this.mobileProfile.isMobile ? 32 : 40, this.mobileProfile.isMobile ? 90 : 115);
      this.dirLight.color.setHex(0xf97316);
      this.dirLight.intensity = 2.0;
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x312e81);
      this.hemiLight.intensity = 0.9;
      this.renderer.toneMappingExposure = 1.25;
    } else {
      // Night / Twilight
      this.scene.background = new THREE.Color(0x0f172a);
      this.scene.fog = new THREE.Fog(0x0f172a, this.mobileProfile.isMobile ? 24 : 30, this.mobileProfile.isMobile ? 78 : 95);
      this.dirLight.color.setHex(0x60a5fa);
      this.dirLight.intensity = 0.55;
      this.hemiLight.color.setHex(0x38bdf8);
      this.hemiLight.groundColor.setHex(0x020617);
      this.hemiLight.intensity = 0.45;
      this.renderer.toneMappingExposure = 0.95;
    }
  }

  /**
   * Setup Ground with custom dynamic snow shader blending
   */
  private setupGround() {
    // Procedural road cobblestone / asphalt texture
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 256;
    roadCanvas.height = 256;
    const rctx = roadCanvas.getContext('2d')!;

    // Wet dark asphalt / cobblestone base
    rctx.fillStyle = '#1e293b';
    rctx.fillRect(0, 0, 256, 256);

    // Subtle cobblestone pavers grid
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
    // Wet specular grain
    for (let i = 0; i < 400; i++) {
      rctx.fillStyle = Math.random() > 0.5 ? '#334155' : '#111827';
      rctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }

    const roadTexture = new THREE.CanvasTexture(roadCanvas);
    roadTexture.wrapS = THREE.RepeatWrapping;
    roadTexture.wrapT = THREE.RepeatWrapping;
    roadTexture.repeat.set(24, 24);
    roadTexture.colorSpace = THREE.SRGBColorSpace;

    // Ground Plane with dynamic snow mask
    const groundGeom = new THREE.PlaneGeometry(100, 100, 64, 64);
    groundGeom.rotateX(-Math.PI / 2);

    // Custom shader material extending MeshStandardMaterial for PBR lighting
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.8,
      metalness: 0.05,
    });

    groundMat.onBeforeCompile = (shader) => {
      shader.uniforms.snowMask = { value: this.snowSim.texture };
      shader.uniforms.roadMap = { value: roadTexture };

      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `
        #include <common>
        varying vec2 vWorldUv;
        `
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        vWorldUv = uv;
        `
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `
        #include <common>
        uniform sampler2D snowMask;
        uniform sampler2D roadMap;
        varying vec2 vWorldUv;
        `
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec4 snowCol = texture2D(snowMask, vWorldUv);
        vec4 roadCol = texture2D(roadMap, vWorldUv * 24.0);

        // Where snow is cleared (alpha low or red low), show road
        float snowFactor = snowCol.a * snowCol.r;
        vec3 finalAlbedo = mix(roadCol.rgb, vec3(0.96, 0.98, 1.0), clamp(snowFactor, 0.0, 1.0));
        diffuseColor.rgb = finalAlbedo;
        `
      );
    };

    this.groundMesh = new THREE.Mesh(groundGeom, groundMat);
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    // Frozen Lake / Pond at (-22, -2)
    const lakeGeom = new THREE.CylinderGeometry(8.5, 8.5, 0.15, 32);
    const lakeMat = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.1,
      metalness: 0.25,
      transmission: 0.75,
      ior: 1.33,
      transparent: true,
      opacity: 0.85,
    });
    const lakeMesh = new THREE.Mesh(lakeGeom, lakeMat);
    lakeMesh.position.set(-22, 0.02, -2);
    lakeMesh.receiveShadow = true;
    this.scene.add(lakeMesh);
  }

  /**
   * Build cozy Frostpine Village with cottages, trees, lanterns, snowdrifts
   */
  private buildVillage() {
    // 1. Cozy Cottages around the town
    const houseConfigs = [
      { x: -14, z: 24, rot: 0, style: 0 },
      { x: 14, z: 24, rot: 0, style: 1 },
      { x: -14, z: -24, rot: Math.PI, style: 2 },
      { x: 14, z: -24, rot: Math.PI, style: 0 },
      { x: -28, z: 12, rot: Math.PI / 2, style: 1 },
      { x: 28, z: 12, rot: -Math.PI / 2, style: 2 },
      { x: 28, z: -12, rot: -Math.PI / 2, style: 0 },
      { x: -34, z: -22, rot: 0.3, style: 1 },
      { x: 36, z: 28, rot: -0.4, style: 2 },
    ];

    houseConfigs.forEach((cfg) => {
      const house = createCozyCottage(cfg.style);
      house.position.set(cfg.x, 0, cfg.z);
      house.rotation.y = cfg.rot;
      this.scene.add(house);
      this.obstacles.push({ x: cfg.x, z: cfg.z, radius: 3.2, name: 'Cottage' });
    });

    // 2. Town Square Festive Tree in center
    const townTree = createTownSquareTree();
    townTree.position.set(0, 0, 0);
    this.scene.add(townTree);
    this.obstacles.push({ x: 0, z: 0, radius: 1.8, name: 'Town Tree' });

    // 3. Street Lamps along roads
    const lampPositions = [
      [-6, 12],
      [6, 12],
      [-6, -12],
      [6, -12],
      [-16, 0],
      [16, 0],
      [-6, 28],
      [6, 28],
      [-6, -28],
      [6, -28],
      [-22, 9],
      [22, 9],
      [-22, -12],
    ];

    lampPositions.forEach(([lx, lz]) => {
      const lamp = createStreetLamp();
      lamp.position.set(lx, 0, lz);
      this.scene.add(lamp);
      this.obstacles.push({ x: lx, z: lz, radius: 0.6, name: 'Street Lamp' });
    });

    // 4. Snowy Pine Trees around perimeter and lawns
    const treePositions = [
      // Perimeter barrier
      [-44, -40], [-42, -20], [-44, 0], [-43, 20], [-44, 40],
      [44, -40], [42, -20], [44, 0], [43, 20], [44, 40],
      [-20, -44], [0, -44], [20, -44],
      [-20, 44], [0, 44], [20, 44],
      // Village garden trees
      [-8, 6], [8, -6], [-20, 20], [20, 22],
      [-32, 2], [32, -2], [-14, -8], [14, 8],
    ];

    treePositions.forEach(([tx, tz]) => {
      const scale = 0.85 + Math.random() * 0.4;
      const tree = createSnowyPine(scale);
      tree.position.set(tx, 0, tz);
      this.scene.add(tree);
      this.obstacles.push({ x: tx, z: tz, radius: 1.1 * scale, name: 'Pine Tree' });
    });

    // 5. Interactive Snow Drifts & Buried Treasures
    this.spawnInteractiveDrifts();

    // 6. Dynamic Environmental Obstacles (Frozen Mailboxes, Traffic Cones, Black Ice Patches)
    this.spawnEnvironmentalObstacles();
  }

  /**
   * Spawn 3D snow mounds, buried snowmen, and vintage cars to discover
   */
  private spawnInteractiveDrifts() {
    const driftConfigs: Array<{
      x: number;
      z: number;
      type: 'drift' | 'snowman' | 'buried_car' | 'ice';
      health: number;
    }> = [
      // Buried Vintage Cars
      { x: -26, z: -2, type: 'buried_car', health: 4 },
      { x: 26, z: 32, type: 'buried_car', health: 4 },
      // Stranded Snowmen
      { x: 18, z: 18, type: 'snowman', health: 3 },
      { x: -22, z: 24, type: 'snowman', health: 3 },
      { x: 22, z: -20, type: 'snowman', health: 3 },
      { x: -18, z: -20, type: 'snowman', health: 3 },
      // Deep Powder Mounds on roads
      { x: 0, z: 18, type: 'drift', health: 2 },
      { x: 0, z: -16, type: 'drift', health: 2 },
      { x: 0, z: 34, type: 'drift', health: 2 },
      { x: 0, z: -34, type: 'drift', health: 2 },
      { x: 14, z: 0, type: 'drift', health: 2 },
      { x: -14, z: 0, type: 'drift', health: 2 },
      { x: 22, z: 16, type: 'drift', health: 2 },
      { x: -20, z: 22, type: 'drift', health: 2 },
      // Ice Patches
      { x: -8, z: -2, type: 'ice', health: 3 },
      { x: 8, z: 2, type: 'ice', health: 3 },
    ];

    const moundGeom = new THREE.SphereGeometry(1.4, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const iceMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.25, metalness: 0.3 });

    driftConfigs.forEach((cfg, idx) => {
      let mesh: THREE.Group | THREE.Mesh;

      if (cfg.type === 'buried_car') {
        mesh = createBuriedCar();
      } else if (cfg.type === 'snowman') {
        mesh = createSnowman();
      } else if (cfg.type === 'ice') {
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.12, 16), iceMat);
      } else {
        mesh = new THREE.Mesh(moundGeom, snowMat);
        mesh.scale.set(1.2, 0.7, 1.2);
      }

      mesh.position.set(cfg.x, 0, cfg.z);
      this.scene.add(mesh);

      const item: SnowDriftItem = {
        id: `drift_${idx}`,
        x: cfg.x,
        z: cfg.z,
        radius: cfg.type === 'buried_car' ? 1.8 : 1.3,
        type: cfg.type,
        health: cfg.health,
        maxHealth: cfg.health,
        mesh,
        cleared: false,
      };

      this.snowSim.drifts.push(item);
    });
  }

  /**
   * Spawn environmental obstacles:
   * - Curbside frozen mailboxes
   * - Knockable traffic cones in slalom layouts
   * - Slick black ice patches
   */
  public spawnEnvironmentalObstacles() {
    // Remove existing meshes from scene
    this.envObstacles.forEach((obs) => {
      this.scene.remove(obs.mesh);
    });
    this.envObstacles = [];

    const obstacleConfigs: Array<{
      type: ObstacleType;
      x: number;
      z: number;
      rotY?: number;
      radius: number;
    }> = [
      // 1. Frozen Mailboxes with rustic posts, snow caps and icicles
      { type: 'mailbox', x: -10.5, z: 20.5, rotY: 0, radius: 0.65 },
      { type: 'mailbox', x: 10.5, z: 20.5, rotY: 0, radius: 0.65 },
      { type: 'mailbox', x: -10.5, z: -20.5, rotY: Math.PI, radius: 0.65 },
      { type: 'mailbox', x: 10.5, z: -20.5, rotY: Math.PI, radius: 0.65 },
      { type: 'mailbox', x: -24.5, z: 8.5, rotY: Math.PI / 2, radius: 0.65 },
      { type: 'mailbox', x: 24.5, z: 8.5, rotY: -Math.PI / 2, radius: 0.65 },
      { type: 'mailbox', x: 24.5, z: -8.5, rotY: -Math.PI / 2, radius: 0.65 },
      { type: 'mailbox', x: -4.5, z: 32.5, rotY: 0, radius: 0.65 },
      { type: 'mailbox', x: 4.5, z: -32.5, rotY: Math.PI, radius: 0.65 },
      { type: 'mailbox', x: -18.5, z: -16.5, rotY: -0.3, radius: 0.65 },

      // 2. Winterized Traffic Cones (High-vis hazard slaloms)
      // Main Avenue North Slalom corridor
      { type: 'cone', x: -2.0, z: 12.0, radius: 0.48 },
      { type: 'cone', x: 2.2, z: 16.5, radius: 0.48 },
      { type: 'cone', x: -2.2, z: 21.0, radius: 0.48 },
      { type: 'cone', x: 2.0, z: 25.5, radius: 0.48 },
      // Main Avenue South Slalom corridor
      { type: 'cone', x: 2.2, z: -12.0, radius: 0.48 },
      { type: 'cone', x: -2.2, z: -16.5, radius: 0.48 },
      { type: 'cone', x: 2.2, z: -21.0, radius: 0.48 },
      { type: 'cone', x: -2.0, z: -25.5, radius: 0.48 },
      // Crossroads & lake approach cautions
      { type: 'cone', x: -14.0, z: 2.2, radius: 0.48 },
      { type: 'cone', x: -18.0, z: -2.2, radius: 0.48 },
      { type: 'cone', x: 14.0, z: -2.2, radius: 0.48 },
      { type: 'cone', x: 18.0, z: 2.2, radius: 0.48 },
      { type: 'cone', x: -16.5, z: 8.5, radius: 0.48 },
      { type: 'cone', x: -18.5, z: 5.5, radius: 0.48 },

      // 3. Slick Black Ice Patches
      { type: 'ice_patch', x: 0, z: 6.0, radius: 2.6 },
      { type: 'ice_patch', x: 0, z: -6.0, radius: 2.6 },
      { type: 'ice_patch', x: -8.0, z: 15.0, radius: 2.3 },
      { type: 'ice_patch', x: 8.0, z: -15.0, radius: 2.3 },
      { type: 'ice_patch', x: -18.0, z: -8.0, radius: 2.7 },
      { type: 'ice_patch', x: 16.0, z: 12.0, radius: 2.4 },
      { type: 'ice_patch', x: -26.0, z: 4.0, radius: 2.8 },
      { type: 'ice_patch', x: 8.0, z: 28.0, radius: 2.4 },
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

      const item: EnvironmentalObstacleItem = {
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
      };

      this.envObstacles.push(item);
    });
  }

  /**
   * Rebuild player snowplow model when upgrades or colors change
   */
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

  /**
   * Keyboard & Window event listeners
   */
  private bindEvents() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
      soundManager.ensureRunning();

      if (e.key === 'z' || e.key === 'Z') this.adventure?.attack();
      if (e.key === 'x' || e.key === 'X') this.adventure?.throwSnowball();
      if (e.key === 'b' || e.key === 'B') this.adventure?.special();
      if (e.key === 'v' || e.key === 'V') this.adventure?.rescueNearest();

      if (e.key === ' ' || e.code === 'Space') {
        // Prevent default browser scroll
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });

    window.addEventListener('blur', () => {
      // Clear held keys on blur
      this.keys = {};
      this.virtualInput = { forward: 0, steer: 0, boost: false };
    });

    window.addEventListener('resize', this.onWindowResize);
  }

  private onWindowResize = () => {
    if (!this.container || !this.renderer || !this.camera) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobileProfile.pixelRatioCap));
  };

  /**
   * Start / resume simulation loop
   */
  private startLoop() {
    const tick = () => {
      this.animFrameId = requestAnimationFrame(tick);
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05); // Clamp dt per guidelines

      this.update(dt);
      this.render();
    };
    this.animFrameId = requestAnimationFrame(tick);
  }

  /**
   * Main game physics, snow plowing, and combo update
   */
  private update(dt: number) {
    if (this.isPaused) return;

    // Simulation hitstop on heavy impact
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Camera shake decay
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 6.0);
    }

    if (this.isTitleScreen) {
      // Ambient camera pan over town for title screen
      const time = this.clock.getElapsedTime();
      this.camera.position.x = 22 * Math.cos(time * 0.15);
      this.camera.position.z = 22 * Math.sin(time * 0.15);
      this.camera.position.y = 18;
      this.camera.lookAt(0, 1.5, 0);

      this.particles.update(dt, 0, 0);
      return;
    }

    // 1. Process Input
    let forwardInput = 0;
    let steerInput = 0;

    if (this.keys['w'] || this.keys['arrowup']) forwardInput += 1;
    if (this.keys['s'] || this.keys['arrowdown']) forwardInput -= 0.65;
    if (this.keys['a'] || this.keys['arrowleft']) steerInput += 1;
    if (this.keys['d'] || this.keys['arrowright']) steerInput -= 1;

    // Merge virtual input
    if (this.virtualInput.forward !== 0) forwardInput = this.virtualInput.forward;
    if (this.virtualInput.steer !== 0) steerInput = this.virtualInput.steer;

    const wantBoost = this.keys[' '] || this.keys['shift'] || this.virtualInput.boost;
    if (wantBoost && this.boostGauge > 5 && forwardInput > 0) {
      this.isBoosting = true;
      this.boostGauge = Math.max(0, this.boostGauge - dt * 32);
      this.particles.emitBoostTrail(
        this.playerX,
        0.4,
        this.playerZ,
        Math.sin(this.playerAngle),
        Math.cos(this.playerAngle)
      );
      // Track boost time for daily challenge and career achievements
      CareerManager.addStat('totalBoostSeconds', dt);
      const { justCompleted } = updateChallengeProgress('boost_time', dt, true);
      if (justCompleted) this.onChallengeCompleted(justCompleted);
    } else {
      this.isBoosting = false;
      const rechargeRate = 12 + this.upgrades.turboTank * 8;
      this.boostGauge = Math.min(100, this.boostGauge + dt * rechargeRate);
    }

    // Weather cycle & Snow Accumulation
    this.missionElapsedSeconds += dt;
    this.weatherState.durationLeft -= dt;

    // Advance alert 14s before blizzard hits
    if (
      this.weatherState.nextWeather === 'blizzard' &&
      this.weatherState.durationLeft <= 14 &&
      !this.hasWarnedUpcomingBlizzard
    ) {
      this.hasWarnedUpcomingBlizzard = true;
      soundManager.playWeatherWarning();
      haptics.blizzardAlert();
      this.triggerFloatingText('⚠️ BLIZZARD ALERT: Whiteout in 14s!', '#f87171', 1.4);
    }

    if (this.weatherState.durationLeft <= 0) {
      this.cycleWeather();
    }

    // Accumulate snow dynamically back onto cleared roads
    const gritFactor = 1.0 + (this.upgrades.gritSpreader || 0) * 2.2;
    this.snowSim.accumulateSnow(dt, this.weatherState.intensity, gritFactor);

    // 2. Kinematics calculation with Ice Traction & Black Ice Physics
    const distToLake = Math.hypot(this.playerX - (-22), this.playerZ - (-2));
    const isOnLakeIce = distToLake < 9.5;

    // Check Black Ice Patches
    let isOnBlackIce = false;
    for (const obs of this.envObstacles) {
      if (obs.type === 'ice_patch' && !obs.isMelted) {
        const dSq = (this.playerX - obs.x) ** 2 + (this.playerZ - obs.z) ** 2;
        if (dSq < obs.radius * obs.radius) {
          // If player has heated blade or grit spreader, melt / salt the ice!
          if (this.upgrades.heatedBlade > 0 || this.upgrades.gritSpreader > 0) {
            obs.isMelted = true;
            obs.mesh.visible = false;
            this.particles.emitSnowSpray(obs.x, 0.35, obs.z, 0, 1, 2.5, 14, true);
            soundManager.playIceMeltSteam();
            haptics.unbury();
            const reward = this.upgrades.heatedBlade > 0 ? 50 : 35;
            this.coins += reward;
            this.triggerFloatingText(
              this.upgrades.heatedBlade > 0 ? '♨️ Black Ice Vaporized! +50 🪙' : '🧂 Road Salt De-Iced! +35 🪙',
              '#38bdf8',
              1.2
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
    const iceGrip = this.upgrades.tireTraction >= 3 ? 1.0 : this.upgrades.tireTraction === 2 ? 0.72 : 0.22;
    const gripFactor = isOnIce ? iceGrip : 1.0;

    // Trigger skid sound & haptics when sliding fast on black ice
    if (isOnBlackIce && Math.abs(this.playerSpeed) > 2.2 && performance.now() - this.lastSkidAudioTime > 900) {
      this.lastSkidAudioTime = performance.now();
      soundManager.playIceSkid();
      haptics.skid();
      this.triggerFloatingText('❄️ Black Ice Slip! Steer Carefully!', '#67e8f9', 1.05);
    }

    // Update dynamic knocked cones (sliding & spinning across snow)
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

    const maxSpeed = (8 + this.upgrades.enginePower * 2.8) * (this.isBoosting ? 1.55 : 1.0);
    const accel = (12 + this.upgrades.enginePower * 3.5) * (this.isBoosting ? 1.4 : 1.0) * gripFactor;
    const turnRate = 2.4 * (isOnIce ? 0.42 + gripFactor * 0.58 : 1.0);

    if (forwardInput !== 0) {
      this.playerSpeed += forwardInput * accel * dt;
      this.playerSpeed = THREE.MathUtils.clamp(this.playerSpeed, -maxSpeed * 0.5, maxSpeed);
    } else {
      // Natural friction/drag (less friction on ice for sliding feel)
      const friction = isOnIce ? 1.0 + gripFactor * 3.0 : 4.5;
      this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, 0, friction, dt);
    }

    // Steering proportional to speed
    if (Math.abs(this.playerSpeed) > 0.1) {
      const dirSign = this.playerSpeed >= 0 ? 1 : -1;
      this.playerAngle += steerInput * turnRate * dt * dirSign;
    }

    // Update position
    const forwardX = Math.sin(this.playerAngle);
    const forwardZ = Math.cos(this.playerAngle);

    let nextX = this.playerX + forwardX * this.playerSpeed * dt;
    let nextZ = this.playerZ + forwardZ * this.playerSpeed * dt;

    // Boundary constraints (-46 to +46)
    const bound = 45;
    if (Math.abs(nextX) > bound || Math.abs(nextZ) > bound) {
      nextX = THREE.MathUtils.clamp(nextX, -bound, bound);
      nextZ = THREE.MathUtils.clamp(nextZ, -bound, bound);
      this.playerSpeed *= -0.2;
      this.onVehicleCollide('Boundary Snowbank');
    }

    // Static Obstacle collisions
    for (const obs of this.obstacles) {
      const distSq = (nextX - obs.x) ** 2 + (nextZ - obs.z) ** 2;
      const minRadius = obs.radius + 1.1; // plow radius
      if (distSq < minRadius * minRadius) {
        // Push away
        const dist = Math.sqrt(distSq) || 0.001;
        const pushX = (nextX - obs.x) / dist;
        const pushZ = (nextZ - obs.z) / dist;
        nextX = obs.x + pushX * minRadius;
        nextZ = obs.z + pushZ * minRadius;
        this.playerSpeed *= -0.3;
        this.onVehicleCollide(obs.name);
        break;
      }
    }

    // Dynamic Environmental Obstacle Collisions & Precision Slaloms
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
          // Direct collision with frozen mailbox
          const dist = Math.sqrt(distSq) || 0.001;
          const pushX = (nextX - obs.x) / dist;
          const pushZ = (nextZ - obs.z) / dist;
          nextX = obs.x + pushX * hitRadius;
          nextZ = obs.z + pushZ * hitRadius;
          this.playerSpeed *= -0.28;
          this.cameraShake = 0.65;
          this.hitstopTimer = 0.08;
          soundManager.playMailboxClang();
          haptics.obstacleStreakBreak();
          this.triggerFloatingText('📬 Frozen Mailbox Hit! Streak Broken!', '#f87171', 1.25);
          this.comboStreak = 0;
          this.maxCombo = 1;
        } else if (!obs.nearMissAwarded && Math.abs(this.playerSpeed) > 2.8) {
          // Precision near miss check
          const dist = Math.sqrt(distSq);
          if (dist > hitRadius && dist < hitRadius + 1.5) {
            obs.nearMissAwarded = true;
            this.coins += 25;
            soundManager.playNearMissChime();
            this.comboTimer = Math.min(4.5, this.comboTimer + 1.2);
            this.triggerFloatingText('🎯 Mailbox Slalom! +25 🪙', '#34d399', 1.15);
            CareerManager.addStat('totalSnowCleared', 10);
          }
        }
      } else if (obs.type === 'cone' && !obs.knocked) {
        const distBodySq = (nextX - obs.x) ** 2 + (nextZ - obs.z) ** 2;
        const distBladeSq = (bladeX - obs.x) ** 2 + (bladeZ - obs.z) ** 2;
        const hitDist = obs.radius + plowWidth * 0.46;

        if (distBladeSq < hitDist * hitDist || distBodySq < (obs.radius + 1.0) ** 2) {
          // Struck traffic cone! Knock it aside and break combo streak
          obs.knocked = true;
          obs.vx = forwardX * (Math.abs(this.playerSpeed) + 3.8) * 0.85 + (Math.random() - 0.5) * 2;
          obs.vz = forwardZ * (Math.abs(this.playerSpeed) + 3.8) * 0.85 + (Math.random() - 0.5) * 2;
          obs.rotVel = (Math.random() - 0.5) * 12;
          this.playerSpeed *= 0.68;
          this.cameraShake = 0.35;
          soundManager.playConeThud();
          haptics.obstacleStreakBreak();
          this.triggerFloatingText('⚠️ Traffic Cone Struck! Streak Broken!', '#fb923c', 1.25);
          this.comboStreak = 0;
          this.maxCombo = 1;
        } else if (!obs.nearMissAwarded && Math.abs(this.playerSpeed) > 2.8) {
          const dist = Math.sqrt(distBladeSq);
          if (dist > hitDist && dist < hitDist + 1.3) {
            obs.nearMissAwarded = true;
            this.coins += 15;
            soundManager.playNearMissChime();
            this.comboTimer = Math.min(4.5, this.comboTimer + 0.9);
            this.triggerFloatingText('⛷️ Clean Slalom! +15 🪙', '#38bdf8', 1.1);
          }
        }
      }
    }

    this.playerX = nextX;
    this.playerZ = nextZ;

    // 3. Update Plow 3D mesh
    if (this.plowMesh) {
      this.plowMesh.position.set(this.playerX, 0, this.playerZ);
      this.plowMesh.rotation.y = this.playerAngle;

      // Animate wheels
      const wheels = (this.plowMesh as unknown as { wheels?: THREE.Group[] }).wheels;
      if (wheels) {
        const wheelRoll = (this.playerSpeed * dt) / 0.42;
        wheels.forEach((w) => {
          w.children[0].rotation.x += wheelRoll;
          w.children[1].rotation.x += wheelRoll;
        });
      }

      // Rotate roof beacon
      const beacon = (this.plowMesh as unknown as { beacon?: THREE.Mesh }).beacon;
      if (beacon) {
        beacon.rotation.y += dt * 10;
      }
    }

    // 4. Snow Plowing & Drift Collision
    const plowBladeX = this.playerX + forwardX * bladeOffset;
    const plowBladeZ = this.playerZ + forwardZ * bladeOffset;

    const isMovingForward = this.playerSpeed > 0.5;
    let clearedThisFrame = 0;

    if (isMovingForward) {
      clearedThisFrame = this.snowSim.plowSnow(
        plowBladeX,
        plowBladeZ,
        this.playerAngle,
        plowWidth,
        0.9,
        this.upgrades.heatedBlade > 0
      );

      // Emit snow particles
      this.particles.emitSnowSpray(
        plowBladeX,
        0.2,
        plowBladeZ,
        forwardX,
        forwardZ,
        plowWidth,
        this.isBoosting ? 6 : 3,
        this.upgrades.heatedBlade > 0
      );

      // Emit exhaust
      if (Math.random() < 0.4) {
        this.particles.emitExhaust(this.playerX + 0.68, 2.1, this.playerZ - 0.8, 1);
      }
    }

    // 5. Interactive Snow Drifts clearing check
    this.snowSim.drifts.forEach((drift) => {
      if (drift.cleared) return;

      const dSq = (plowBladeX - drift.x) ** 2 + (plowBladeZ - drift.z) ** 2;
      const hitDist = drift.radius + plowWidth * 0.45;

      if (dSq < hitDist * hitDist && isMovingForward) {
        // Damage drift
        const hitDamage = this.upgrades.heatedBlade > 0 ? 2 : 1;
        drift.health -= hitDamage;

        // Visual squash and particles
        if (drift.mesh) {
          const ratio = Math.max(0.2, drift.health / drift.maxHealth);
          drift.mesh.scale.set(ratio, ratio, ratio);
        }

        this.particles.emitSnowSpray(drift.x, 0.4, drift.z, forwardX, forwardZ, 2.0, 8);

        if (drift.health <= 0) {
          drift.cleared = true;
          if (drift.mesh) drift.mesh.visible = false;
          this.onDriftCleared(drift);
        }
      }
    });

    // 6. Combo & Scoring
    if (clearedThisFrame > 0) {
      this.comboTimer = 2.4; // 2.4s grace window
      this.comboStreak++;

      // Award coins
      const multiplier = Math.min(5, Math.floor(this.comboStreak / 15) + 1);
      if (multiplier > this.maxCombo) {
        this.maxCombo = multiplier;
        soundManager.playComboChime(multiplier);
        haptics.combo(multiplier); // Tactile haptic pulse on combo progression
        this.triggerFloatingText(`COMBO x${multiplier}!`, '#38bdf8', 1.3);

        const { justCompleted } = updateChallengeProgress('combo', multiplier, false);
        if (justCompleted) this.onChallengeCompleted(justCompleted);
      }

      const coinGain = Math.max(1, Math.floor(clearedThisFrame * 0.12 * multiplier));
      this.coins += coinGain;

      // Track Career Achievements
      CareerManager.addStat('totalSnowCleared', Math.max(1, Math.round(clearedThisFrame * 0.3)));
      CareerManager.addStat('highestComboStreak', this.comboStreak);

      // Track blizzard / heavy snowfall plowing objective
      if (this.weatherState.current === 'blizzard' || this.weatherState.current === 'steady') {
        const movedMeters = Math.abs(this.playerSpeed) * dt * 1.5;
        CareerManager.addStat('totalBlizzardDistance', Math.round(movedMeters));
        const { justCompleted } = updateChallengeProgress('blizzard_plow', movedMeters, true);
        if (justCompleted) this.onChallengeCompleted(justCompleted);
      }

      // Track village road clearance objective
      const clearance = this.snowSim.getClearPercentage();
      CareerManager.addStat('highestClearancePct', Math.round(clearance));
      const { justCompleted: clearCompleted } = updateChallengeProgress('clearance', Math.round(clearance), false);
      if (clearCompleted) this.onChallengeCompleted(clearCompleted);
    } else {
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          // Combo dropped
          this.comboStreak = 0;
          this.maxCombo = 1;
        }
      }
    }

    // 7. Audio modulation
    const normSpeed = Math.abs(this.playerSpeed) / maxSpeed;
    soundManager.updateVehicleAudio(normSpeed, clearedThisFrame > 0, this.isBoosting);

    // 8. Particle update & weather audio
    this.particles.update(dt, this.playerX, this.playerZ, this.weatherState.intensity);
    soundManager.updateWeatherAudio(this.weatherState.intensity);

    // 9. Camera Follow (Smooth Exponential Damping)
    this.updateCamera(dt);

    // 10. The new open-world adventure owns campaign progression.
    if (!this.adventure) this.checkMissions();

    // 11. Open-world adventure layer: enemies, rescues, story missions, Frost King
    if (this.adventure) {
      this.adventure.update(dt);
    }

    // 12. Notify UI callbacks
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
      this.triggerFloatingText('🌨️ Heavy Snow Warning!', '#93c5fd', 1.2);
    } else if (nextType === 'blizzard') {
      intensity = 1.0;
      name = 'Blizzard Whiteout!';
      duration = 32;
      this.triggerFloatingText('⚠️ BLIZZARD INCOMING! Roads accumulating fast!', '#f87171', 1.4);
    } else if (nextType === 'clear') {
      intensity = 0.05;
      name = 'Crisp Sun Break';
      duration = 30;
      this.triggerFloatingText('☀️ Calm Skies', '#fbbf24', 1.1);
    } else {
      intensity = 0.35;
      name = 'Gentle Flurries';
      duration = 45;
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
      let impactDescription = 'Light snow accumulation. Roads remain largely manageable.';

      if (type === 'steady') {
        name = 'Steady Snowfall';
        icon = '🌨️';
        intensity = 0.6;
        duration = 45;
        alertLevel = 'advisory';
        impactDescription = 'Moderate snow build-up. Re-accumulates 2x faster on open roads.';
      } else if (type === 'blizzard') {
        name = 'Blizzard Whiteout';
        icon = '🌪️';
        intensity = 1.0;
        duration = 32;
        alertLevel = 'severe';
        impactDescription = 'Severe snowstorm! Rapid whiteout accumulation. Prioritize main routes!';
      } else if (type === 'clear') {
        name = 'Crisp Sun Break';
        icon = '☀️';
        intensity = 0.05;
        duration = 30;
        alertLevel = 'normal';
        impactDescription = 'Zero snow accumulation. Ideal window for 100% road sweep!';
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
    const clearance = this.snowSim.getClearPercentage();
    const comboBonus = this.maxCombo * 350;
    const unburiedBonus = this.unburiedItemsCount * 300;
    const timeBonus = Math.max(0, 3000 - Math.floor(this.missionElapsedSeconds * 12));
    return Math.round(clearance * 75 + comboBonus + unburiedBonus + timeBonus);
  }

  private onVehicleCollide(obstacleName: string) {
    this.cameraShake = 0.55;
    this.hitstopTimer = 0.06; // 60ms hitstop feel
    soundManager.playBumpSound();
    haptics.impact(); // Mobile vibration feedback on obstacle impact

    if (this.comboStreak > 10) {
      this.triggerFloatingText('Streak Broken!', '#f87171', 1.0);
    }
    this.comboStreak = 0;
    this.maxCombo = 1;
  }

  private onDriftCleared(drift: SnowDriftItem) {
    this.particles.emitSparkles(drift.x, 0.8, drift.z, 20);
    soundManager.playCoinSparkle();

    if (drift.type === 'buried_car') {
      this.coins += 250;
      this.unburiedItemsCount++;
      CareerManager.addStat('totalRescues', 1);
      this.triggerFloatingText('Rescued Classic Car! +250 🪙', '#34d399', 1.4);
      haptics.unbury();
      const { justCompleted } = updateChallengeProgress('unbury', 1, true);
      if (justCompleted) this.onChallengeCompleted(justCompleted);
    } else if (drift.type === 'snowman') {
      this.coins += 150;
      this.unburiedItemsCount++;
      CareerManager.addStat('totalRescues', 1);
      this.triggerFloatingText('Snowman Saved! +150 🪙', '#60a5fa', 1.3);
      haptics.unbury();
      const { justCompleted } = updateChallengeProgress('unbury', 1, true);
      if (justCompleted) this.onChallengeCompleted(justCompleted);
    } else if (drift.type === 'ice') {
      this.coins += 100;
      this.triggerFloatingText('Ice Cracked! +100 🪙', '#a78bfa', 1.2);
      haptics.impact();
    } else {
      this.coins += 50;
      this.triggerFloatingText('Drift Cleared! +50 🪙', '#fbbf24', 1.1);
      const { justCompleted } = updateChallengeProgress('drifts', 1, true);
      if (justCompleted) this.onChallengeCompleted(justCompleted);
    }
  }

  public onChallengeCompleted(challenge: { title: string; rewardCoins: number }) {
    this.coins += challenge.rewardCoins;
    soundManager.playVictoryFanfare();
    haptics.challengeComplete();
    this.triggerFloatingText(`🎯 Challenge Done: ${challenge.title}! +${challenge.rewardCoins} 🪙`, '#fbbf24', 1.4);
  }

  private triggerFloatingText(text: string, color: string, scale: number = 1.0) {
    this.callbacks.onFloatingText({
      id: Math.random().toString(),
      text,
      x: window.innerWidth / 2 + (Math.random() - 0.5) * 80,
      y: window.innerHeight * 0.35 + (Math.random() - 0.5) * 40,
      color,
      scale,
      createdAt: Date.now(),
    });
  }

  private checkMissions() {
    if (this.gameMode === 'zen') return;
    const mission = this.missions[this.currentMissionIndex];
    if (!mission) return;

    const clearance = this.snowSim.getClearPercentage();
    let complete = clearance >= mission.targetClearPercentage;

    if (mission.targetBuryPoints && this.unburiedItemsCount < mission.targetBuryPoints) {
      complete = false;
    }

    if (complete) {
      CareerManager.addStat('missionsCompleted', 1);
      this.callbacks.onMissionProgress(mission, true);
    }
  }

  /**
   * Smooth Camera Follow with Camera Mode presets
   */
  private updateCamera(dt: number) {
    let targetX = this.playerX;
    let targetY = 1.2;
    let targetZ = this.playerZ;

    const isMobile = window.innerWidth < 640 || (this.camera.aspect < 1.0);
    let camOffsetX = isMobile ? 22 : 18;
    let camOffsetY = isMobile ? 23 : 19;
    let camOffsetZ = isMobile ? 22 : 18;

    if (this.cameraViewMode === 'chase') {
      const backAngle = this.playerAngle + Math.PI;
      camOffsetX = Math.sin(backAngle) * (isMobile ? 11 : 9);
      camOffsetY = isMobile ? 6.5 : 5.5;
      camOffsetZ = Math.cos(backAngle) * (isMobile ? 11 : 9);
    } else if (this.cameraViewMode === 'top') {
      camOffsetX = 0.1;
      camOffsetY = isMobile ? 38 : 32;
      camOffsetZ = 0.1;
    }

    // Exponential damping
    const desiredCamX = targetX + camOffsetX;
    const desiredCamY = camOffsetY;
    const desiredCamZ = targetZ + camOffsetZ;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredCamX, 4.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredCamY, 4.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredCamZ, 4.5, dt);

    // Apply camera shake if active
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

  public startGame(mode: GameMode = 'campaign') {
    this.gameMode = mode;
    this.isTitleScreen = false;
    this.isPaused = false;
    soundManager.ensureRunning();
    soundManager.playVictoryFanfare();

    if (!this.adventure) {
      this.adventure = new AdventureSystem(
        this.scene,
        () => ({ x: this.playerX, z: this.playerZ, angle: this.playerAngle }),
        (text, color = '#f8fafc', scale = 1) => this.triggerFloatingText(text, color, scale),
        (reward) => {
          this.coins = Math.max(0, this.coins + reward);
        },
        (index) => {
          if (index === 3) {
            this.triggerFloatingText('🌤️ Frostpine can breathe again!', '#4ade80', 1.5);
          }
        },
        () => {
          this.isPaused = true;
          this.callbacks.onAdventureDefeat?.();
        }
      );
    }
  }

  public resetLevel() {
    this.snowSim.resetSnow();
    this.spawnEnvironmentalObstacles();
    this.playerX = 0;
    this.playerZ = 12;
    this.playerAngle = 0;
    this.playerSpeed = 0;
    this.comboStreak = 0;
    this.maxCombo = 1;
    this.unburiedItemsCount = 0;
    this.missionElapsedSeconds = 0;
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
    if (this.adventure) this.adventure.reset();
  }

  public nextMission() {
    this.currentMissionIndex = (this.currentMissionIndex + 1) % this.missions.length;
    this.resetLevel();
  }

  public respawnAtVillage() {
    this.playerX = 0;
    this.playerZ = 12;
    this.playerAngle = 0;
    this.playerSpeed = 0;
    this.boostGauge = 100;
    this.isPaused = false;
    this.isTitleScreen = false;
    this.adventure?.reset();
  }

  public dispose() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
    }
    window.removeEventListener('resize', this.onWindowResize);
    this.particles.dispose();
    this.adventure?.dispose();
    this.renderer.dispose();
    soundManager.destroy();
  }
}
