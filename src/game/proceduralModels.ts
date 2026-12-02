import * as THREE from 'three';

// Reusable shared materials to minimize WebGL state switching and memory
const Materials = {
  truckOrange: new THREE.MeshStandardMaterial({
    color: 0xff7b00,
    roughness: 0.28,
    metalness: 0.15,
  }),
  truckTeal: new THREE.MeshStandardMaterial({
    color: 0x009688,
    roughness: 0.28,
    metalness: 0.15,
  }),
  truckCranberry: new THREE.MeshStandardMaterial({
    color: 0xbe123c,
    roughness: 0.28,
    metalness: 0.15,
  }),
  truckGold: new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.28,
    metalness: 0.15,
  }),
  truckNavy: new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.28,
    metalness: 0.15,
  }),
  truckWhite: new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.25,
    metalness: 0.2,
  }),
  beaconBlue: new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 2.8,
    roughness: 0.1,
  }),
  spreaderYellow: new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.5,
    metalness: 0.3,
  }),
  chainMetal: new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.9,
  }),
  darkChassis: new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
    metalness: 0.4,
  }),
  rubberTire: new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.95,
    metalness: 0.05,
  }),
  chromeSteel: new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.85,
  }),
  goldSteel: new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.8,
  }),
  heatedSteel: new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.35,
    metalness: 0.6,
    emissive: 0x991b1b,
    emissiveIntensity: 0.35,
  }),
  glassTinted: new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.12,
    metalness: 0.45,
    transparent: true,
    opacity: 0.78,
  }),
  headlightGlow: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfffaed,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  }),
  taillightGlow: new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff0000,
    emissiveIntensity: 1.8,
    roughness: 0.1,
  }),
  beaconAmber: new THREE.MeshStandardMaterial({
    color: 0xff9900,
    emissive: 0xff8800,
    emissiveIntensity: 2.5,
    roughness: 0.1,
  }),
  snowPure: new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.9,
    metalness: 0.02,
  }),
  snowIce: new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.25,
    metalness: 0.2,
    transparent: true,
    opacity: 0.88,
  }),
  warmWood: new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.8,
    metalness: 0.05,
  }),
  pineNeedles: new THREE.MeshStandardMaterial({
    color: 0x14532d,
    roughness: 0.75,
    metalness: 0.05,
  }),
  windowGlow: new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.8,
    roughness: 0.3,
  }),
  lampIron: new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.7,
    metalness: 0.7,
  }),
  stoneWall: new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.9,
    metalness: 0.05,
  }),
  redCottage: new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.7,
    metalness: 0.05,
  }),
  blueCottage: new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.7,
    metalness: 0.05,
  }),
  amberCottage: new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.7,
    metalness: 0.05,
  }),
  coneOrange: new THREE.MeshStandardMaterial({
    color: 0xff5500,
    roughness: 0.35,
    metalness: 0.08,
  }),
  coneReflective: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.85,
    emissive: 0xcccccc,
    emissiveIntensity: 0.25,
  }),
  mailboxBlue: new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.45,
    metalness: 0.55,
  }),
  mailboxFlag: new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.3,
    metalness: 0.1,
  }),
  icicleIce: new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88,
  }),
  slickIceSheet: new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.08,
    metalness: 0.42,
    transparent: true,
    opacity: 0.82,
  }),
  graniteRock: new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.92,
    metalness: 0.06,
  }),
  crateWood: new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.78,
    metalness: 0.08,
  }),
  crystalGlow: new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.75,
    roughness: 0.18,
    metalness: 0.3,
    transparent: true,
    opacity: 0.86,
  }),
};

/**
 * Creates a cozy 3D procedural snowplow with modular attachments
 */
