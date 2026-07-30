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
    ctx.fillStyle = "#6D4C41";
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    // 花瓣
    ctx.fillStyle = def.color;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + p.animBob * 0.5;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(18, 0, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // 笑脸
    ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.arc(-4, -2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 2, 4, 0, Math.PI);
    ctx.stroke();
  } else if (p.type === "peashooter" || p.type === "icepea") {
    const isIce = p.type === "icepea";
    // 茎
    ctx.fillStyle = "#2E7D32";
    ctx.fillRect(-4, 10, 8, 20);
    // 头
    ctx.fillStyle = isIce ? def.color : "#66BB6A";
    ctx.beginPath();
    ctx.arc(0, -2, 20, 0, Math.PI * 2);
    ctx.fill();
    // 炮管
    ctx.fillStyle = isIce ? "#0288D1" : "#388E3C";
    ctx.fillRect(8, -10, 22, 12);
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(18, -10, 2, 0, Math.PI * 2);
    ctx.fill();
    // 眼睛
    ctx.fillStyle = "#FFF";
    ctx.beginPath(); ctx.arc(-4, -6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.arc(-3, -5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -5, 2.5, 0, Math.PI * 2); ctx.fill();
    if (isIce) {
      // 冰霜装饰
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const a = i * 1.2 + p.animBob;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8 - 2);
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14 - 2);
        ctx.stroke();
      }
    }
  } else if (p.type === "wallnut") {
    // 坚果主体
    const hpRatio = p.hp / p.maxHp;
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // 裂纹
    ctx.strokeStyle = "#3E2723";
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
    // 脸
    ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.arc(-6, -4, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -4, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 4, 4, 0, Math.PI);
    ctx.stroke();
  } else if (p.type === "cherrybomb") {
    // 樱桃
    ctx.fillStyle = "#2E7D32";
    ctx.fillRect(-2, -24, 4, 10);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(-10, 6, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, 6, 16, 0, Math.PI * 2);
    ctx.fill();
    // 高光
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.beginPath(); ctx.arc(-14, 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, 2, 4, 0, Math.PI * 2); ctx.fill();
    // 愤怒表情
    ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.arc(-12, 4, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-6, 4, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, 4, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, 4, 2, 0, Math.PI * 2); ctx.fill();
    // 眉毛
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.lineTo(-8, 2);
    ctx.moveTo(6, 2); ctx.lineTo(18, 0);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawZombie(ctx: CanvasRenderingContext2D, z: Zombie) {
  const def = ZOMBIE_DEFS[z.type];
  ctx.save();
  ctx.translate(z.cx, z.cy);

  // 走路抖动
  const sway = z.eating ? Math.sin(z.animWalk * 15) * 2 : Math.sin(z.animWalk * 5) * 1;

  if (z.flashTimer > 0) {
    ctx.globalAlpha = 0.7;
  }

  // 减速蓝晕
  if (z.slowTimer > 0) {
    ctx.fillStyle = "rgba(79, 195, 247, 0.25)";
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(sway, 0);

  // 身体
  ctx.fillStyle = def.color;
  ctx.fillRect(-14, -5, 28, 36);

  // 手臂
  ctx.fillStyle = "#7D8D5D";
  ctx.fillRect(-22, 0, 8, 20);
  ctx.fillRect(14, 0, 8, 20);
  if (z.eating) {
    // 手臂前伸
    ctx.fillRect(-26, -2, 12, 8);
    ctx.fillRect(14, -2, 12, 8);
  }

  // 腿
  ctx.fillStyle = "#5D4037";
  const legSwing = Math.sin(z.animWalk * 8) * (z.eating ? 0 : 4);
  ctx.fillRect(-12, 30, 8, 16 + legSwing);
  ctx.fillRect(4, 30, 8, 16 - legSwing);

  // 头
  ctx.fillStyle = "#A5B085";
  ctx.beginPath();
  ctx.arc(0, -16, 16, 0, Math.PI * 2);
  ctx.fill();

  // 帽子
  if (z.type === "cone") {
    ctx.fillStyle = def.hatColor!;
    ctx.beginPath();
    ctx.moveTo(-14, -22);
    ctx.lineTo(14, -22);
    ctx.lineTo(0, -46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#BF360C";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (z.type === "bucket") {
    ctx.fillStyle = def.hatColor!;
    ctx.fillRect(-14, -38, 28, 20);
    ctx.strokeStyle = "#37474F";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-14, -38, 28, 20);
    // 铁桶把
    ctx.strokeStyle = "#37474F";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -40, 10, Math.PI, 0);
    ctx.stroke();
  }

  // 眼睛
  ctx.fillStyle = "#FFF";
  ctx.beginPath(); ctx.arc(-5, -18, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(5, -18, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#B71C1C";
  ctx.beginPath(); ctx.arc(-5, -18, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(5, -18, 1.5, 0, Math.PI * 2); ctx.fill();

  // 嘴巴
  ctx.fillStyle = "#4A148C";
  ctx.fillRect(-4, -10, 8, 3);
  ctx.fillStyle = "#FFF";
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(-4 + i * 3, -10, 1, 2);
  }

  ctx.restore();

  // 血条
  if (z.hp < z.maxHp) {
    const w = 40;
    const bx = z.cx - w / 2;
    const by = z.y - 6;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(bx, by, w, 4);
    ctx.fillStyle = COLORS.primaryLight;
    ctx.fillRect(bx, by, w * (z.hp / z.maxHp), 4);
  }
}

export function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile) {
  ctx.save();
  if (p.kind === "ice") {
    ctx.fillStyle = "#4FC3F7";
    ctx.shadowColor = "#81D4FA";
    ctx.shadowBlur = 8;
  } else {
    ctx.fillStyle = "#66BB6A";
    ctx.shadowColor = "#AED581";
    ctx.shadowBlur = 6;
  }
  ctx.beginPath();
  ctx.arc(p.x + p.width / 2, p.y + p.height / 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSun(ctx: CanvasRenderingContext2D, s: Sun) {
  ctx.save();
  ctx.globalAlpha = s.opacity;
  ctx.translate(s.x + s.width / 2, s.y + s.height / 2);

  // 光晕
  const pulse = 1 + Math.sin(s.age * 4) * 0.1;
  const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 24 * pulse);
  grad.addColorStop(0, "rgba(255, 235, 59, 0.9)");
  grad.addColorStop(0.5, "rgba(255, 193, 7, 0.5)");
  grad.addColorStop(1, "rgba(255, 152, 0, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 24 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // 光芒
  ctx.strokeStyle = "#FDD835";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + s.age * 0.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
    ctx.stroke();
  }

  // 核心
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.goldDark;
  ctx.font = "bold 12px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(s.value), 0, 1);

  ctx.restore();
}

