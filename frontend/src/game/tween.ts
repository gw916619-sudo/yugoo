// 补间动画系统

import type { Tween } from "./types";

// 缓动函数集合
export const Ease = {
  linear: (t: number) => t,
  inQuad: (t: number) => t * t,
  outQuad: (t: number) => t * (2 - t),
  inOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  outCubic: (t: number) => (--t) * t * t + 1,
  inOutCubic: (t: number) =>
    t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  outBack: (t: number) => {
    const s = 1.70158;
    return (t -= 1) * t * ((s + 1) * t + s) + 1;
  },
  outElastic: (t: number) => {
    if (t === 0 || t === 1) return t;
    const p = 0.3;
    const s = p / 4;
    return Math.pow(2, -10 * t) * Math.sin(((t - s) * (2 * Math.PI)) / p) + 1;
  },
  bounce: (t: number) => {
    if (t < 1 / 2.75) return 7.5625 * t * t;
    if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
  },
};

export class TweenManager {
  private tweens: Tween[] = [];

  add(opts: {
    target: any;
    props: Record<string, number>;
    duration: number;
    easing?: (t: number) => number;
    onUpdate?: () => void;
    onComplete?: () => void;
  }): Tween {
    const tween: Tween = {
      target: opts.target,
      props: Object.entries(opts.props).map(([key, to]) => ({
        key,
        from: opts.target[key] ?? 0,
        to,
      })),
      duration: opts.duration,
      elapsed: 0,
      easing: opts.easing ?? Ease.outQuad,
      onUpdate: opts.onUpdate,
      onComplete: opts.onComplete,
      done: false,
    };
    this.tweens.push(tween);
    return tween;
  }

  update(dt: number): boolean {
    let anyActive = false;
    for (const t of this.tweens) {
      if (t.done) continue;
      anyActive = true;
      t.elapsed += dt;
      const progress = Math.min(1, t.elapsed / t.duration);
      const eased = t.easing(progress);
      for (const p of t.props) {
        t.target[p.key] = p.from + (p.to - p.from) * eased;
      }
      t.onUpdate?.();
      if (progress >= 1) {
        t.done = true;
        t.onComplete?.();
      }
    }
    // 清理已完成的
    if (!anyActive || this.tweens.every((t) => t.done)) {
      this.tweens = [];
      return false;
    }
    this.tweens = this.tweens.filter((t) => !t.done);
    return this.tweens.length > 0;
  }

  clear(): void {
    this.tweens = [];
  }

  isRunning(): boolean {
    return this.tweens.some((t) => !t.done);
  }

  count(): number {
    return this.tweens.filter((t) => !t.done).length;
  }
}