export function createSnowplow(options: {
  plowWidthLevel: number;
  heatedBlade: boolean;
  colorTheme?: number;
  tireTraction?: number;
  gritSpreader?: number;
  beaconStyle?: string;
  bladeDecal?: string;
  licensePlate?: string;
}) {
  const group = new THREE.Group();
  group.name = 'Snowplow';

  const bodyMat =
    options.colorTheme === 1
      ? Materials.truckTeal
      : options.colorTheme === 2
      ? Materials.truckCranberry
      : options.colorTheme === 3
      ? Materials.truckGold
      : options.colorTheme === 4
      ? Materials.truckNavy
      : options.colorTheme === 5
      ? Materials.truckWhite
      : Materials.truckOrange;

  // 1. Chassis Frame
  const chassisGeom = new THREE.BoxGeometry(1.5, 0.45, 2.8);
  const chassis = new THREE.Mesh(chassisGeom, Materials.darkChassis);
  chassis.position.set(0, 0.5, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // 2. Main Cabin
  const cabGeom = new THREE.BoxGeometry(1.4, 0.95, 1.4);
  const cab = new THREE.Mesh(cabGeom, bodyMat);
  cab.position.set(0, 1.15, -0.2);
  cab.castShadow = true;
  cab.receiveShadow = true;
  group.add(cab);

  // 3. Front Engine Hood
  const hoodGeom = new THREE.BoxGeometry(1.36, 0.65, 0.95);
  const hood = new THREE.Mesh(hoodGeom, bodyMat);
  hood.position.set(0, 0.95, 0.95);
  hood.castShadow = true;
  hood.receiveShadow = true;
  group.add(hood);

  // Front Grille
  const grilleGeom = new THREE.BoxGeometry(1.0, 0.45, 0.08);
  const grille = new THREE.Mesh(grilleGeom, Materials.darkChassis);
  grille.position.set(0, 0.9, 1.45);
  group.add(grille);

  // License plate front
  const plateGeom = new THREE.BoxGeometry(0.55, 0.18, 0.04);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const frontPlate = new THREE.Mesh(plateGeom, plateMat);
  frontPlate.position.set(0, 0.55, 1.44);
  group.add(frontPlate);

  // 4. Cabin Windshield and Windows
  const windGeom = new THREE.BoxGeometry(1.3, 0.45, 0.05);
  const windshield = new THREE.Mesh(windGeom, Materials.glassTinted);
  windshield.position.set(0, 1.3, 0.51);
  group.add(windshield);

  // Side Windows
  const sideW1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.75), Materials.glassTinted);
  sideW1.position.set(0.71, 1.3, -0.15);
  const sideW2 = sideW1.clone();
  sideW2.position.set(-0.71, 1.3, -0.15);
  group.add(sideW1, sideW2);

  // 5. Flashing Beacon on Roof
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 12), Materials.darkChassis);
  beaconBase.position.set(0, 1.68, -0.2);
  const beaconMat =
    options.beaconStyle === 'blue_strobe'
      ? Materials.beaconBlue
      : options.beaconStyle === 'gold_pulse'
      ? Materials.goldSteel
      : Materials.beaconAmber;
  const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12), beaconMat);
  beaconDome.position.set(0, 1.8, -0.2);
  group.add(beaconBase, beaconDome);

  // 6. Headlights (Bright forward spotlights)
  const hlL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12), Materials.headlightGlow);
  hlL.rotation.x = Math.PI / 2;
  hlL.position.set(0.48, 0.9, 1.44);
  const hlR = hlL.clone();
  hlR.position.set(-0.48, 0.9, 1.44);
  group.add(hlL, hlR);

  // Real Spotlight pointing ahead
  const spotLight = new THREE.SpotLight(0xfffaed, 3.5, 26, Math.PI / 5, 0.4, 1.2);
  spotLight.position.set(0, 1.1, 1.4);
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, 0.2, 10);
  group.add(spotLight, spotTarget);
  spotLight.target = spotTarget;

  // Taillights
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.05), Materials.taillightGlow);
  tlL.position.set(0.55, 0.7, -1.41);
  const tlR = tlL.clone();
  tlR.position.set(-0.55, 0.7, -1.41);
  group.add(tlL, tlR);

  // 7. Exhaust Stack with rain cap
  const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8), Materials.darkChassis);
  exhaustPipe.position.set(0.68, 1.5, -0.8);
  const exhaustCap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.14), Materials.chromeSteel);
  exhaustCap.position.set(0.68, 2.06, -0.8);
  exhaustCap.rotation.z = 0.3;
  group.add(exhaustPipe, exhaustCap);

  // Optional Salt/Grit Spreader on rear bed
  if (options.gritSpreader && options.gritSpreader > 0) {
    const hopper = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 0.65, 4),
      Materials.spreaderYellow
    );
    hopper.rotation.y = Math.PI / 4;
    hopper.position.set(0, 1.05, -1.1);
    const spinner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.06, 8),
      Materials.darkChassis
    );
    spinner.position.set(0, 0.65, -1.1);
    group.add(hopper, spinner);
  }

  // 8. Modular Plow Blade Setup
  const plowGroup = new THREE.Group();
  plowGroup.name = 'PlowAssembly';

  // Hydraulic arms
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8), Materials.darkChassis);
  armL.rotation.x = Math.PI / 3;
  armL.position.set(0.45, 0.5, 1.6);
  const armR = armL.clone();
  armR.position.set(-0.45, 0.5, 1.6);
  plowGroup.add(armL, armR);

  // Width scales with upgrade level: 1.8m, 2.4m, 3.0m, 3.8m
  const bladeWidths = [1.8, 2.4, 3.0, 3.8];
  const currentBladeWidth = bladeWidths[Math.min(options.plowWidthLevel - 1, 3)];

  let bladeMat = Materials.chromeSteel;
  if (options.heatedBlade) {
    bladeMat = Materials.heatedSteel;
  } else if (options.bladeDecal === 'hazard') {
    bladeMat = Materials.truckOrange;
  } else if (options.bladeDecal === 'chrome') {
    bladeMat = Materials.chromeSteel;
  } else if (options.bladeDecal === 'festive') {
    bladeMat = Materials.truckCranberry;
  } else if (options.plowWidthLevel >= 3) {
    bladeMat = Materials.goldSteel;
  }

  // Curved Plow Blade
  const bladeCurveGeom = new THREE.CylinderGeometry(
    currentBladeWidth * 0.5,
    currentBladeWidth * 0.5,
    0.65,
    16,
    1,
    true,
    0,
    Math.PI * 0.45
  );
  const blade = new THREE.Mesh(bladeCurveGeom, bladeMat);
  blade.rotation.z = Math.PI / 2;
  blade.rotation.x = -Math.PI / 2 + 0.35;
  blade.position.set(0, 0.4, 2.15);
  blade.castShadow = true;
  plowGroup.add(blade);

  // Blade edge rubber scraper at the bottom
  const scraper = new THREE.Mesh(
    new THREE.BoxGeometry(currentBladeWidth, 0.08, 0.08),
    Materials.darkChassis
  );
  scraper.position.set(0, 0.08, 2.18);
  plowGroup.add(scraper);

  // Guide warning flags / orange markers on blade tips
  const flagL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), Materials.darkChassis);
  flagL.position.set(currentBladeWidth * 0.48, 0.65, 2.12);
  const tipL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), Materials.truckOrange);
  tipL.position.set(currentBladeWidth * 0.48, 0.95, 2.12);

  const flagR = flagL.clone();
  flagR.position.set(-currentBladeWidth * 0.48, 0.65, 2.12);
  const tipR = tipL.clone();
  tipR.position.set(-currentBladeWidth * 0.48, 0.95, 2.12);
  plowGroup.add(flagL, tipL, flagR, tipR);

  group.add(plowGroup);

  // 9. Rugged Wheels (4 chunky snow tires with optional tire traction chains)
  const tireGeom = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 16);
  tireGeom.rotateZ(Math.PI / 2);
  const rimGeom = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12);
  rimGeom.rotateZ(Math.PI / 2);

  const wheelPositions = [
    [0.85, 0.42, 0.9],
    [-0.85, 0.42, 0.9],
    [0.85, 0.42, -0.9],
    [-0.85, 0.42, -0.9],
  ];

  const wheels: THREE.Group[] = [];
  wheelPositions.forEach(([x, y, z]) => {
    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeom, Materials.rubberTire);
    const rim = new THREE.Mesh(rimGeom, Materials.chromeSteel);
    tire.castShadow = true;
    wheelGroup.add(tire, rim);

    // If enhanced tire traction unlocked (level >= 2), add steel tire chains
    if (options.tireTraction && options.tireTraction >= 2) {
      const chainRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.035, 6, 16),
        Materials.chainMetal
      );
      chainRing.rotation.y = Math.PI / 2;
      wheelGroup.add(chainRing);
    }

    wheelGroup.position.set(x, y, z);
    group.add(wheelGroup);
    wheels.push(wheelGroup);
  });

  // Store metadata on group for animation loop
  (group as unknown as { wheels: THREE.Group[]; beacon: THREE.Mesh; spotLight: THREE.SpotLight }).wheels = wheels;
  (group as unknown as { beacon: THREE.Mesh }).beacon = beaconDome;
  (group as unknown as { spotLight: THREE.SpotLight }).spotLight = spotLight;

  return group;
}

