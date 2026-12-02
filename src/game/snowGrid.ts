import * as THREE from 'three';

export interface SnowDriftItem {
  id: string;
  x: number;
  z: number;
  radius: number;
  type: 'drift' | 'ice' | 'snowman' | 'buried_car' | 'crystal';
  health: number;
  maxHealth: number;
  mesh?: THREE.Group | THREE.Mesh;
  cleared: boolean;
}

export class SnowSimulation {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public texture: THREE.CanvasTexture;
  public worldSize: number = 180; // -90 to +90
  public resolution: number = 512;
  public totalPlayableSnowPixels: number = 0;
  public clearedSnowPixels: number = 0;
  public playableMask: Uint8Array;
  public drifts: SnowDriftItem[] = [];

  private lastReadbackAt = 0;
  private accumulationTimer = 0;

  constructor(worldSize = 180, resolution = 512) {
    this.worldSize = worldSize;
    this.resolution = resolution;

    this.canvas = document.createElement('canvas');
    this.canvas.width = resolution;
    this.canvas.height = resolution;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;

    this.playableMask = new Uint8Array(resolution * resolution);

    this.initSnowMap();

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
  }

  /**
   * Initialize interconnected Frostpine districts road & trail network
   */
  private initSnowMap() {
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.resolution, this.resolution);

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = this.resolution;
    maskCanvas.height = this.resolution;
    const mctx = maskCanvas.getContext('2d')!;

    mctx.fillStyle = '#000000';
    mctx.fillRect(0, 0, this.resolution, this.resolution);

    mctx.fillStyle = '#ffffff';
    mctx.strokeStyle = '#ffffff';
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';

    const s = (v: number) => ((v + this.worldSize / 2) / this.worldSize) * this.resolution;
    const sw = (w: number) => (w / this.worldSize) * this.resolution;

    // 1. Frostpine Village Main Avenue & Cross Street
    mctx.lineWidth = sw(13);
    mctx.beginPath();
    mctx.moveTo(s(0), s(-82)); // Extends north through Abominable Mountain to Frost King's Domain
    mctx.lineTo(s(0), s(40));
    mctx.stroke();

    mctx.beginPath();
    mctx.moveTo(s(-78), s(0)); // West to Frozen Lake, East to Pine Forest
    mctx.lineTo(s(76), s(0));
    mctx.stroke();

    // Central Village Square Plaza
    mctx.beginPath();
    mctx.arc(s(0), s(0), sw(16), 0, Math.PI * 2);
    mctx.fill();

    // Village residential loops
    mctx.lineWidth = sw(8);
    mctx.beginPath();
    mctx.moveTo(s(-26), s(20));
    mctx.lineTo(s(26), s(20));
    mctx.moveTo(s(-26), s(-20));
    mctx.lineTo(s(26), s(-20));
    mctx.stroke();

    // 2. Frozen Lake Loop (West District)
    mctx.lineWidth = sw(9);
    mctx.beginPath();
    mctx.arc(s(-56), s(-4), sw(18), 0, Math.PI * 2);
    mctx.stroke();

    // 3. Pine Forest Winding Trail (East District)
    mctx.lineWidth = sw(9);
    mctx.beginPath();
    mctx.moveTo(s(36), s(0));
    mctx.lineTo(s(58), s(18));
    mctx.lineTo(s(72), s(6));
    mctx.lineTo(s(62), s(-18));
    mctx.lineTo(s(36), s(-18));
    mctx.stroke();

    // 4. Abominable Mountain Pass & Frost King Domain Arena (North)
    mctx.lineWidth = sw(12);
    mctx.beginPath();
    mctx.arc(s(0), s(-74), sw(18), 0, Math.PI * 2);
    mctx.fill();

