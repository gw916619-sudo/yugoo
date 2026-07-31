// 粒子特效系统（对象池）

import type { Particle } from "./types";
import { THEME } from "./config";

const MAX_PARTICLES = 300;

export class ParticleSystem {
  pool: Particle[] = [];

  emit(opts: {
    x: number;
    y: number;
    count: number;
    color?: string;
    colors?: string[];
    speed?: number;
    life?: number;
    size?: number;
    gravity?: number;
    spread?: number;
  }): void {
    const { x, y, count, speed = 200, life = 0.8, size = 6, gravity = 300, spread = Math.PI * 2 } = opts;
    const colors = opts.colors ?? [opts.color ?? THEME.highlight];
    for (let i = 0; i < count; i++) {
      if (this.pool.length >= MAX_PARTICLES) {
        // 复用最早的粒子
        const old = this.pool.shift()!;
        this.resetParticle(old, x, y, colors, speed, life, size, gravity, spread);
        this.pool.push(old);
      } else {
        const p = this.newParticle(x, y, colors, speed, life, size, gravity, spread);
        this.pool.push(p);
      }
    }
  }

  private resetParticle(
    p: Particle,
    x: number,
    y: number,
    colors: string[],
    speed: number,
    life: number,
    size: number,
    gravity: number,
    spread: number,
  ): void {
    const angle = Math.random() * spread - spread / 2 - Math.PI / 2;
    const s = speed * (0.5 + Math.random() * 0.8);
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * s;
    p.vy = Math.sin(angle) * s;
    p.life = life;
    p.maxLife = life;
    p.size = size * (0.6 + Math.random() * 0.8);
    p.color = colors[Math.floor(Math.random() * colors.length)];
    p.gravity = gravity;
    p.alpha = 1;
    p.rotation = Math.random() * Math.PI * 2;
    p.rotationSpeed = (Math.random() - 0.5) * 10;
  }

  private newParticle(
    x: number,
    y: number,
    colors: string[],
    speed: number,
    life: number,
    size: number,
    gravity: number,
    spread: number,
  ): Particle {
    const angle = Math.random() * spread - spread / 2 - Math.PI / 2;
    const s = speed * (0.5 + Math.random() * 0.8);
    return {
      x,
      y,
      vx: Math.cos(angle) * s,
      vy: Math.sin(angle) * s,
      life,
      maxLife: life,
      size: size * (0.6 + Math.random() * 0.8),
      color: colors[Math.floor(Math.random() * colors.length)],
      gravity,
      alpha: 1,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 10,
    };
  }

  update(dt: number): void {
    for (let i = this.pool.length - 1; i >= 0; i--) {
      const p = this.pool[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.pool.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.rotationSpeed * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.pool) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      // 星形
      ctx.beginPath();
      const spikes = 5;
      const outer = p.size;
      const inner = p.size * 0.45;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = (i * Math.PI) / spikes;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  clear(): void {
    this.pool = [];
  }
}