/**
 * Creates a cozy alpine cottage with warm glowing windows and snowy roof
 */
export function createCozyCottage(variant: number = 0): THREE.Group {
  const group = new THREE.Group();

  const wallMat =
    variant % 3 === 0
      ? Materials.redCottage
      : variant % 3 === 1
      ? Materials.amberCottage
      : Materials.blueCottage;

  const width = 4.8;
  const depth = 4.2;
  const height = 2.8;

  // Stone Foundation
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.3, 0.4, depth + 0.3),
    Materials.stoneWall
  );
  foundation.position.set(0, 0.2, 0);
  foundation.receiveShadow = true;
  group.add(foundation);

  // Main Wooden Cabin
  const walls = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  walls.position.set(0, height / 2 + 0.4, 0);
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Slanted Roof (Timber base)
  const roofHeight = 1.8;
  const roofGeom = new THREE.ConeGeometry(3.8, roofHeight, 4);
  roofGeom.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeom, Materials.warmWood);
  roof.position.set(0, height + 0.4 + roofHeight / 2, 0);
  roof.castShadow = true;
  group.add(roof);

  // Puffy Thick Snow on Roof
  const snowRoofGeom = new THREE.ConeGeometry(3.9, roofHeight * 0.95, 4);
  snowRoofGeom.rotateY(Math.PI / 4);
  const snowRoof = new THREE.Mesh(snowRoofGeom, Materials.snowPure);
  snowRoof.position.set(0, height + 0.55 + roofHeight / 2, 0);
  snowRoof.castShadow = true;
  snowRoof.receiveShadow = true;
  group.add(snowRoof);

  // Brick Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.65), Materials.stoneWall);
  chimney.position.set(1.2, height + 1.2, 0.6);
  chimney.castShadow = true;
  const chimneySnow = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.25, 0.8), Materials.snowPure);
  chimneySnow.position.set(1.2, height + 2.3, 0.6);
  group.add(chimney, chimneySnow);

  // Warm Glowing Windows
  const windowGeom = new THREE.BoxGeometry(0.9, 0.9, 0.08);
  const winFrontL = new THREE.Mesh(windowGeom, Materials.windowGlow);
  winFrontL.position.set(-1.3, 1.8, depth / 2 + 0.02);
  const winFrontR = new THREE.Mesh(windowGeom, Materials.windowGlow);
  winFrontR.position.set(1.3, 1.8, depth / 2 + 0.02);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.06), Materials.warmWood);
  door.position.set(0, 1.2, depth / 2 + 0.02);

  group.add(winFrontL, winFrontR, door);

  // Warm PointLight inside window casting ambient warmth
  const houseLight = new THREE.PointLight(0xfbbf24, 1.2, 9, 1.2);
  houseLight.position.set(0, 1.8, depth / 2 + 1.2);
  group.add(houseLight);
  group.userData.pointLight = houseLight;

  return group;
}

