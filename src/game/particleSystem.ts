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
  alpha: number;
}

export class ParticleSystem {
  public maxParticles = 600;
  private particles: Particle[] = [];
  private geometry: THREE.BufferGeometry;
  private material: THREE.PointsMaterial;
  public points: THREE.Points;

  private positions: Float32Array;
  private colors: Float32Array;

  // Dedicated ambient snowfall particles
  public snowFallPoints: THREE.Points;
  private snowFallPositions: Float32Array;
  private snowCount = 800;

  constructor(scene: THREE.Scene) {
    // 1. Dynamic action particles (snow spray, exhaust, boost, coin stars)
    this.positions = new Float32Array(this.maxParticles * 3);
    this.colors = new Float32Array(this.maxParticles * 3);

    for (let i = 0; i < this.maxParticles; i++) {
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
        alpha: 1,
      });
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    // Create soft circular particle texture procedurally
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

    const pTexture = new THREE.CanvasTexture(pCanvas);

    this.material = new THREE.PointsMaterial({
      size: 0.35,
      map: pTexture,
      transparent: true,
      vertexColors: true,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    scene.add(this.points);

    // 2. Ambient Falling Snow
    this.snowFallPositions = new Float32Array(this.snowCount * 3);
    for (let i = 0; i < this.snowCount; i++) {
      this.snowFallPositions[i * 3 + 0] = (Math.random() - 0.5) * 120;
      this.snowFallPositions[i * 3 + 1] = Math.random() * 35;
      this.snowFallPositions[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }

    const snowGeom = new THREE.BufferGeometry();
    snowGeom.setAttribute('position', new THREE.BufferAttribute(this.snowFallPositions, 3));

    const snowMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.28,
      map: pTexture,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });

    this.snowFallPoints = new THREE.Points(snowGeom, snowMat);
    scene.add(this.snowFallPoints);
  }

  /**
   * Emit snow spray from plow blade
   */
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
    // Normal vector perpendicular to forward (left & right wings)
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

      // Velocity: shot outwards and slightly forward and upward
      p.vx = rightX * side * (3 + Math.random() * 3) + forwardX * (1 + Math.random() * 2);
      p.vy = 2.2 + Math.random() * 2.5;
      p.vz = rightZ * side * (3 + Math.random() * 3) + forwardZ * (1 + Math.random() * 2);

      p.life = 0;
      p.maxLife = 0.5 + Math.random() * 0.35;
      p.size = 0.3 + Math.random() * 0.2;

      if (heated) {
        // Steam warm tint
        p.colorR = 0.95;
        p.colorG = 0.85;
        p.colorB = 0.8;
      } else {
        // Crisp snow white/cyan
        p.colorR = 0.95 + Math.random() * 0.05;
        p.colorG = 0.98;
        p.colorB = 1.0;
      }
    }
  }

  /**
   * Emit cozy exhaust smoke puff
   */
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
      p.maxLife = 0.8 + Math.random() * 0.4;
      p.size = 0.25;

      const gray = 0.65 + Math.random() * 0.2;
      p.colorR = gray;
      p.colorG = gray;
      p.colorB = gray;
    }
  }

  /**
   * Emit sparkling coin / combo stars
   */
  public emitSparkles(x: number, y: number, z: number, count: number = 16) {
    for (let i = 0; i < count; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;

      const angle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 4.0;
      p.vx = Math.cos(angle) * speed;
      p.vy = 3.0 + Math.random() * 3.5;
      p.vz = Math.sin(angle) * speed;

      p.life = 0;
      p.maxLife = 0.7 + Math.random() * 0.4;
      p.size = 0.4;

      // Golden sparkling colors
      p.colorR = 1.0;
      p.colorG = 0.85 + Math.random() * 0.15;
      p.colorB = 0.1;
    }
  }

  /**
   * Emit turbo boost speed line particles
   */
  public emitBoostTrail(x: number, y: number, z: number, forwardX: number, forwardZ: number) {
    for (let i = 0; i < 3; i++) {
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
      p.maxLife = 0.35;
      p.size = 0.35;

      // Cyan / bright electric blue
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

  /**
   * Update particle positions and snowfall with dynamic weather intensity
   */
  public update(dt: number, centerTargetX: number, centerTargetZ: number, snowIntensity: number = 0.5) {
    const gravity = -6.5;

    // 1. Update dynamic particles
    let activeCount = 0;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) {
        this.positions[i * 3 + 1] = -100;
        continue;
      }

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

      // Ground collision
      if (p.y < 0.1) {
        p.y = 0.1;
        p.vx *= 0.6;
        p.vz *= 0.6;
      }

      const progress = p.life / p.maxLife;
      const alpha = 1 - progress;

      this.positions[i * 3 + 0] = p.x;
      this.positions[i * 3 + 1] = p.y;
      this.positions[i * 3 + 2] = p.z;

      this.colors[i * 3 + 0] = p.colorR * alpha;
      this.colors[i * 3 + 1] = p.colorG * alpha;
      this.colors[i * 3 + 2] = p.colorB * alpha;

      activeCount++;
    }

    if (activeCount > 0) {
      this.geometry.attributes.position.needsUpdate = true;
      this.geometry.attributes.color.needsUpdate = true;
    }

    // 2. Update ambient falling snow driven by weather intensity
    const fallSpeed = 3.0 + snowIntensity * 7.5;
    const windDrift = (snowIntensity - 0.2) * 5.0;

    for (let i = 0; i < this.snowCount; i++) {
      this.snowFallPositions[i * 3 + 1] -= fallSpeed * dt;
      this.snowFallPositions[i * 3 + 0] += (windDrift + Math.sin(this.snowFallPositions[i * 3 + 1] * 0.4) * 0.8) * dt;
      this.snowFallPositions[i * 3 + 2] += (windDrift * 0.5) * dt;

      // Wrap around near player
      if (this.snowFallPositions[i * 3 + 1] < 0) {
        this.snowFallPositions[i * 3 + 1] = 28 + Math.random() * 5;
        this.snowFallPositions[i * 3 + 0] = centerTargetX + (Math.random() - 0.5) * 80;
        this.snowFallPositions[i * 3 + 2] = centerTargetZ + (Math.random() - 0.5) * 80;
      }
    }
    this.snowFallPoints.geometry.attributes.position.needsUpdate = true;
  }

  public dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.snowFallPoints.geometry.dispose();
    (this.snowFallPoints.material as THREE.Material).dispose();
  }
}
