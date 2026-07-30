// 游戏实体类

import {
  CELL_WIDTH, CELL_HEIGHT, TOP_BAR_HEIGHT, GRID_COLS, GRID_ROWS,
  COLORS,
  PLANT_DEFS, ZOMBIE_DEFS,
  PEA_SPEED, PEA_DAMAGE, ICE_PEA_DAMAGE, SLOW_FACTOR, SLOW_DURATION,
  PEASHOOTER_INTERVAL,
  SUNFLOWER_SUN_INTERVAL, SUN_VALUE,
  CHERRY_DAMAGE, CHERRY_RADIUS_CELLS,
} from "./config";

export class Entity {
  x = 0;
  y = 0;
  width = 0;
  height = 0;
  hp = 100;
  maxHp = 100;
  alive = true;
  age = 0;
  flashTimer = 0;

  get cx() { return this.x + this.width / 2; }
  get cy() { return this.y + this.height / 2; }

  update(_dt: number) {}

  takeDamage(amount: number) {
    this.hp -= amount;
    this.flashTimer = 0.1;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
    }
  }

  tickFlash(dt: number) {
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
  }
}

// ========= 植物 =========
export class Plant extends Entity {
  type: string;
  row: number;
  col: number;
  attackTimer = 0;
  sunTimer = 0;
  exploded = false;
  animBob = 0;
  hpScale = 1;

  constructor(type: string, row: number, col: number, hpScale = 1) {
    super();
    this.type = type;
    this.row = row;
    this.col = col;
    this.hpScale = hpScale;
    const def = PLANT_DEFS[type];
    this.hp = def.hp * hpScale;
    this.maxHp = this.hp;
    this.width = CELL_WIDTH * 0.9;
    this.height = CELL_HEIGHT * 0.9;
    this.x = col * CELL_WIDTH + (CELL_WIDTH - this.width) / 2;
    this.y = TOP_BAR_HEIGHT + row * CELL_HEIGHT + (CELL_HEIGHT - this.height) / 2;
    this.sunTimer = SUNFLOWER_SUN_INTERVAL * 0.5; // 首次较快
  }

  update(dt: number, game: GameLike) {
    this.age += dt;
    this.animBob += dt;
    this.tickFlash(dt);

    const def = PLANT_DEFS[this.type];
    if (this.type === "sunflower") {
      this.sunTimer += dt;
      if (this.sunTimer >= SUNFLOWER_SUN_INTERVAL) {
        this.sunTimer = 0;
        game.spawnSun(this.cx, this.cy, SUN_VALUE, "plant");
      }
    } else if (this.type === "peashooter" || this.type === "icepea") {
      // 仅当同行有僵尸时才攻击
      if (game.hasZombieInRow(this.row, this.x)) {
        this.attackTimer += dt;
        if (this.attackTimer >= PEASHOOTER_INTERVAL) {
          this.attackTimer = 0;
          const isIce = this.type === "icepea";
          game.spawnProjectile(
            this.x + this.width,
            this.cy - 4,
            this.row,
            isIce ? ICE_PEA_DAMAGE : PEA_DAMAGE,
            isIce ? "ice" : "normal",
          );
        }
      }
    } else if (this.type === "cherrybomb") {
      if (!this.exploded && this.age > 0.8) {
        this.exploded = true;
        game.explode(this.row, this.col, CHERRY_DAMAGE);
        this.alive = false;
      }
    }
    // wallnut 不主动攻击
  }
}

// ========= 僵尸 =========
export class Zombie extends Entity {
  type: string;
  row: number;
  speed: number;
  baseSpeed: number;
  damage: number;
  eating = false;
  targetPlant: Plant | null = null;
  slowTimer = 0;
  animWalk = 0;
  hpScale = 1;