/**
 * Creates a multi-tier snowy pine tree
 */
export function createSnowyPine(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();

  // Trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2 * scale, 0.3 * scale, 1.5 * scale, 8),
    Materials.warmWood
  );
  trunk.position.set(0, 0.75 * scale, 0);
  trunk.castShadow = true;
  group.add(trunk);

  // 3 Tiers of Pine Foliage + Snow Caps
  const tiers = [
    { radius: 1.8 * scale, height: 1.6 * scale, y: 1.8 * scale },
    { radius: 1.3 * scale, height: 1.4 * scale, y: 2.8 * scale },
    { radius: 0.8 * scale, height: 1.2 * scale, y: 3.8 * scale },
  ];

  tiers.forEach((t) => {
    // Green Foliage
    const foliage = new THREE.Mesh(
      new THREE.ConeGeometry(t.radius, t.height, 8),
      Materials.pineNeedles
    );
    foliage.position.set(0, t.y, 0);
    foliage.castShadow = true;
    foliage.receiveShadow = true;

    // Snow Cap
    const snowCap = new THREE.Mesh(
      new THREE.ConeGeometry(t.radius * 1.04, t.height * 0.45, 8),
      Materials.snowPure
    );
    snowCap.position.set(0, t.y + t.height * 0.28, 0);
    snowCap.castShadow = true;
    snowCap.receiveShadow = true;

    group.add(foliage, snowCap);
  });

  return group;
}

