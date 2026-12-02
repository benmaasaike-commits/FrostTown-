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
  public worldSize: number = 100; // -50 to +50
  public resolution: number = 512;
  public totalPlayableSnowPixels: number = 0;
  public clearedSnowPixels: number = 0;
  public playableMask: Uint8Array; // 1 if road/driveway, 0 if building/cliff
  public drifts: SnowDriftItem[] = [];

  constructor(worldSize = 100, resolution = 512) {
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
   * Initialize town road layout and initial blanket of snow
   */
  private initSnowMap() {
    // Fill snow map with 255 (white = deep snow)
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.resolution, this.resolution);

    // Build the playable mask for town roads and driveways
    // We create an organic village road network:
    // Main avenue north-south, cross street east-west, circular village square, and 6 driveways/lanes
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = this.resolution;
    maskCanvas.height = this.resolution;
    const mctx = maskCanvas.getContext('2d')!;

    mctx.fillStyle = '#000000';
    mctx.fillRect(0, 0, this.resolution, this.resolution);

    mctx.fillStyle = '#ffffff';
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';

    const s = (v: number) => ((v + this.worldSize / 2) / this.worldSize) * this.resolution;
    const sw = (w: number) => (w / this.worldSize) * this.resolution;

    // Main Avenue (North-South)
    mctx.lineWidth = sw(12);
    mctx.beginPath();
    mctx.moveTo(s(0), s(-44));
    mctx.lineTo(s(0), s(44));
    mctx.stroke();

    // Cross Street (East-West)
    mctx.beginPath();
    mctx.moveTo(s(-44), s(0));
    mctx.lineTo(s(44), s(0));
    mctx.stroke();

    // Central Village Square roundabout
    mctx.beginPath();
    mctx.arc(s(0), s(0), sw(14), 0, Math.PI * 2);
    mctx.fill();

    // North-East Residential Lane
    mctx.lineWidth = sw(8);
    mctx.beginPath();
    mctx.moveTo(s(0), s(16));
    mctx.lineTo(s(28), s(16));
    mctx.lineTo(s(28), s(38));
    mctx.stroke();

    // North-West Lane & Driveways
    mctx.beginPath();
    mctx.moveTo(s(0), s(22));
    mctx.lineTo(s(-26), s(22));
    mctx.lineTo(s(-26), s(36));
    mctx.stroke();

    // South-East School/Depot Lane
    mctx.beginPath();
    mctx.moveTo(s(0), s(-20));
    mctx.lineTo(s(30), s(-20));
    mctx.lineTo(s(30), s(-36));
    mctx.stroke();

    // South-West Cottage Driveway
    mctx.beginPath();
    mctx.moveTo(s(0), s(-18));
    mctx.lineTo(s(-28), s(-18));
    mctx.lineTo(s(-28), s(-34));
    mctx.stroke();

    // Lake loop road around the frozen pond
    mctx.beginPath();
    mctx.arc(s(-22), s(-2), sw(9), 0, Math.PI * 2);
    mctx.stroke();

    // Calculate playable pixels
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

  /**
   * Convert world coordinates (x, z) to canvas pixel coordinates
   */
  public worldToPixel(x: number, z: number): { px: number; py: number } {
    const px = Math.floor(((x + this.worldSize / 2) / this.worldSize) * this.resolution);
    const py = Math.floor(((z + this.worldSize / 2) / this.worldSize) * this.resolution);
    return { px, py };
  }

  /**
   * Carve snow under the plow blade
   * Returns the amount of snow cleared in this frame
   */
  public plowSnow(
    bladeCenterX: number,
    bladeCenterZ: number,
    angle: number,
    plowWidth: number,
    bladeDepth: number = 0.8,
    heated: boolean = false
  ): number {
    const { px, py } = this.worldToPixel(bladeCenterX, bladeCenterZ);
    const pw = (plowWidth / this.worldSize) * this.resolution;
    const pd = (bladeDepth / this.worldSize) * this.resolution;

    this.ctx.save();
    this.ctx.translate(px, py);
    this.ctx.rotate(angle);

    // Composite operation: destination-out or drawing black (revealing wet dark road)
    this.ctx.globalCompositeOperation = 'destination-out';
    this.ctx.fillStyle = heated ? 'rgba(0,0,0,0.95)' : 'rgba(0,0,0,0.75)';

    // Rounded blade footprint
    this.ctx.beginPath();
    this.ctx.roundRect(-pw / 2, -pd / 2, pw, pd, pd / 2);
    this.ctx.fill();

    this.ctx.restore();

    this.texture.needsUpdate = true;

    // Approximate cleared pixels by checking mask in bounds
    const sampleHalfW = Math.ceil(pw / 2);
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
            if (this.playableMask[maskIdx] === 1 && alpha < 120) {
              this.playableMask[maskIdx] = 2; // Mark as cleared
              this.clearedSnowPixels++;
              newlyCleared++;
            }
          }
        }
      } catch (e) {
        // Safe fallback
      }
    }

    return newlyCleared;
  }

  /**
   * Dynamic snow accumulation over time based on snowfall intensity
   * Snow falls back onto previously cleared road areas, requiring active maintenance
   */
  private accumulationTimer = 0;

  public accumulateSnow(dt: number, intensity: number, gritFactor: number = 1.0): number {
    if (intensity <= 0.05) return 0;

    this.accumulationTimer += dt;
    if (this.accumulationTimer < 0.18) return 0; // Throttle to 5-6 updates/sec for smooth 60fps
    const elapsed = this.accumulationTimer;
    this.accumulationTimer = 0;

    // Number of snow deposition spots based on intensity (1 to 14 spots per tick)
    const count = Math.max(1, Math.floor(intensity * 14 * (1 / gritFactor)));
    const patchRadius = Math.max(6, Math.floor(intensity * 18));
    const alpha = Math.min(0.45, 0.08 + intensity * 0.28);

    this.ctx.save();
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;

    let reAccumulatedPixels = 0;

    for (let i = 0; i < count; i++) {
      // Pick a random location on the map
      const rx = Math.floor(Math.random() * this.resolution);
      const ry = Math.floor(Math.random() * this.resolution);
      const maskIdx = ry * this.resolution + rx;

      // Only re-snow on cleared playable roads
      if (this.playableMask[maskIdx] === 2) {
        this.ctx.beginPath();
        this.ctx.arc(rx, ry, patchRadius, 0, Math.PI * 2);
        this.ctx.fill();

        // Revert status of center pixel and neighbors
        this.playableMask[maskIdx] = 1;
        reAccumulatedPixels++;
      }
    }

    this.ctx.restore();
    this.texture.needsUpdate = true;

    if (reAccumulatedPixels > 0) {
      this.clearedSnowPixels = Math.max(0, this.clearedSnowPixels - reAccumulatedPixels * 4);
    }

    return reAccumulatedPixels;
  }

  /**
   * Returns current town road clearance percentage (0 - 100)
   */
  public getClearPercentage(): number {
    if (this.totalPlayableSnowPixels === 0) return 0;
    return Math.min(100, (this.clearedSnowPixels / this.totalPlayableSnowPixels) * 100);
  }

  /**
   * Reset snow coverage
   */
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

    // Reset drifts
    this.drifts.forEach(d => {
      d.health = d.maxHealth;
      d.cleared = false;
      if (d.mesh) {
        d.mesh.visible = true;
        d.mesh.scale.set(1, 1, 1);
      }
    });
  }
}