  constructor(type: string, row: number, hpScale = 1) {
    super();
    this.type = type;
    this.row = row;
    this.hpScale = hpScale;
    const def = ZOMBIE_DEFS[type];
    this.hp = def.hp * hpScale;
    this.maxHp = this.hp;
    this.speed = def.speed;
    this.baseSpeed = def.speed;
    this.damage = def.damage;
    this.width = CELL_WIDTH * 0.6;
    this.height = CELL_HEIGHT * 0.9;
    this.x = GRID_COLS * CELL_WIDTH + 40 + Math.random() * 60;
    this.y = TOP_BAR_HEIGHT + row * CELL_HEIGHT + (CELL_HEIGHT - this.height) / 2;
  }

  update(dt: number, game: GameLike) {
    this.age += dt;
    this.animWalk += dt;
    this.tickFlash(dt);

    // 减速处理
    if (this.slowTimer > 0) {
      this.slowTimer -= dt;
      this.speed = this.baseSpeed * SLOW_FACTOR;
    } else {
      this.speed = this.baseSpeed;
    }

    if (this.eating && this.targetPlant && this.targetPlant.alive) {
      this.targetPlant.takeDamage(this.damage * dt);
      if (!this.targetPlant.alive) {
        this.eating = false;
        this.targetPlant = null;
      }
      return;
    }
    this.eating = false;
    this.targetPlant = null;

    // 检查前方植物
    const plant = game.getPlantAtZombie(this);
    if (plant) {
      this.eating = true;
      this.targetPlant = plant;
      return;
    }

    this.x -= this.speed * dt;
    if (this.x < -20) {
      // 已经走过头，但只有越过左侧才算输
    }
  }

  applySlow(duration = SLOW_DURATION) {
    this.slowTimer = Math.max(this.slowTimer, duration);
  }
}

// ========= 子弹 =========
export class Projectile extends Entity {
  row: number;
  damage: number;
  kind: "normal" | "ice";

  constructor(x: number, y: number, row: number, damage: number, kind: "normal" | "ice") {
    super();
    this.x = x;
    this.y = y;
    this.row = row;
    this.damage = damage;
    this.kind = kind;
    this.width = 16;
    this.height = 16;
    this.hp = 1;
    this.maxHp = 1;
  }

  update(dt: number) {
    this.x += PEA_SPEED * dt;
    this.age += dt;
    if (this.x > GRID_COLS * CELL_WIDTH + 40) this.alive = false;
  }
}

// ========= 阳光 =========
export class Sun extends Entity {
  value: number;
  source: "sky" | "plant";
  lifetime: number;
  targetY: number;
  falling = true;
  collected = false;
  fadeTimer = 0;

  constructor(x: number, y: number, targetY: number, value: number, source: "sky" | "plant", lifetime: number) {
    super();
    this.x = x;
    this.y = y;
    this.targetY = targetY;
    this.value = value;
    this.source = source;
    this.lifetime = lifetime;
    this.width = 44;
    this.height = 44;
    this.hp = 1;
    this.maxHp = 1;
  }

  update(dt: number) {
    this.age += dt;
    this.tickFlash(dt);
    if (this.collected) {
      this.fadeTimer += dt;
      // 飞向顶部阳光计数器
      const tx = 80;
      const ty = 40;
      const dx = tx - this.x;
      const dy = ty - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const speed = 600;
      if (dist < 10) {
        this.alive = false;
      } else {
        this.x += (dx / dist) * speed * dt;
        this.y += (dy / dist) * speed * dt;
      }
      return;
    }

    if (this.falling && this.source === "sky" && this.y < this.targetY) {
      this.y += 40 * dt;
      if (this.y >= this.targetY) this.y = this.targetY;
      else return;
    }
    this.falling = false;

    if (this.age > this.lifetime - 1) {
      // 渐隐
      if (this.age >= this.lifetime) this.alive = false;
    }
  }

  get opacity() {
    if (this.age > this.lifetime - 1) {
      return Math.max(0, this.lifetime - this.age);
    }
    return 1;
  }
}