/**
 * Creates a cozy street lantern that casts warm light
 */
export function createStreetLamp(): THREE.Group {
  const group = new THREE.Group();

  // Cast iron pole
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.4, 8), Materials.lampIron);
  base.position.set(0, 0.2, 0);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 8), Materials.lampIron);
  pole.position.set(0, 1.9, 0);
  pole.castShadow = true;

  // Lamp cage
  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.5), Materials.lampIron);
  cage.position.set(0, 3.7, 0);

  // Glowing bulb
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), Materials.windowGlow);
  bulb.position.set(0, 3.7, 0);

  // Snow cap on lantern
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.35, 6), Materials.snowPure);
  cap.position.set(0, 4.15, 0);

  // Real Three.js PointLight
  const lampLight = new THREE.PointLight(0xffb74d, 2.5, 12, 1.4);
  lampLight.position.set(0, 3.6, 0);
  lampLight.castShadow = false; // Keep high FPS

  group.add(base, pole, cage, bulb, cap, lampLight);
  group.userData.pointLight = lampLight;
  return group;
}

/**
 * Creates a cute snowman
 */
export function createSnowman(): THREE.Group {
  const group = new THREE.Group();

  // Base
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 12), Materials.snowPure);
  base.position.set(0, 0.6, 0);
  base.castShadow = true;

  // Middle
  const middle = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 12), Materials.snowPure);
  middle.position.set(0, 1.45, 0);
  middle.castShadow = true;

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), Materials.snowPure);
  head.position.set(0, 2.05, 0);
  head.castShadow = true;

  // Carrot Nose
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 8), carrotMat);
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 2.05, 0.45);

  // Top Hat
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 12), Materials.darkChassis);
  hatBrim.position.set(0, 2.35, 0);
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.4, 12), Materials.darkChassis);
  hatTop.position.set(0, 2.55, 0);

  // Cozy Scarf
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.8 });
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 1.8, 0);

  group.add(base, middle, head, carrot, hatBrim, hatTop, scarf);
  return group;
}

/**
 * Creates a vintage car buried in a snowdrift waiting to be saved
 */