    const imgData = mctx.getImageData(0, 0, this.resolution, this.resolution);
    this.totalPlayableSnowPixels = 0;
    for (let i = 0; i < imgData.data.length; i += 4) {
      if (imgData.data[i] > 100) {
        this.playableMask[i / 4] = 1;
        this.totalPlayableSnowPixels++;
      } else {
        this.playableMask[i / 4] = 0;
      }
    }
  }

  public worldToPixel(x: number, z: number): { px: number; py: number } {
    const px = Math.floor(((x + this.worldSize / 2) / this.worldSize) * this.resolution);
    const py = Math.floor(((z + this.worldSize / 2) / this.worldSize) * this.resolution);
    return { px, py };
  }

  /**
   * Carve snow under the plow blade. Visual carving happens immediately;
   * expensive Canvas2D pixel readback is throttled for smooth mobile FPS.
   */
  public plowSnow(
    bladeCenterX: number,
    bladeCenterZ: number,
    angle: number,
    plowWidth: number,
    bladeDepth: number = 0.85,
    heated: boolean = false
  ): number {
    const { px, py } = this.worldToPixel(bladeCenterX, bladeCenterZ);
    const pw = (plowWidth / this.worldSize) * this.resolution;
    const pd = (bladeDepth / this.worldSize) * this.resolution;

    this.ctx.save();
    this.ctx.translate(px, py);
    this.ctx.rotate(angle);
    this.ctx.globalCompositeOperation = 'destination-out';
    this.ctx.fillStyle = heated ? 'rgba(0,0,0,0.95)' : 'rgba(0,0,0,0.78)';
    this.ctx.beginPath();
    this.ctx.roundRect(-pw / 2, -pd / 2, pw, pd, pd / 2);
    this.ctx.fill();
    this.ctx.restore();

    this.texture.needsUpdate = true;

    const now = performance.now();
    if (now - this.lastReadbackAt < 140) {
      return 0;
    }
    this.lastReadbackAt = now;

    const sampleHalfW = Math.ceil(pw * 0.65);
    let newlyCleared = 0;
    const startX = Math.max(0, px - sampleHalfW);
    const endX = Math.min(this.resolution - 1, px + sampleHalfW);
    const startY = Math.max(0, py - sampleHalfW);
    const endY = Math.min(this.resolution - 1, py + sampleHalfW);

    const checkW = endX - startX + 1;
    const checkH = endY - startY + 1;
    if (checkW > 0 && checkH > 0) {
      try {
        const area = this.ctx.getImageData(startX, startY, checkW, checkH);
        for (let y = 0; y < checkH; y += 2) {
          for (let x = 0; x < checkW; x += 2) {
            const idx = (y * checkW + x) * 4;
            const alpha = area.data[idx + 3];
            const maskIdx = (startY + y) * this.resolution + (startX + x);
            if (this.playableMask[maskIdx] === 1 && alpha < 130) {
              this.playableMask[maskIdx] = 2;
              this.clearedSnowPixels += 4;
              newlyCleared++;
            }
          }
        }
      } catch {
        // Safe fallback
      }
    }

    return newlyCleared;
  }

  public accumulateSnow(dt: number, intensity: number, gritFactor: number = 1.0): number {
    if (intensity <= 0.05) return 0;

    this.accumulationTimer += dt;
    if (this.accumulationTimer < 0.24) return 0;
    this.accumulationTimer = 0;

    const count = Math.max(1, Math.floor(intensity * 10 * (1 / gritFactor)));
    const patchRadius = Math.max(5, Math.floor(intensity * 14));
    const alpha = Math.min(0.42, 0.07 + intensity * 0.24);

    this.ctx.save();
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;

    let reAccumulatedPixels = 0;
    for (let i = 0; i < count; i++) {
      const rx = Math.floor(Math.random() * this.resolution);
      const ry = Math.floor(Math.random() * this.resolution);
      const maskIdx = ry * this.resolution + rx;

      if (this.playableMask[maskIdx] === 2) {
        this.ctx.beginPath();
        this.ctx.arc(rx, ry, patchRadius, 0, Math.PI * 2);
        this.ctx.fill();
        this.playableMask[maskIdx] = 1;
        reAccumulatedPixels++;
      }
    }

    this.ctx.restore();
    if (reAccumulatedPixels > 0) {
      this.texture.needsUpdate = true;
      this.clearedSnowPixels = Math.max(0, this.clearedSnowPixels - reAccumulatedPixels * 4);
    }

    return reAccumulatedPixels;
  }

  /**
   * Spring Dawn snow melt effect after defeating the Frost King
   */
  public triggerSpringMelt() {
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'destination-out';
    this.ctx.fillStyle = 'rgba(0,0,0,0.68)';
    this.ctx.fillRect(0, 0, this.resolution, this.resolution);
    this.ctx.restore();
    this.texture.needsUpdate = true;
  }

  public getClearPercentage(): number {
    if (this.totalPlayableSnowPixels === 0) return 0;
    return Math.min(100, (this.clearedSnowPixels / this.totalPlayableSnowPixels) * 100);
  }

  public resetSnow() {
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.resolution, this.resolution);
    this.texture.needsUpdate = true;

    this.clearedSnowPixels = 0;
    for (let i = 0; i < this.playableMask.length; i++) {
      if (this.playableMask[i] === 2) {
        this.playableMask[i] = 1;
      }
    }

    this.drifts.forEach((d) => {
      d.health = d.maxHealth;
      d.cleared = false;
      if (d.mesh) {
        d.mesh.visible = true;
        d.mesh.scale.set(1, 1, 1);
      }
    });
  }

  public dispose() {
    this.texture.dispose();
  }
}
