// 游戏主引擎

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, TOP_BAR_HEIGHT,
  GRID_COLS, GRID_ROWS, CELL_WIDTH, CELL_HEIGHT,
  INITIAL_SUN, SKY_SUN_INTERVAL, SKY_SUN_VALUE, SKY_SUN_LIFETIME,
  COLORS, PLANT_DEFS, PLANT_ORDER,
  ZOMBIE_DEFS, LEVELS, endlessWaveConfig, ENDLESS_HP_SCALE_PER_WAVE,
  CHERRY_RADIUS_CELLS, SLOW_DURATION,
  type LevelDef, type WaveDef,
} from "./config";
import {
  Plant, Zombie, Projectile, Sun, Particle,
} from "./entities";

export type Scene = "menu" | "levelselect" | "playing" | "victory" | "gameover" | "help";

export interface GameSettings {
  speed: number; // 1 or 2
}

export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  scene: Scene = "menu";
  settings: GameSettings = { speed: 1 };

  // 关卡状态
  currentLevel: LevelDef | null = null;
  isEndless = false;
  endlessWaveIndex = 0;
  hpScale = 1;

  // 实体
  plants: Plant[] = [];
  zombies: Zombie[] = [];
  projectiles: Projectile[] = [];
  suns: Sun[] = [];
  particles: Particle[] = [];

  // 阳光
  sun = INITIAL_SUN;

  // 种植 UI
  selectedPlantType: string | null = null;
  plantCooldowns: Record<string, number> = {};
  mouse = { x: 0, y: 0 };
  hoverCell: { row: number; col: number } | null = null;
  shovelMode = false;

  // 波次
  currentWaveIndex = 0;
  waveTimer = 0;
  wavePendingZombies: Array<{ type: string; row: number; spawnTimer: number }> = [];
  allWavesSpawned = false;
  totalWaves = 0;

  // 天空阳光
  skySunTimer = SKY_SUN_INTERVAL * 0.5;

  // 游戏结果
  resultMessage = "";

  // 关卡解锁进度（localStorage）
  unlockedLevel = 1;

  // 菜单动画
  menuTime = 0;

  // 暂停
  paused = false;

  // 爆炸闪光
  flashTimer = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    this.loadProgress();
  }

  loadProgress() {
    try {
      const v = localStorage.getItem("pvz_unlocked");
      if (v) this.unlockedLevel = parseInt(v, 10) || 1;
    } catch { /* ignore */ }
  }

  saveProgress() {
    try {
      localStorage.setItem("pvz_unlocked", String(this.unlockedLevel));
    } catch { /* ignore */ }
  }

  // ========= 场景切换 =========
  gotoMenu() {
    this.scene = "menu";
    this.cleanup();
  }
  gotoLevelSelect() { this.scene = "levelselect"; }
  gotoHelp() { this.scene = "help"; }

  startLevel(levelId: number) {
    const def = LEVELS.find((l) => l.id === levelId);
    if (!def) return;
    this.currentLevel = def;
    this.isEndless = false;
    this.resetMatch(def.initialSun);
    this.totalWaves = def.waves.length;
    this.scene = "playing";
  }

  startEndless() {
    // 使用最高难度植物池
    this.currentLevel = {
      id: 999,
      name: "无尽模式",
      desc: "无限波次，看你能撑多久",
      initialSun: 200,
      availablePlants: [...PLANT_ORDER],
      waves: [],
    };
    this.isEndless = true;
    this.endlessWaveIndex = 0;
    this.hpScale = 1;
    this.resetMatch(200);
    this.totalWaves = 0;
    this.scene = "playing";
    this.prepareNextEndlessWave();
  }

  resetMatch(initialSun: number) {
    this.plants = [];
    this.zombies = [];
    this.projectiles = [];
    this.suns = [];
    this.particles = [];
    this.sun = initialSun;
    this.selectedPlantType = null;
    this.plantCooldowns = {};
    this.shovelMode = false;
    this.currentWaveIndex = 0;
    this.waveTimer = 3; // 给玩家 3 秒准备
    this.wavePendingZombies = [];
    this.allWavesSpawned = false;
    this.skySunTimer = SKY_SUN_INTERVAL * 0.5;
    this.paused = false;
    this.flashTimer = 0;
  }

  prepareNextEndlessWave() {
    const wave = endlessWaveConfig(this.endlessWaveIndex);
    this.totalWaves = this.endlessWaveIndex + 1;
    this.enqueueWave(wave);
    this.endlessWaveIndex += 1;
    this.hpScale = 1 + this.endlessWaveIndex * ENDLESS_HP_SCALE_PER_WAVE;
  }

  enqueueWave(wave: WaveDef) {
    for (const spec of wave.zombies) {
      this.wavePendingZombies.push({
        type: spec.type,
        row: spec.row,
        spawnTimer: spec.delay,
      });
    }
  }

  // ========= 主循环 =========
  lastTime = 0;
  running = false;

  // 外部渲染循环调用：update + render(game) 由 main.ts 驱动

  step(dtReal: number) {
    this.menuTime += dtReal;

    if (this.scene !== "playing") return;

    const pausedMul = (this.paused && this.scene === "playing") ? 0 : 1;
    const dt = dtReal * this.settings.speed * pausedMul;

    // 天空阳光
    this.skySunTimer += dt;
    if (this.skySunTimer >= SKY_SUN_INTERVAL) {
      this.skySunTimer = 0;
      const x = 60 + Math.random() * (CANVAS_WIDTH - 120);
      this.suns.push(new Sun(x, -40, TOP_BAR_HEIGHT + 50 + Math.random() * (CANVAS_HEIGHT - TOP_BAR_HEIGHT - 150), SKY_SUN_VALUE, "sky", SKY_SUN_LIFETIME));
    }

    // 冷却
    for (const key of Object.keys(this.plantCooldowns)) {
      this.plantCooldowns[key] = Math.max(0, this.plantCooldowns[key] - dt);
    }

    // 波次生成
    this.updateWaves(dt);

    // 植物
    for (const p of this.plants) p.update(dt, this);
    this.plants = this.plants.filter((p) => p.alive);

    // 僵尸
    for (const z of this.zombies) z.update(dt, this);
    this.zombies = this.zombies.filter((z) => z.alive);

    // 子弹
    for (const p of this.projectiles) p.update(dt);
    this.projectiles = this.projectiles.filter((p) => p.alive);

    // 阳光
    for (const s of this.suns) s.update(dt);
    this.suns = this.suns.filter((s) => s.alive);

    // 粒子
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.alive);

    // 碰撞
    this.checkProjectileHits();

    // 爆炸闪光
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);

    // 胜负判定
    for (const z of this.zombies) {
      if (z.x < 20) {
        this.resultMessage = "僵尸吃掉了你的脑子！";
        this.scene = "gameover";
        return;
      }
    }

    if (this.allWavesSpawned && this.zombies.length === 0 && this.wavePendingZombies.length === 0) {
      if (this.isEndless) {
        this.prepareNextEndlessWave();
      } else {
        this.resultMessage = "胜利！";
        if (this.currentLevel && this.currentLevel.id < 999) {
          if (this.currentLevel.id >= this.unlockedLevel) {
            this.unlockedLevel = Math.min(LEVELS.length, this.currentLevel.id + 1);
            this.saveProgress();
          }
        }
        this.scene = "victory";
      }
    }
  }

  updateWaves(dt: number) {
    // 处理待生成队列
    for (const pending of this.wavePendingZombies) {
      pending.spawnTimer -= dt;
    }
    const ready = this.wavePendingZombies.filter((p) => p.spawnTimer <= 0);
    for (const r of ready) {
      const def = ZOMBIE_DEFS[r.type];
      if (!def) continue;
      const z = new Zombie(r.type, r.row, this.isEndless ? this.hpScale : 1);
      this.zombies.push(z);
    }
    this.wavePendingZombies = this.wavePendingZombies.filter((p) => p.spawnTimer > 0);

    if (!this.isEndless && this.currentLevel) {
      if (this.currentWaveIndex < this.currentLevel.waves.length) {
        this.waveTimer -= dt;
        if (this.waveTimer <= 0 && this.wavePendingZombies.length === 0) {
          const wave = this.currentLevel.waves[this.currentWaveIndex];
          this.enqueueWave(wave);
          this.currentWaveIndex += 1;
          this.waveTimer = wave.delay;
          if (this.currentWaveIndex >= this.currentLevel.waves.length) {
            this.allWavesSpawned = true;
          }
        }
      } else {
        this.allWavesSpawned = true;
      }
    } else if (this.isEndless) {
      if (this.wavePendingZombies.length === 0) {
        this.waveTimer -= dt;
        if (this.waveTimer <= 0) {
          this.prepareNextEndlessWave();
          const w = endlessWaveConfig(this.endlessWaveIndex - 1);
          this.waveTimer = w.delay;
        }
      }
    }
  }

  checkProjectileHits() {
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      for (const z of this.zombies) {
        if (!z.alive || z.row !== p.row) continue;
        if (p.x + p.width > z.x && p.x < z.x + z.width &&
            p.y + p.height > z.y && p.y < z.y + z.height) {
          z.takeDamage(p.damage);
          if (p.kind === "ice") {
            z.applySlow(SLOW_DURATION);
          }
          p.alive = false;
          // 命中粒子
          for (let i = 0; i < 3; i++) {
            this.particles.push(new Particle(p.x, p.y, p.kind === "ice" ? "#81D4FA" : "#AED581", 60, 0.4, 2));
          }
          break;
        }
      }
    }
  }

  // ========= 游戏接口实现（供 entities 回调） =========
  hasZombieInRow(row: number, minX: number): boolean {
    return this.zombies.some((z) => z.alive && z.row === row && z.x >= minX);
  }

  spawnSun(x: number, y: number, value: number, source: "sky" | "plant") {
    const targetY = source === "plant" ? y + 40 : y;
    this.suns.push(new Sun(x - 22, y - 22, targetY, value, source, SKY_SUN_LIFETIME));
  }

  spawnProjectile(x: number, y: number, row: number, damage: number, kind: "normal" | "ice") {
    this.projectiles.push(new Projectile(x, y, row, damage, kind));
  }

  explode(row: number, col: number, damage: number) {
    this.flashTimer = 0.4;
    for (const z of this.zombies) {
      if (!z.alive) continue;
      if (Math.abs(z.row - row) <= CHERRY_RADIUS_CELLS) {
        const zCol = Math.floor((z.x + z.width / 2) / CELL_WIDTH);
        if (Math.abs(zCol - col) <= CHERRY_RADIUS_CELLS) {
          z.takeDamage(damage);
        }
      }
    }
    // 爆炸粒子
    const cx = col * CELL_WIDTH + CELL_WIDTH / 2;
    const cy = TOP_BAR_HEIGHT + row * CELL_HEIGHT + CELL_HEIGHT / 2;
    for (let i = 0; i < 40; i++) {
      const color = ["#FF5252", "#FFD54F", "#FF9800", "#E53935"][Math.floor(Math.random() * 4)];
      this.particles.push(new Particle(cx, cy, color, 300, 1.2, 4));
    }
  }

  getPlantAtZombie(z: Zombie): Plant | null {
    for (const p of this.plants) {
      if (!p.alive || p.row !== z.row) continue;
      const zombieFront = z.x;
      const plantRight = p.x + p.width;
      if (zombieFront <= plantRight && zombieFront >= p.x - 10) {
        return p;
      }
    }
    return null;
  }

  // ========= 输入处理 =========
  handleClick(x: number, y: number) {
    if (this.scene === "menu") {
      this.handleMenuClick(x, y);
    } else if (this.scene === "levelselect") {
      this.handleLevelSelectClick(x, y);
    } else if (this.scene === "playing") {
      this.handlePlayingClick(x, y);
    } else if (this.scene === "victory" || this.scene === "gameover") {
      this.handleResultClick(x, y);
    } else if (this.scene === "help") {
      this.handleHelpClick(x, y);
    }
  }

  handleMove(x: number, y: number) {
    this.mouse.x = x;
    this.mouse.y = y;
    if (this.scene === "playing") {
      if (y >= TOP_BAR_HEIGHT) {
        const col = Math.floor(x / CELL_WIDTH);
        const row = Math.floor((y - TOP_BAR_HEIGHT) / CELL_HEIGHT);
        if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
          this.hoverCell = { row, col };
        } else {
          this.hoverCell = null;
        }
      } else {
        this.hoverCell = null;
      }
    } else {
      this.hoverCell = null;
    }
  }

  handleMenuClick(x: number, y: number) {
    // 按钮区域
    const cx = CANVAS_WIDTH / 2;
    const btnW = 220;
    const btnH = 52;
    const buttons = [
      { y: 320, action: () => this.gotoLevelSelect(), label: "开始游戏" },
      { y: 390, action: () => this.gotoHelp(), label: "游戏帮助" },
    ];
    for (const b of buttons) {
      if (x >= cx - btnW / 2 && x <= cx + btnW / 2 && y >= b.y && y <= b.y + btnH) {
        b.action();
        return;
      }
    }
  }

  handleLevelSelectClick(x: number, y: number) {
    const startX = 80;
    const startY = 160;
    const btnW = 160;
    const btnH = 70;
    const gap = 15;
    for (let i = 0; i < LEVELS.length; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const bx = startX + col * (btnW + gap);
      const by = startY + row * (btnH + gap);
      if (x >= bx && x <= bx + btnW && y >= by && y <= by + btnH) {
        if (LEVELS[i].id <= this.unlockedLevel) {
          this.startLevel(LEVELS[i].id);
        }
        return;
      }
    }
    // 无尽模式按钮
    if (x >= startX && x <= startX + btnW && y >= startY + (btnH + gap) * 2 && y <= startY + (btnH + gap) * 2 + btnH) {
      this.startEndless();
      return;
    }
    // 返回
    if (x >= 40 && x <= 140 && y >= 520 && y <= 560) {
      this.gotoMenu();
    }
  }

  handleHelpClick(_x: number, _y: number) {
    this.gotoMenu();
  }

  handlePlayingClick(x: number, y: number) {
    // 顶部植物卡牌
    if (y < TOP_BAR_HEIGHT) {
      const cardStartX = 180;
      const cardY = 10;
      const cardW = 60;
      const cardH = 60;
      const gap = 6;
      const level = this.currentLevel;
      const plants = level ? level.availablePlants : PLANT_ORDER;
      for (let i = 0; i < plants.length; i++) {
        const cx = cardStartX + i * (cardW + gap);
        if (x >= cx && x <= cx + cardW && y >= cardY && y <= cardY + cardH) {
          const t = plants[i];
          const cd = this.plantCooldowns[t] || 0;
          if (this.sun >= PLANT_DEFS[t].cost && cd <= 0) {
            this.selectedPlantType = this.selectedPlantType === t ? null : t;
            this.shovelMode = false;
          }
          return;
        }
      }
      // 铲子
      const shovelX = cardStartX + plants.length * (cardW + gap) + 10;
      if (x >= shovelX && x <= shovelX + cardW && y >= cardY && y <= cardY + cardH) {
        this.shovelMode = !this.shovelMode;
        this.selectedPlantType = null;
        return;
      }
      // 暂停按钮
      if (x >= CANVAS_WIDTH - 80 && x <= CANVAS_WIDTH - 20 && y >= 20 && y <= 60) {
        this.paused = !this.paused;
        return;
      }
      // 速度按钮
      if (x >= CANVAS_WIDTH - 150 && x <= CANVAS_WIDTH - 90 && y >= 20 && y <= 60) {
        this.settings.speed = this.settings.speed === 1 ? 2 : 1;
        return;
      }
      return;
    }

    // 网格点击
    const col = Math.floor(x / CELL_WIDTH);
    const row = Math.floor((y - TOP_BAR_HEIGHT) / CELL_HEIGHT);
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return;

    if (this.shovelMode) {
      const idx = this.plants.findIndex((p) => p.row === row && p.col === col);
      if (idx >= 0) {
        this.plants.splice(idx, 1);
        this.shovelMode = false;
      }
      return;
    }

    if (this.selectedPlantType) {
      const existing = this.plants.find((p) => p.row === row && p.col === col);
      if (existing) return;
      const def = PLANT_DEFS[this.selectedPlantType];
      if (this.sun < def.cost) return;
      const cd = this.plantCooldowns[this.selectedPlantType] || 0;
      if (cd > 0) return;
      const scale = this.isEndless ? this.hpScale : 1;
      const p = new Plant(this.selectedPlantType, row, col, scale);
      this.plants.push(p);
      this.sun -= def.cost;
      this.plantCooldowns[this.selectedPlantType] = def.cooldown;
      // 种植后保持选中方便连续种植
    }
  }

  handleSunClick(x: number, y: number) {
    // 从上往下检测，避免多个阳光重叠时误点
    for (let i = this.suns.length - 1; i >= 0; i--) {
      const s = this.suns[i];
      if (s.collected) continue;
      if (x >= s.x && x <= s.x + s.width && y >= s.y && y <= s.y + s.height) {
        s.collected = true;
        this.sun += s.value;
        return true;
      }
    }
    return false;
  }

  handleResultClick(x: number, y: number) {
    const cx = CANVAS_WIDTH / 2;
    const btnW = 180;
    const btnH = 48;
    if (this.scene === "victory") {
      // 继续/返回
      if (x >= cx - btnW - 20 && x <= cx - 20 && y >= 380 && y <= 380 + btnH) {
        if (this.currentLevel && !this.isEndless) this.startLevel(this.currentLevel.id);
        else if (this.isEndless) this.startEndless();
      }
      if (x >= cx + 20 && x <= cx + btnW + 20 && y >= 380 && y <= 380 + btnH) {
        this.gotoLevelSelect();
      }
    } else if (this.scene === "gameover") {
      if (x >= cx - btnW - 20 && x <= cx - 20 && y >= 380 && y <= 380 + btnH) {
        if (this.currentLevel && !this.isEndless) this.startLevel(this.currentLevel.id);
        else if (this.isEndless) this.startEndless();
      }
      if (x >= cx + 20 && x <= cx + btnW + 20 && y >= 380 && y <= 380 + btnH) {
        this.gotoMenu();
      }
    }
  }

  handleRightClick(_x: number, _y: number) {
    // 取消选择
    this.selectedPlantType = null;
    this.shovelMode = false;
  }

  cleanup() {
    this.plants = [];
    this.zombies = [];
    this.projectiles = [];
    this.suns = [];
    this.particles = [];
  }
}