export function createBuriedCar(): THREE.Group {
  const group = new THREE.Group();

  // Peek of chassis
  const carBody = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 3.2), Materials.truckTeal);
  carBody.position.set(0, 0.4, 0);

  // Big Snow Mound covering 80% of it
  const snowMound = new THREE.Mesh(
    new THREE.SphereGeometry(1.8, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    Materials.snowPure
  );
  snowMound.scale.set(1.1, 0.65, 1.4);
  snowMound.position.set(0, 0, 0);
  snowMound.castShadow = true;

  group.add(carBody, snowMound);
  return group;
}

/**
 * Creates Town Square Holiday Centerpiece Tree
 */
export function createTownSquareTree(): THREE.Group {
  const tree = createSnowyPine(2.2);

  // Golden glowing star at the top
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.5,
  });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), starMat);
  star.position.set(0, 9.8, 0);
  tree.add(star);

  // Star glow light
  const starLight = new THREE.PointLight(0xf59e0b, 2.0, 15, 1.2);
  starLight.position.set(0, 9.8, 0);
  tree.add(starLight);

  return tree;
}

/**
 * Creates a charming curbside frozen mailbox with icicles, red flag, and thick snow cap
 */
export function createFrozenMailbox(): THREE.Group {
  const group = new THREE.Group();

  // 1. Weathered Wooden Post
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.35, 8), Materials.warmWood);
  post.position.set(0, 0.67, 0);
  post.castShadow = true;
  post.receiveShadow = true;

  // Diagonal support strut
  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.06), Materials.warmWood);
  strut.rotation.z = Math.PI / 4;
  strut.position.set(0.14, 1.05, 0);
  strut.castShadow = true;

  // Horizontal mounting plank
  const plank = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.62), Materials.warmWood);
  plank.position.set(0.18, 1.25, 0);
  plank.castShadow = true;

  // 2. Main Mailbox Body (Lower rectangular box + upper rounded arch)
  const boxBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.65), Materials.mailboxBlue);
  boxBase.position.set(0.18, 1.43, 0);
  boxBase.castShadow = true;
  boxBase.receiveShadow = true;

  // Rounded roof arch (half cylinder)
  const roofGeom = new THREE.CylinderGeometry(0.21, 0.21, 0.65, 16, 1, false, 0, Math.PI);
  roofGeom.rotateZ(Math.PI / 2);
  roofGeom.rotateY(Math.PI / 2);
  const boxRoof = new THREE.Mesh(roofGeom, Materials.mailboxBlue);
  boxRoof.position.set(0.18, 1.57, 0);
  boxRoof.castShadow = true;

  // 3. Puffy Snow Cushion on top
  const snowRoofGeom = new THREE.CylinderGeometry(0.23, 0.23, 0.68, 16, 1, false, 0, Math.PI);
  snowRoofGeom.rotateZ(Math.PI / 2);
  snowRoofGeom.rotateY(Math.PI / 2);
  const snowCap = new THREE.Mesh(snowRoofGeom, Materials.snowPure);
  snowCap.position.set(0.18, 1.62, 0);
  snowCap.scale.set(1.05, 1.35, 1.02);
  snowCap.castShadow = true;
  snowCap.receiveShadow = true;

  // 4. Little Red Mail Flag
  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.4, 1.48, 0.18);

  const flagStaff = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.025), Materials.mailboxFlag);
  flagStaff.position.set(0, 0.12, 0);
  const flagFin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 0.12), Materials.mailboxFlag);
  flagFin.position.set(0, 0.21, 0.06);

  flagPivot.add(flagStaff, flagFin);
  flagPivot.rotation.z = -0.3; // Tilted proudly up

  // 5. Delicate Hanging Icicles under front rim
  const icicleGroup = new THREE.Group();
  const icicleOffsets = [-0.12, -0.04, 0.05, 0.13];
  icicleOffsets.forEach((xOff, idx) => {
    const len = 0.16 + (idx % 2) * 0.1;
    const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.025, len, 6), Materials.icicleIce);
    icicle.rotation.x = Math.PI; // pointing down
    icicle.position.set(0.18 + xOff, 1.28 - len / 2, 0.33);
    icicleGroup.add(icicle);
  });

  group.add(post, strut, plank, boxBase, boxRoof, snowCap, flagPivot, icicleGroup);
  return group;
}

