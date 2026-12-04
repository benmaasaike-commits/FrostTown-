export interface MobileProfile {
  isMobile: boolean;
  isTablet: boolean;
  isTouch: boolean;
  isLowEnd: boolean;
  isSoftwareGl: boolean;
  pixelRatioCap: number;
  shadowMapSize: number;
  enableShadows: boolean;
  maxParticles: number;
  snowFallCount: number;
  snowGridRes: number;
  chunkCullDistance: number;
  maxActivePointLights: number;
}

export function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return false;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(renderer);
  } catch {
    return false;
  }
}

export function getMobileProfile(isSoftwareGl: boolean = false): MobileProfile {
  const nav = (typeof navigator !== 'undefined' ? navigator : {}) as Navigator & {
    deviceMemory?: number;
    maxTouchPoints?: number;
  };
  const winW = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const winH = typeof window !== 'undefined' ? window.innerHeight : 768;
  const shortSide = Math.min(winW, winH);
  const isTouch = (nav.maxTouchPoints ?? 0) > 0 || (typeof window !== 'undefined' && 'ontouchstart' in window);
  const isMobile = isTouch && shortSide <= 900;
  const isTablet = isTouch && shortSide > 600 && shortSide <= 1200;
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;

  const isLowEnd = isSoftwareGl || (isMobile && (cores <= 4 || memory <= 3 || shortSide <= 430));

  return {
    isMobile,
    isTablet,
    isTouch,
    isLowEnd,
    isSoftwareGl,
    pixelRatioCap: isSoftwareGl ? 1.0 : isLowEnd ? 1.15 : isMobile ? 1.4 : 1.75,
    shadowMapSize: isLowEnd ? 512 : isMobile ? 1024 : 1536,
    enableShadows: !isLowEnd && !isSoftwareGl,
    maxParticles: isLowEnd ? 220 : isMobile ? 360 : 600,
    snowFallCount: isLowEnd ? 260 : isMobile ? 420 : 800,
    snowGridRes: isLowEnd ? 384 : 512,
    chunkCullDistance: isLowEnd ? 58 : isMobile ? 74 : 105,
    maxActivePointLights: isLowEnd ? 2 : isMobile ? 4 : 8,
  };
}

export async function enterMobileFullscreen(): Promise<void> {
  const element = document.documentElement as HTMLElement & {
    requestFullscreen?: () => Promise<void>;
    webkitRequestFullscreen?: () => Promise<void>;
  };

  try {
    if (!document.fullscreenElement) {
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if (element.webkitRequestFullscreen) {
        await element.webkitRequestFullscreen();
      }
    }
  } catch {
    // Fullscreen is an enhancement; gameplay must work without it.
  }

  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: OrientationLockType) => Promise<void>;
    };
    await orientation?.lock?.('landscape');
  } catch {
    // iOS Safari and some browsers do not expose orientation locking.
  }
}


let screenWakeLock: WakeLockSentinel | null = null;

export async function requestScreenWakeLock(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return false;
  try {
    screenWakeLock = await (navigator as Navigator & {
      wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinel> };
    }).wakeLock.request('screen');
    screenWakeLock.addEventListener?.('release', () => {
      screenWakeLock = null;
    });
    return true;
  } catch {
    screenWakeLock = null;
    return false;
  }
}

export async function releaseScreenWakeLock(): Promise<void> {
  try {
    await screenWakeLock?.release();
  } catch {
    // Wake lock is an enhancement; gameplay remains playable without it.
  } finally {
    screenWakeLock = null;
  }
}
