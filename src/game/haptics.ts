/**
 * Mobile Haptic Feedback Manager using Navigator.vibrate API
 * Safely guards against unsupported environments or user preferences.
 */

class HapticsManager {
  private enabled: boolean = true;

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'vibrate' in navigator;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled && this.isSupported();
  }

  private lastVibrateAt = 0;

  private vibrate(pattern: number | number[], minIntervalMs: number = 40) {
    if (!this.enabled || !this.isSupported()) return;
    const now = performance.now();
    if (now - this.lastVibrateAt < minIntervalMs) return;
    this.lastVibrateAt = now;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Safe fallback
    }
  }

  /**
   * Heavy impact shock when hitting an obstacle or barrier
   */
  public impact() {
    this.vibrate([60, 30, 75], 90);
  }

  /**
   * Ascending haptic pulse as combo multiplier increases
   */
  public combo(level: number) {
    if (level >= 5) {
      this.vibrate([35, 30, 45, 30, 70], 100);
    } else if (level >= 3) {
      this.vibrate([35, 25, 45], 80);
    } else {
      this.vibrate(30, 70);
    }
  }

  /**
   * Rescuing a buried car or snowman
   */
  public unbury() {
    this.vibrate([45, 35, 60], 80);
  }

  /**
   * Urgent double pulse for severe blizzard warning
   */
  public blizzardAlert() {
    this.vibrate([110, 50, 110], 150);
  }

  /**
   * Quick tactile tick for turbo boost
   */
  public boost() {
    this.vibrate(22, 80);
  }

  /**
   * Rapid jittery buzzing for ice patch slip / loss of tire traction
   */
  public skid() {
    this.vibrate([20, 18, 20, 18, 25], 150);
  }

  /**
   * Heavy jarring double-buzz when an environmental obstacle shatters combo streak
   */
  public obstacleStreakBreak() {
    this.vibrate([85, 35, 115], 120);
  }

  /**
   * Celebratory flourish when completing a daily challenge or contract
   */
  public challengeComplete() {
    this.vibrate([50, 40, 60, 40, 90], 150);
  }

  // --- ADVENTURE & COMBAT HAPTICS ---

  public meleeHit(heavy: boolean = false) {
    this.vibrate(heavy ? [45, 20, 65] : 36, 55);
  }

  public frostburst() {
    this.vibrate([55, 25, 85], 120);
  }

  public dodge() {
    this.vibrate(24, 70);
  }

  public rescue() {
    this.vibrate([35, 30, 45, 30, 80], 120);
  }

  public playerHurt() {
    this.vibrate([70, 30, 90], 140);
  }

  public bossPhase() {
    this.vibrate([90, 40, 120], 200);
  }

  public bossDefeat() {
    this.vibrate([80, 40, 100, 40, 140], 200);
  }
}

export const haptics = new HapticsManager();