/**
 * Creates a winterized traffic safety cone with reflective strip, heavy base, and snow dust
 */
export function createTrafficCone(): THREE.Group {
  const group = new THREE.Group();

  // 1. Heavy Black Rubber Hexagonal Base
  const baseGeom = new THREE.CylinderGeometry(0.38, 0.42, 0.08, 6);
  const base = new THREE.Mesh(baseGeom, Materials.rubberTire);
  base.position.set(0, 0.04, 0);
  base.castShadow = true;
  base.receiveShadow = true;

  // 2. High-vis Orange Cone Body
  const coneGeom = new THREE.ConeGeometry(0.24, 0.85, 16);
  const cone = new THREE.Mesh(coneGeom, Materials.coneOrange);
  cone.position.set(0, 0.48, 0);
  cone.castShadow = true;
  cone.receiveShadow = true;

  // 3. Reflective White Collar Strip
  const stripGeom = new THREE.CylinderGeometry(0.15, 0.19, 0.22, 16, 1, true);
  const strip = new THREE.Mesh(stripGeom, Materials.coneReflective);
  strip.position.set(0, 0.46, 0);

  // 4. Snow Cap on Cone Tip
  const tipSnow = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 12), Materials.snowPure);
  tipSnow.position.set(0, 0.88, 0);
  tipSnow.castShadow = true;

  group.add(base, cone, strip, tipSnow);
  return group;
}

/**
 * Creates a realistic slick black ice patch with specular highlights and frosted edge
 */
export function createIcyPatchMesh(radiusX: number = 2.4, radiusZ: number = 2.0): THREE.Group {
  const group = new THREE.Group();

  // Thin icy surface sitting right above road
  const iceGeom = new THREE.CylinderGeometry(radiusX, radiusX * 1.05, 0.025, 24);
  iceGeom.scale(1, 1, radiusZ / radiusX);
  const ice = new THREE.Mesh(iceGeom, Materials.slickIceSheet);
  ice.position.set(0, 0.015, 0);
  ice.receiveShadow = true;

  // Frosted edge perimeter ring
  const rimGeom = new THREE.TorusGeometry(radiusX * 0.98, 0.08, 8, 24);
  rimGeom.rotateX(Math.PI / 2);
  rimGeom.scale(1, radiusZ / radiusX, 1);
  const rim = new THREE.Mesh(rimGeom, Materials.snowIce);
  rim.position.set(0, 0.018, 0);
  rim.receiveShadow = true;

  group.add(ice, rim);
  return group;
}

/**
 * Breakable crystalline snow/ice barrier blocking mountain passes
 */
export function createSnowBarrier(width: number = 7.5): THREE.Group {
  const group = new THREE.Group();
  const baseMound = new THREE.Mesh(
    new THREE.BoxGeometry(width, 2.1, 1.8),
    Materials.snowPure
  );
  baseMound.position.y = 1.05;
  baseMound.castShadow = true;
  baseMound.receiveShadow = true;
  group.add(baseMound);

  const spikeCount = 5;
  for (let i = 0; i < spikeCount; i++) {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.65 + (i % 2) * 0.15, 2.5 + (i % 3) * 0.45, 5),
      Materials.crystalGlow
    );
    const offset = -width * 0.38 + (i / (spikeCount - 1)) * width * 0.76;
    spike.position.set(offset, 2.0, ((i % 2) - 0.5) * 0.35);
    spike.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    group.add(spike);
  }
  return group;
}

/**
 * Breakable wooden winter supply crate
 */
