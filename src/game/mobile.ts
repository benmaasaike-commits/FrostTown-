export interface MobileProfile {
  isMobile: boolean;
  isTablet: boolean;
  isTouch: boolean;
  isLowEnd: boolean;
  pixelRatioCap: number;
  shadowMapSize: number;
}

export function getMobileProfile(): MobileProfile {
  const nav = navigator as Navigator & { deviceMemory?: number; maxTouchPoints?: number };
  const width = Math.min(window.innerWidth, window.innerHeight);
  const isTouch = (nav.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window;
  const isMobile = isTouch && width <= 900;
  const isTablet = isTouch && width > 600 && width <= 1200;
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;

  const isLowEnd = isMobile && (cores <= 4 || memory <= 3 || width <= 480);

  return {
    isMobile,
    isTablet,
    isTouch,
    isLowEnd,
    pixelRatioCap: isLowEnd ? 1.15 : isMobile ? 1.35 : 1.75,
    shadowMapSize: isLowEnd ? 512 : isMobile ? 1024 : 2048,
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