// ========= 粒子 =========
export class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  alive = true;

  constructor(x: number, y: number, color: string, speed = 100, life = 0.8, size = 3) {
    this.x = x;
    this.y = y;
    const a = Math.random() * Math.PI * 2;
    this.vx = Math.cos(a) * speed * (0.5 + Math.random());
    this.vy = Math.sin(a) * speed * (0.5 + Math.random());
    this.color = color;
    this.maxLife = life;
    this.life = life;
    this.size = size;
  }

  update(dt: number) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 200 * dt;
    this.life -= dt;
    if (this.life <= 0) this.alive = false;
  }

  render(ctx: CanvasRenderingContext2D) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// ========= 游戏接口（用于解耦） =========
export interface GameLike {
  hasZombieInRow(row: number, minX: number): boolean;
  spawnSun(x: number, y: number, value: number, source: "sky" | "plant"): void;
  spawnProjectile(x: number, y: number, row: number, damage: number, kind: "normal" | "ice"): void;
  explode(row: number, col: number, damage: number): void;
  getPlantAtZombie(z: Zombie): Plant | null;
}

// 绘制辅助
export function drawPlant(ctx: CanvasRenderingContext2D, p: Plant) {
  const def = PLANT_DEFS[p.type];
  const bob = Math.sin(p.animBob * 2) * 2;
  ctx.save();
  ctx.translate(p.cx, p.cy + bob);

  // 受击闪白
  if (p.flashTimer > 0) {
    ctx.globalAlpha = 0.6;
  }

  if (p.type === "sunflower") {
    // 花心
    ctx.fillStyle = "#5D4037";
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    // 花瓣
    ctx.fillStyle = "#FFD54F";
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + p.animBob * 0.5;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(20, 0, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // 笑脸
    ctx.fillStyle = "#263238";
    ctx.beginPath(); ctx.arc(-4, -2, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -2, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 3, 5, 0, Math.PI);
    ctx.stroke();
  } else if (p.type === "peashooter" || p.type === "icepea") {
    const isIce = p.type === "icepea";
    // 茎
    ctx.fillStyle = "#388E3C";
    ctx.fillRect(-5, 10, 10, 20);
    // 头
    ctx.fillStyle = isIce ? "#4FC3F7" : "#66BB6A";
    ctx.beginPath();
    ctx.arc(0, -2, 22, 0, Math.PI * 2);
    ctx.fill();
    // 描边（卡通感）
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 2;
    ctx.stroke();
    // 炮管
    ctx.fillStyle = isIce ? "#0288D1" : "#43A047";
    ctx.fillRect(8, -12, 24, 14);
    ctx.strokeStyle = "#263238";
    ctx.strokeRect(8, -12, 24, 14);
    // 炮口
    ctx.fillStyle = "#263238";
    ctx.beginPath();
    ctx.arc(20, -5, 3, 0, Math.PI * 2);
    ctx.fill();
    // 眼睛（卡通大眼）
    ctx.fillStyle = "#FFF";
    ctx.beginPath(); ctx.arc(-5, -8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#263238";
    ctx.beginPath(); ctx.arc(-3, -7, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -7, 3, 0, Math.PI * 2); ctx.fill();
    // 腮红
    ctx.fillStyle = "rgba(244, 143, 177, 0.6)";
    ctx.beginPath(); ctx.arc(-10, 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, 2, 4, 0, Math.PI * 2); ctx.fill();
    if (isIce) {
      // 冰霜装饰
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = i * 1.2 + p.animBob;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8 - 2);
        ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16 - 2);
        ctx.stroke();
      }
    }
  } else if (p.type === "wallnut") {
    // 坚果主体
    const hpRatio = p.hp / p.maxHp;
    ctx.fillStyle = "#D7CCC8";
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5D4037";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // 坚果纹理
    ctx.fillStyle = "#BCAAA4";
    ctx.beginPath();
    ctx.ellipse(-6, -8, 8, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, 6, 6, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // 裂纹
    ctx.strokeStyle = "#795548";
    ctx.lineWidth = 2;
    if (hpRatio < 0.66) {
      ctx.beginPath();
      ctx.moveTo(-10, -10); ctx.lineTo(-4, 0); ctx.lineTo(-12, 8);
      ctx.stroke();
    }
    if (hpRatio < 0.33) {
      ctx.beginPath();
      ctx.moveTo(8, -14); ctx.lineTo(14, -2); ctx.lineTo(6, 10);
      ctx.stroke();
    }
    // 卡通脸
    ctx.fillStyle = "#263238";
    ctx.beginPath(); ctx.arc(-7, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFF";
    ctx.beginPath(); ctx.arc(-8, -5, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -5, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 5, 5, 0, Math.PI);
    ctx.stroke();
    // 腮红
    ctx.fillStyle = "rgba(244, 143, 177, 0.5)";
    ctx.beginPath(); ctx.arc(-12, 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, 2, 4, 0, Math.PI * 2); ctx.fill();
  } else if (p.type === "cherrybomb") {
    // 茎
    ctx.strokeStyle = "#388E3C";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(-5, -30, 4, -36);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(5, -30, -4, -36);
    ctx.stroke();
    // 樱桃（带描边）
    ctx.fillStyle = "#EF5350";
    ctx.beginPath();
    ctx.arc(-12, 6, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#B71C1C";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 6, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 高光
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.beginPath(); ctx.arc(-16, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, 0, 5, 0, Math.PI * 2); ctx.fill();
    // 愤怒表情（卡通）
    ctx.fillStyle = "#263238";
    ctx.beginPath(); ctx.arc(-14, 4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-8, 4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, 4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, 4, 3, 0, Math.PI * 2); ctx.fill();
    // 眉毛
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-18, -2); ctx.lineTo(-8, 0);
    ctx.moveTo(8, 0); ctx.lineTo(18, -2);
    ctx.stroke();
    // 嘴巴
    ctx.fillStyle = "#263238";
    ctx.beginPath();
    ctx.arc(0, 14, 6, 0, Math.PI);
    ctx.fill();
  }

  ctx.restore();
}

export function drawZombie(ctx: CanvasRenderingContext2D, z: Zombie) {
  const def = ZOMBIE_DEFS[z.type];
  ctx.save();
  ctx.translate(z.cx, z.cy);

  // 走路抖动
  const sway = z.eating ? Math.sin(z.animWalk * 15) * 2 : Math.sin(z.animWalk * 5) * 1.5;

  if (z.flashTimer > 0) {
    ctx.globalAlpha = 0.7;
  }

  // 减速蓝晕
  if (z.slowTimer > 0) {
    ctx.fillStyle = "rgba(79, 195, 247, 0.3)";
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(sway, 0);

  // 阴影（卡通感）
  ctx.fillStyle = "rgba(0,0,0,0.1)";
  ctx.beginPath();
  ctx.ellipse(0, 46, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 腿
  const legSwing = Math.sin(z.animWalk * 8) * (z.eating ? 0 : 5);
  ctx.fillStyle = "#5D4037";
  ctx.fillRect(-12, 30, 10, 18 + legSwing);
  ctx.fillRect(2, 30, 10, 18 - legSwing);
  // 鞋底
  ctx.fillStyle = "#3E2723";
  ctx.fillRect(-14, 46 + legSwing, 12, 4);
  ctx.fillRect(0, 46 - legSwing, 12, 4);

  // 身体
  ctx.fillStyle = def.color;
  ctx.fillRect(-16, -5, 32, 38);
  ctx.strokeStyle = "#263238";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-16, -5, 32, 38);
  // 领带
  ctx.fillStyle = "#EF5350";
  ctx.beginPath();
  ctx.moveTo(-2, -5); ctx.lineTo(2, -5); ctx.lineTo(0, 8);
  ctx.closePath();
  ctx.fill();

  // 手臂
  ctx.fillStyle = "#8D9D6D";
  ctx.fillRect(-24, 0, 10, 22);
  ctx.fillRect(14, 0, 10, 22);
  if (z.eating) {
    ctx.fillRect(-28, -2, 14, 10);
    ctx.fillRect(14, -2, 14, 10);
  }

  // 头
  ctx.fillStyle = "#A5B085";
  ctx.beginPath();
  ctx.arc(0, -18, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#263238";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 帽子
  if (z.type === "cone") {
    ctx.fillStyle = "#FF7043";
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(16, -24);
    ctx.lineTo(0, -52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#BF360C";
    ctx.lineWidth = 2;
    ctx.stroke();
    // 交通锥条纹
    ctx.strokeStyle = "#FFF";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -30); ctx.lineTo(10, -30);
    ctx.moveTo(-5, -38); ctx.lineTo(5, -38);
    ctx.stroke();
  } else if (z.type === "bucket") {
    ctx.fillStyle = "#90A4AE";
    ctx.fillRect(-16, -42, 32, 22);
    ctx.strokeStyle = "#37474F";
    ctx.lineWidth = 2;
    ctx.strokeRect(-16, -42, 32, 22);
    // 铁桶把
    ctx.strokeStyle = "#37474F";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -44, 12, Math.PI, 0);
    ctx.stroke();
    // 铆钉
    ctx.fillStyle = "#546E7A";
    ctx.beginPath(); ctx.arc(-10, -32, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, -32, 2, 0, Math.PI * 2); ctx.fill();
  }

  // 眼睛（卡通大眼）
  ctx.fillStyle = "#FFF";
  ctx.beginPath(); ctx.arc(-6, -20, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -20, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#263238";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#B71C1C";
  ctx.beginPath(); ctx.arc(-5, -19, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(7, -19, 2.5, 0, Math.PI * 2); ctx.fill();

  // 嘴巴
  ctx.fillStyle = "#4A148C";
  ctx.fillRect(-5, -12, 10, 4);
  ctx.fillStyle = "#FFF";
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(-5 + i * 2.5, -12, 1, 2);
  }

  ctx.restore();

  // 血条（卡通风格）
  if (z.hp < z.maxHp) {
    const w = 44;
    const bx = z.cx - w / 2;
    const by = z.y - 10;
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    roundRectHP(ctx, bx, by, w, 6, 3);
    ctx.fillStyle = "#EF5350";
    const filled = Math.max(6, w * (z.hp / z.maxHp));
    roundRectHP(ctx, bx, by, filled, 6, 3);
  }
}

function roundRectHP(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

export function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile) {
  ctx.save();
  if (p.kind === "ice") {
    ctx.fillStyle = "#4FC3F7";
    ctx.strokeStyle = "#0277BD";
    ctx.shadowColor = "#81D4FA";
  } else {
    ctx.fillStyle = "#66BB6A";
    ctx.strokeStyle = "#2E7D32";
    ctx.shadowColor = "#AED581";
  }
  ctx.shadowBlur = 8;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x + p.width / 2, p.y + p.height / 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // 高光
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.arc(p.x + p.width / 2 - 3, p.y + p.height / 2 - 3, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSun(ctx: CanvasRenderingContext2D, s: Sun) {
  ctx.save();
  ctx.globalAlpha = s.opacity;
  ctx.translate(s.x + s.width / 2, s.y + s.height / 2);

  // 光芒（更柔和）
  ctx.strokeStyle = "#FFB300";
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + s.age * 0.5;
    const pulse = 1 + Math.sin(s.age * 4 + i) * 0.15;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 16 * pulse, Math.sin(a) * 16 * pulse);
    ctx.lineTo(Math.cos(a) * 22 * pulse, Math.sin(a) * 22 * pulse);
    ctx.stroke();
  }

  // 核心（带描边）
  ctx.fillStyle = "#FFD54F";
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#F9A825";
  ctx.lineWidth = 2;
  ctx.stroke();
  // 高光
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.beginPath();
  ctx.arc(-4, -4, 5, 0, Math.PI * 2);
  ctx.fill();
  // 笑脸
  ctx.fillStyle = "#F57F17";
  ctx.beginPath(); ctx.arc(-4, -2, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -2, 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#F57F17";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 2, 4, 0, Math.PI);
  ctx.stroke();

  ctx.restore();
}

