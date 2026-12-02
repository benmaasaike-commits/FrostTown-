import * as THREE from 'three';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  colorR: number;
  colorG: number;
  colorB: number;
}

export class ParticleSystem {
  public maxParticles: number;
  private particles: Particle[] = [];
  private geometry: THREE.BufferGeometry;
  private material: THREE.PointsMaterial;
  private texture: THREE.CanvasTexture;
  public points: THREE.Points;

  private positions: Float32Array;
  private colors: Float32Array;

  public snowFallPoints: THREE.Points;
  private snowFallPositions: Float32Array;
  private snowCount: number;

  constructor(scene: THREE.Scene, maxParticles: number = 600, snowCount: number = 800) {
    this.maxParticles = maxParticles;
    this.snowCount = snowCount;

    this.positions = new Float32Array(this.maxParticles * 3);
    this.colors = new Float32Array(this.maxParticles * 3);

    for (let i = 0; i < this.maxParticles; i++) {
      this.positions[i * 3 + 1] = -100;
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 0.2,
        colorR: 1,
        colorG: 1,
        colorB: 1,
      });
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    const pCanvas = document.createElement('canvas');
    pCanvas.width = 32;
    pCanvas.height = 32;
    const pctx = pCanvas.getContext('2d')!;
    const grad = pctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.8)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    pctx.fillStyle = grad;
    pctx.fillRect(0, 0, 32, 32);

    this.texture = new THREE.CanvasTexture(pCanvas);

    this.material = new THREE.PointsMaterial({
      size: 0.36,
      map: this.texture,
      transparent: true,
      vertexColors: true,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);

    this.snowFallPositions = new Float32Array(this.snowCount * 3);
    for (let i = 0; i < this.snowCount; i++) {
      this.snowFallPositions[i * 3 + 0] = (Math.random() - 0.5) * 90;
      this.snowFallPositions[i * 3 + 1] = Math.random() * 30;
      this.snowFallPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }

    const snowGeom = new THREE.BufferGeometry();
    snowGeom.setAttribute('position', new THREE.BufferAttribute(this.snowFallPositions, 3));

    const snowMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.28,
      map: this.texture,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });

    this.snowFallPoints = new THREE.Points(snowGeom, snowMat);
    this.snowFallPoints.frustumCulled = false;
    scene.add(this.snowFallPoints);
  }

  public emitSnowSpray(
    bladeX: number,
    bladeY: number,
    bladeZ: number,
    forwardX: number,
    forwardZ: number,
    bladeWidth: number,
    count: number = 4,
    heated: boolean = false
  ) {
    const rightX = -forwardZ;
    const rightZ = forwardX;

    for (let i = 0; i < count; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      const side = Math.random() > 0.5 ? 1 : -1;
      const spread = (bladeWidth * 0.45 + Math.random() * 0.2) * side;

      p.active = true;
      p.x = bladeX + rightX * spread;
      p.y = bladeY + 0.15;
      p.z = bladeZ + rightZ * spread;

      p.vx = rightX * side * (3 + Math.random() * 3) + forwardX * (1 + Math.random() * 2);
      p.vy = 2.2 + Math.random() * 2.5;
      p.vz = rightZ * side * (3 + Math.random() * 3) + forwardZ * (1 + Math.random() * 2);

      p.life = 0;
      p.maxLife = 0.45 + Math.random() * 0.3;
      p.size = 0.3 + Math.random() * 0.2;

      if (heated) {
        p.colorR = 0.98;
        p.colorG = 0.85;
        p.colorB = 0.78;
      } else {
        p.colorR = 0.95;
        p.colorG = 0.98;
        p.colorB = 1.0;
      }
    }
  }

  public emitBurst(
    x: number,
    y: number,
    z: number,
    r: number,
    g: number,
    b: number,
    count: number = 14,
    speed: number = 5.5
  ) {
    for (let i = 0; i < count; i++) {
      const p = this.getFreeParticle();
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.4 + Math.random() * 0.7) * speed;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(angle) * mag;
      p.vy = 2.5 + Math.random() * 4.0;
      p.vz = Math.sin(angle) * mag;
      p.life = 0;
      p.maxLife = 0.45 + Math.random() * 0.35;
      p.size = 0.35;
      p.colorR = r;
      p.colorG = g;
      p.colorB = b;
    }
  }

  public emitExhaust(x: number, y: number, z: number, count: number = 1) {
    for (let i = 0; i < count; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.1;
      p.y = y;
      p.z = z + (Math.random() - 0.5) * 0.1;

      p.vx = (Math.random() - 0.5) * 0.5;
      p.vy = 1.2 + Math.random() * 0.6;
      p.vz = (Math.random() - 0.5) * 0.5;

      p.life = 0;
      p.maxLife = 0.75 + Math.random() * 0.35;
      p.size = 0.25;

      const gray = 0.65 + Math.random() * 0.2;
      p.colorR = gray;
      p.colorG = gray;
      p.colorB = gray;
    }
  }

  public emitSparkles(x: number, y: number, z: number, count: number = 16) {
    this.emitBurst(x, y, z, 1.0, 0.88, 0.2, count, 5.2);
  }

  public emitBoostTrail(x: number, y: number, z: number, forwardX: number, forwardZ: number) {
    for (let i = 0; i < 2; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.6;
      p.y = y + 0.3;
      p.z = z + (Math.random() - 0.5) * 0.6;

      p.vx = -forwardX * 4 + (Math.random() - 0.5);
      p.vy = 0.5 + Math.random() * 0.8;
      p.vz = -forwardZ * 4 + (Math.random() - 0.5);

      p.life = 0;
      p.maxLife = 0.32;
      p.size = 0.35;

      p.colorR = 0.2;
      p.colorG = 0.9;
      p.colorB = 1.0;
    }
  }

  private getFreeParticle(): Particle | null {
    for (let i = 0; i < this.maxParticles; i++) {
      if (!this.particles[i].active) {
        return this.particles[i];
      }
    }
    return null;
  }

  public update(dt: number, centerTargetX: number, centerTargetZ: number, snowIntensity: number = 0.5) {
    const gravity = -7.0;

    let anyUpdated = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;

      anyUpdated = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.positions[i * 3 + 1] = -100;
        continue;
      }

      p.vy += gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      if (p.y < 0.1) {
        p.y = 0.1;
        p.vx *= 0.6;
        p.vz *= 0.6;
      }

      const alpha = 1 - p.life / p.maxLife;
      this.positions[i * 3 + 0] = p.x;
      this.positions[i * 3 + 1] = p.y;
      this.positions[i * 3 + 2] = p.z;

      this.colors[i * 3 + 0] = p.colorR * alpha;
      this.colors[i * 3 + 1] = p.colorG * alpha;
      this.colors[i * 3 + 2] = p.colorB * alpha;
    }

    if (anyUpdated) {
      this.geometry.attributes.position.needsUpdate = true;
      this.geometry.attributes.color.needsUpdate = true;
    }

    const fallSpeed = 2.8 + snowIntensity * 7.2;
    const windDrift = (snowIntensity - 0.2) * 4.8;

    for (let i = 0; i < this.snowCount; i++) {
      this.snowFallPositions[i * 3 + 1] -= fallSpeed * dt;
      this.snowFallPositions[i * 3 + 0] += (windDrift + Math.sin(this.snowFallPositions[i * 3 + 1] * 0.4) * 0.7) * dt;
      this.snowFallPositions[i * 3 + 2] += windDrift * 0.45 * dt;

      if (this.snowFallPositions[i * 3 + 1] < 0) {
        this.snowFallPositions[i * 3 + 1] = 24 + Math.random() * 6;
        this.snowFallPositions[i * 3 + 0] = centerTargetX + (Math.random() - 0.5) * 76;
        this.snowFallPositions[i * 3 + 2] = centerTargetZ + (Math.random() - 0.5) * 76;
      }
    }
    this.snowFallPoints.geometry.attributes.position.needsUpdate = true;
  }

  public dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
    this.snowFallPoints.geometry.dispose();
    (this.snowFallPoints.material as THREE.Material).dispose();
  }
}