export function createSupplyCrate(): THREE.Group {
  const group = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), Materials.crateWood);
  box.position.y = 0.58;
  box.castShadow = true;
  box.receiveShadow = true;

  const band1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 1.2), Materials.goldSteel);
  band1.position.y = 0.58;
  const band2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.2, 1.2), Materials.goldSteel);
  band2.position.y = 0.58;
  const snowTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.12), Materials.snowPure);
  snowTop.position.y = 1.18;

  group.add(box, band1, band2, snowTop);
  return group;
}

/**
 * Giant Abominable Bigfoot footprint track in Pine Forest
 */
export function createBigfootFootprint(): THREE.Group {
  const group = new THREE.Group();
  const trackMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.9,
    transparent: true,
    opacity: 0.72,
  });
  const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.04, 12), trackMat);
  sole.scale.set(0.85, 1, 1.6);
  sole.position.y = 0.025;
  group.add(sole);

  for (let t = -2; t <= 2; t++) {
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), trackMat);
    toe.scale.set(1, 0.25, 1.15);
    toe.position.set(t * 0.16, 0.03, 0.88 - Math.abs(t) * 0.06);
    group.add(toe);
  }
  return group;
}

/**
 * Glowing crystal ice monolith for Frost King's Domain
 */
export function createIceMonolith(height: number = 6.5): THREE.Group {
  const group = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 1.2, height, 6),
    Materials.crystalGlow
  );
  shaft.position.y = height / 2;
  shaft.rotation.y = Math.PI / 6;

  const baseSnow = new THREE.Mesh(
    new THREE.ConeGeometry(1.85, 1.2, 7),
    Materials.snowPure
  );
  baseSnow.position.y = 0.55;
  group.add(baseSnow, shaft);
  return group;
}

/**
 * Snow-capped alpine ridge boulder
 */
export function createMountainBoulder(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.7 * scale, 0),
    Materials.graniteRock
  );
  rock.scale.set(1.25, 0.95, 1.1);
  rock.position.y = 0.95 * scale;
  rock.castShadow = true;
  rock.receiveShadow = true;

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1.35 * scale, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.45),
    Materials.snowPure
  );
  cap.position.y = 1.25 * scale;
  cap.scale.set(1.2, 0.65, 1.05);
  group.add(rock, cap);
  return group;
}

/**
 * Wooden district signpost at crossroads & trails
 */
export function createDistrictSignpost(accentHex: number = 0x38bdf8): THREE.Group {
  const group = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 8), Materials.warmWood);
  post.position.y = 1.25;
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 0.14), Materials.warmWood);
  board.position.y = 2.1;
  const badgeMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const badge = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.25, 0.18), badgeMat);
  badge.position.y = 2.1;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.22), Materials.snowPure);
  cap.position.y = 2.42;
  group.add(post, board, badge, cap);
  return group;
}

/**
 * Rescued villager NPC cheering warmly in Frostpine Village Square
 */
export function createRescuedVillager(variant: number = 0): THREE.Group {
  const group = new THREE.Group();
  const coatPalette = [0xe11d48, 0x0284c7, 0x16a34a, 0xd97706, 0x7c3aed, 0x0d9488];
  const coatMat = new THREE.MeshStandardMaterial({
    color: coatPalette[variant % coatPalette.length],
    roughness: 0.8,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.55, 4, 8), coatMat);
  body.position.y = 0.55;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), skinMat);
  head.position.y = 1.15;
  const beanie = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.35, 10), Materials.snowPure);
  beanie.position.y = 1.4;
  group.add(body, head, beanie);
  return group;
}

/**
 * Frozen ice blockade sealing an unrescued cottage door
 */
export function createFrozenDoorSeal(): THREE.Group {
  const group = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 0.7), Materials.crystalGlow);
  block.position.y = 0.9;
  const drift = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
    Materials.snowPure
  );
  drift.scale.set(1.25, 0.65, 0.8);
  group.add(block, drift);
  return group;
}
