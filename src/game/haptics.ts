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

  private vibrate(pattern: number | number[]) {
    if (!this.enabled || !this.isSupported()) return;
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
    this.vibrate([60, 30, 75]);
  }

  /**
   * Ascending haptic pulse as combo multiplier increases
   */
  public combo(level: number) {
    if (level >= 5) {
      // MAX COMBO triple buzz
      this.vibrate([35, 30, 45, 30, 70]);
    } else if (level >= 3) {
      this.vibrate([35, 25, 45]);
    } else {
      this.vibrate(30);
    }
  }

  /**
   * Rescuing a buried car or snowman
   */
  public unbury() {
    this.vibrate([45, 35, 60]);
  }

  /**
   * Urgent double pulse for severe blizzard warning
   */
  public blizzardAlert() {
    this.vibrate([110, 50, 110]);
  }

  /**
   * Quick tactile tick for turbo boost
   */
  public boost() {
    this.vibrate(22);
  }

  /**
   * Rapid jittery buzzing for ice patch slip / loss of tire traction
   */
  public skid() {
    this.vibrate([20, 18, 20, 18, 25]);
  }

  /**
   * Heavy jarring double-buzz when an environmental obstacle shatters combo streak
   */
  public obstacleStreakBreak() {
    this.vibrate([85, 35, 115]);
  }

  /**
   * Celebratory flourish when completing a daily challenge or contract
   */
  public challengeComplete() {
    this.vibrate([50, 40, 60, 40, 90]);
  }
}

export const haptics = new HapticsManager();
