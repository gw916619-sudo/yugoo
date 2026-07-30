// 渲染器

import { Game } from "./game";
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, TOP_BAR_HEIGHT,
  GRID_COLS, GRID_ROWS, CELL_WIDTH, CELL_HEIGHT,
  COLORS, PLANT_DEFS, LEVELS,
} from "./config";
import { drawPlant, drawZombie, drawProjectile, drawSun, Plant, Zombie } from "./entities";

export function render(game: Game) {
  const ctx = game.ctx;

  // 清屏 + 背景
  switch (game.scene) {
    case "menu": renderMenu(game); break;
    case "levelselect": renderLevelSelect(game); break;
    case "playing": renderPlaying(game); break;
    case "victory": renderPlaying(game); renderVictoryOverlay(game); break;
    case "gameover": renderPlaying(game); renderGameOverOverlay(game); break;
    case "help": renderHelp(game); break;
  }
}

function renderMenu(game: Game) {
  const ctx = game.ctx;
  // 背景渐变
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, COLORS.bgDark);
  grad.addColorStop(1, COLORS.bgMedium);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 装饰光斑
  ctx.save();
  const t = game.menuTime;
  for (let i = 0; i < 5; i++) {
    const x = CANVAS_WIDTH / 2 + Math.cos(t * 0.3 + i) * 180;
    const y = 150 + Math.sin(t * 0.4 + i * 1.5) * 40;
    const rg = ctx.createRadialGradient(x, y, 10, x, y, 80);
    rg.addColorStop(0, "rgba(198, 40, 40, 0.25)");
    rg.addColorStop(1, "rgba(198, 40, 40, 0)");
    ctx.fillStyle = rg;
    ctx.fillRect(x - 100, y - 100, 200, 200);
  }
  ctx.restore();

  // 标题
  const pulse = 1 + Math.sin(t * 2) * 0.03;
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 140);
  ctx.scale(pulse, pulse);
  ctx.font = "bold 56px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = COLORS.primaryLight;
  ctx.shadowBlur = 30;
  ctx.fillStyle = COLORS.highlight;
  ctx.fillText("植物大战僵尸", 0, 0);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = COLORS.primaryDark;
  ctx.lineWidth = 3;
  ctx.strokeText("植物大战僵尸", 0, 0);
  ctx.restore();

  // 副标题
  ctx.font = "18px sans-serif";
  ctx.fillStyle = COLORS.textSecondary;
  ctx.textAlign = "center";
  ctx.fillText("Red Battlefield Edition", CANVAS_WIDTH / 2, 200);

  // 按钮
  drawMenuButton(ctx, CANVAS_WIDTH / 2, 320, 220, 52, "开始游戏", isHover(game, CANVAS_WIDTH / 2, 320, 220, 52));
  drawMenuButton(ctx, CANVAS_WIDTH / 2, 390, 220, 52, "游戏帮助", isHover(game, CANVAS_WIDTH / 2, 390, 220, 52));

  // 底部装饰：僵尸剪影
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  for (let i = 0; i < 3; i++) {
    const zx = 80 + i * 300;
    ctx.fillRect(zx, CANVAS_HEIGHT - 80, 20, 60);
    ctx.beginPath();
    ctx.arc(zx + 10, CANVAS_HEIGHT - 85, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  // 植物剪影
  ctx.fillStyle = "rgba(102, 187, 106, 0.25)";
  for (let i = 0; i < 4; i++) {
    const px = 160 + i * 180;
    ctx.beginPath();
    ctx.arc(px, CANVAS_HEIGHT - 50, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 版本
  ctx.font = "12px sans-serif";
  ctx.fillStyle = COLORS.textSecondary;
  ctx.textAlign = "right";
  ctx.fillText("v1.0 · Canvas Edition", CANVAS_WIDTH - 20, CANVAS_HEIGHT - 10);
}

function renderLevelSelect(game: Game) {
  const ctx = game.ctx;
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, COLORS.bgDark);
  grad.addColorStop(1, COLORS.bgMedium);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.font = "bold 32px sans-serif";
  ctx.fillStyle = COLORS.highlight;
  ctx.textAlign = "center";
  ctx.shadowColor = COLORS.primaryLight;
  ctx.shadowBlur = 15;
  ctx.fillText("选择关卡", CANVAS_WIDTH / 2, 80);
  ctx.shadowBlur = 0;

  const startX = 80;
  const startY = 160;
  const btnW = 160;
  const btnH = 70;
  const gap = 15;

  for (let i = 0; i < LEVELS.length; i++) {
    const level = LEVELS[i];
    const col = i % 5;
    const row = Math.floor(i / 5);
    const bx = startX + col * (btnW + gap);
    const by = startY + row * (btnH + gap);
    const locked = level.id > game.unlockedLevel;
    drawLevelButton(ctx, bx, by, btnW, btnH, level, locked, isHoverRect(game, bx, by, btnW, btnH));
  }

  // 无尽模式
  const ex = startX;
  const ey = startY + 2 * (btnH + gap);
  drawMenuButton(ctx, ex + btnW / 2, ey + btnH / 2, btnW, btnH, "无尽模式", isHoverRect(game, ex, ey, btnW, btnH));
  ctx.font = "12px sans-serif";
  ctx.fillStyle = COLORS.textSecondary;
  ctx.textAlign = "left";
  ctx.fillText("无限波次 · 难度递增", ex + btnW + 10, ey + btnH / 2 + 4);

  // 返回按钮
  const backHover = isHoverRect(game, 40, 520, 100, 40);
  ctx.fillStyle = backHover ? COLORS.primaryLight : COLORS.primary;
  ctx.strokeStyle = COLORS.border;
  roundRect(ctx, 40, 520, 100, 40, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("返回", 90, 540);
}

function renderPlaying(game: Game) {
  const ctx = game.ctx;

  // 背景草地
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const even = (r + c) % 2 === 0;
      ctx.fillStyle = even ? COLORS.grassLight : COLORS.grassDark;
      ctx.fillRect(c * CELL_WIDTH, TOP_BAR_HEIGHT + r * CELL_HEIGHT, CELL_WIDTH, CELL_HEIGHT);
    }
  }

  // 红色色调滤镜（与主题融合）
  ctx.fillStyle = "rgba(198, 40, 40, 0.08)";
  ctx.fillRect(0, TOP_BAR_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - TOP_BAR_HEIGHT);

  // 网格线
  ctx.strokeStyle = COLORS.gridLine;
  ctx.lineWidth = 1;
  for (let c = 0; c <= GRID_COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * CELL_WIDTH, TOP_BAR_HEIGHT);
    ctx.lineTo(c * CELL_WIDTH, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let r = 0; r <= GRID_ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, TOP_BAR_HEIGHT + r * CELL_HEIGHT);
    ctx.lineTo(CANVAS_WIDTH, TOP_BAR_HEIGHT + r * CELL_HEIGHT);
    ctx.stroke();
  }

  // 悬停高亮
  if (game.hoverCell) {
    const { row, col } = game.hoverCell;
    const x = col * CELL_WIDTH;
    const y = TOP_BAR_HEIGHT + row * CELL_HEIGHT;
    ctx.fillStyle = game.shovelMode ? "rgba(239, 83, 80, 0.3)" :
                    game.selectedPlantType ? "rgba(102, 187, 106, 0.35)" :
                    "rgba(255, 255, 255, 0.1)";
    ctx.fillRect(x, y, CELL_WIDTH, CELL_HEIGHT);

    // 放置预览
    if (game.selectedPlantType) {
      const existing = game.plants.find((p) => p.row === row && p.col === col);
      if (!existing) {
        const def = PLANT_DEFS[game.selectedPlantType];
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.translate(x + CELL_WIDTH / 2, y + CELL_HEIGHT / 2);
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 失败警戒线
  ctx.fillStyle = "rgba(198, 40, 40, 0.15)";
  ctx.fillRect(0, TOP_BAR_HEIGHT, 4, CANVAS_HEIGHT - TOP_BAR_HEIGHT);

  // 植物
  for (const p of game.plants) drawPlant(ctx, p);
  // 僵尸（按 x 排序，让后面的僵尸被前面的挡住）
  const sortedZ = [...game.zombies].sort((a, b) => a.x - b.x);
  for (const z of sortedZ) drawZombie(ctx, z);
  // 子弹
  for (const p of game.projectiles) drawProjectile(ctx, p);
  // 阳光
  for (const s of game.suns) drawSun(ctx, s);
  // 粒子
  for (const p of game.particles) p.render(ctx);

  // 爆炸闪光
  if (game.flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 235, 59, ${game.flashTimer})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  // 顶部 UI
  renderTopBar(game);

  // 波次进度
  renderWaveProgress(game);

  // 鼠标跟随植物
  if (game.selectedPlantType) {
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.translate(game.mouse.x, game.mouse.y);
    const def = PLANT_DEFS[game.selectedPlantType];
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 暂停遮罩
  if (game.paused) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = COLORS.highlight;
    ctx.font = "bold 48px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("已暂停", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    ctx.font = "18px sans-serif";
    ctx.fillStyle = COLORS.textSecondary;
    ctx.fillText("点击顶部按钮继续", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
  }
}

function renderTopBar(game: Game) {
  const ctx = game.ctx;
  // 背景
  const grad = ctx.createLinearGradient(0, 0, 0, TOP_BAR_HEIGHT);
  grad.addColorStop(0, COLORS.bgMedium);
  grad.addColorStop(1, COLORS.bgDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, TOP_BAR_HEIGHT);
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, TOP_BAR_HEIGHT);
  ctx.lineTo(CANVAS_WIDTH, TOP_BAR_HEIGHT);
  ctx.stroke();

  // 阳光计数
  drawSunIcon(ctx, 40, 40, 24);
  ctx.font = "bold 24px sans-serif";
  ctx.fillStyle = COLORS.gold;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.shadowColor = COLORS.goldDark;
  ctx.shadowBlur = 8;
  ctx.fillText(String(game.sun), 72, 42);
  ctx.shadowBlur = 0;

  // 植物卡牌
  const cardStartX = 180;
  const cardY = 10;
  const cardW = 60;
  const cardH = 60;
  const gap = 6;
  const level = game.currentLevel;
  const plants = level ? level.availablePlants : [];
  for (let i = 0; i < plants.length; i++) {
    const t = plants[i];
    const def = PLANT_DEFS[t];
    const cx = cardStartX + i * (cardW + gap);
    const selected = game.selectedPlantType === t;
    const cd = game.plantCooldowns[t] || 0;
    const affordable = game.sun >= def.cost && cd <= 0;
    drawPlantCard(ctx, cx, cardY, cardW, cardH, def, selected, affordable, cd);
  }

  // 铲子
  const shovelX = cardStartX + plants.length * (cardW + gap) + 10;
  drawShovel(ctx, shovelX, cardY, cardW, cardH, game.shovelMode);

  // 关卡名称
  if (level) {
    ctx.font = "bold 14px sans-serif";
    ctx.fillStyle = COLORS.textPrimary;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(game.isEndless ? "无尽模式" : level.name, 20, 62);
    if (!game.isEndless) {
      ctx.font = "12px sans-serif";
      ctx.fillStyle = COLORS.textSecondary;
      ctx.fillText(`第 ${game.currentWaveIndex}/${level.waves.length} 波`, 20, 80);
    } else {
      ctx.font = "12px sans-serif";
      ctx.fillStyle = COLORS.textSecondary;
      ctx.fillText(`第 ${game.endlessWaveIndex + 1} 波`, 20, 80);
    }
  }

  // 速度按钮
  const speedHover = isHoverRect(game, CANVAS_WIDTH - 150, 20, 60, 40);
  ctx.fillStyle = speedHover ? COLORS.primaryLight : COLORS.primary;
  roundRect(ctx, CANVAS_WIDTH - 150, 20, 60, 40, 6);
  ctx.fill();
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(game.settings.speed === 1 ? "1×" : "2×", CANVAS_WIDTH - 120, 40);

  // 暂停按钮
  const pauseHover = isHoverRect(game, CANVAS_WIDTH - 80, 20, 60, 40);
  ctx.fillStyle = pauseHover ? COLORS.primaryLight : COLORS.primary;
  roundRect(ctx, CANVAS_WIDTH - 80, 20, 60, 40, 6);
  ctx.fill();
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = "bold 14px sans-serif";
  ctx.fillText(game.paused ? "继续" : "暂停", CANVAS_WIDTH - 50, 40);
}

function renderWaveProgress(game: Game) {
  const ctx = game.ctx;
  const total = game.isEndless ? Math.max(1, game.endlessWaveIndex + 1) : (game.currentLevel?.waves.length || 1);
  const current = game.isEndless ? game.endlessWaveIndex : game.currentWaveIndex;
  const ratio = Math.min(1, current / total);
  const px = CANVAS_WIDTH - 30;
  const py = TOP_BAR_HEIGHT + 30;
  const ph = CANVAS_HEIGHT - TOP_BAR_HEIGHT - 60;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  roundRect(ctx, px - 10, py - 10, 20, ph + 20, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.bgDark;
  roundRect(ctx, px - 6, py, 12, ph, 4);
  ctx.fill();
  // 僵尸头指示
  const headY = py + ph * (1 - ratio);
  const grad = ctx.createLinearGradient(0, py + ph * (1 - ratio), 0, py + ph);
  grad.addColorStop(0, COLORS.primaryLight);
  grad.addColorStop(1, COLORS.primary);
  ctx.fillStyle = grad;
  roundRect(ctx, px - 6, headY, 12, py + ph - headY, 4);
  ctx.fill();
  // 旗帜图标
  ctx.fillStyle = COLORS.highlight;
  ctx.beginPath();
  ctx.moveTo(px - 14, py - 4);
  ctx.lineTo(px + 4, py + 4);
  ctx.lineTo(px - 14, py + 12);
  ctx.closePath();
  ctx.fill();
}

function renderVictoryOverlay(game: Game) {
  const ctx = game.ctx;
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const pulse = 1 + Math.sin(game.menuTime * 3) * 0.05;
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 200);
  ctx.scale(pulse, pulse);
  ctx.font = "bold 64px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = COLORS.gold;
  ctx.shadowColor = COLORS.goldDark;
  ctx.shadowBlur = 30;
  ctx.fillText("胜 利！", 0, 0);
  ctx.restore();

  ctx.font = "18px sans-serif";
  ctx.fillStyle = COLORS.textPrimary;
  ctx.textAlign = "center";
  ctx.fillText(game.isEndless ? `坚持到了第 ${game.endlessWaveIndex} 波` : "你成功守护了家园！", CANVAS_WIDTH / 2, 290);

  // 烟花粒子
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + game.menuTime;
    const r = 120 + Math.sin(game.menuTime * 2 + i) * 30;
    const x = CANVAS_WIDTH / 2 + Math.cos(a) * r;
    const y = 220 + Math.sin(a) * r * 0.6;
    const colors = [COLORS.gold, COLORS.highlight, COLORS.primaryLight];
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawMenuButton(ctx, CANVAS_WIDTH / 2 - 110, 404, 180, 48, game.isEndless ? "再来一次" : "再玩一次");
  drawMenuButton(ctx, CANVAS_WIDTH / 2 + 110, 404, 180, 48, "返回菜单");
}

function renderGameOverOverlay(game: Game) {
  const ctx = game.ctx;
  ctx.fillStyle = "rgba(20, 0, 0, 0.75)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const shake = Math.sin(game.menuTime * 15) * 3;
  ctx.font = "bold 48px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = COLORS.primaryLight;
  ctx.shadowColor = COLORS.primary;
  ctx.shadowBlur = 20;
  ctx.fillText("僵尸吃掉了你的脑子！", CANVAS_WIDTH / 2 + shake, 220);
  ctx.shadowBlur = 0;

  ctx.font = "18px sans-serif";
  ctx.fillStyle = COLORS.textSecondary;
  ctx.fillText(game.isEndless ? `坚持到了第 ${game.endlessWaveIndex} 波` : "再接再厉！", CANVAS_WIDTH / 2, 290);

  drawMenuButton(ctx, CANVAS_WIDTH / 2 - 110, 404, 180, 48, "重试");
  drawMenuButton(ctx, CANVAS_WIDTH / 2 + 110, 404, 180, 48, "返回菜单");
}

function renderHelp(game: Game) {
  const ctx = game.ctx;
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, COLORS.bgDark);
  grad.addColorStop(1, COLORS.bgMedium);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.font = "bold 32px sans-serif";
  ctx.fillStyle = COLORS.highlight;
  ctx.textAlign = "center";
  ctx.fillText("游戏帮助", CANVAS_WIDTH / 2, 60);

  ctx.font = "16px sans-serif";
  ctx.fillStyle = COLORS.textPrimary;
  ctx.textAlign = "left";
  const lines = [
    "【游戏目标】",
    "  阻止僵尸从右侧进入你的房子，守住左侧防线即可获胜。",
    "",
    "【基本玩法】",
    "  1. 点击顶部植物卡牌选中，再点击网格空地种植。",
    "  2. 点击阳光收集资源，用于购买更多植物。",
    "  3. 合理搭配向日葵（产阳光）、豌豆射手（输出）、",
    "     坚果墙（肉盾）、寒冰射手（减速）、樱桃炸弹（范围伤害）。",
    "",
    "【植物介绍】",
    "  🌻 向日葵（50）：每 20 秒产出 25 阳光",
    "  🌱 豌豆射手（100）：直线射击",
    "  🥜 坚果墙（50）：高血量挡路",
    "  ❄  寒冰射手（175）：射击并减速 50%",
    "  🍒 樱桃炸弹（150）：3×3 范围爆炸",
    "",
    "【僵尸介绍】",
    "  · 普通僵尸：基础敌人",
    "  · 路障僵尸：血量更高",
    "  · 铁桶僵尸：血量极高",
    "  · 冲锋僵尸：移动速度极快",
    "",
    "【操作提示】",
    "  · 右键点击：取消选择",
    "  · 铲子：移除已种植的植物",
    "  · 1×/2×：切换游戏速度",
    "",
    "通关关卡可以解锁下一关，挑战无尽模式看看你能撑多久！",
  ];
  let y = 100;
  for (const line of lines) {
    if (line.startsWith("【")) {
      ctx.fillStyle = COLORS.highlight;
      ctx.font = "bold 16px sans-serif";
    } else {
      ctx.fillStyle = COLORS.textPrimary;
      ctx.font = "14px sans-serif";
    }
    ctx.fillText(line, 60, y);
    y += line === "" ? 8 : 22;
  }

  drawMenuButton(ctx, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 60, 160, 44, "返回");
}

// ========= 绘制工具 =========
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMenuButton(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, text: string, hover = false) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.save();
  ctx.shadowColor = COLORS.primaryLight;
  ctx.shadowBlur = hover ? 18 : 10;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, hover ? COLORS.primaryLight : COLORS.primary);
  grad.addColorStop(1, hover ? COLORS.primary : COLORS.primaryDark);
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.highlight;
  ctx.lineWidth = hover ? 2 : 1;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

function drawLevelButton(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, level: { id: number; name: string; desc: string }, locked: boolean, hover: boolean) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (locked) {
    grad.addColorStop(0, "#3A3A3A");
    grad.addColorStop(1, "#1A1A1A");
  } else {
    grad.addColorStop(0, hover ? COLORS.primaryLight : COLORS.primary);
    grad.addColorStop(1, COLORS.primaryDark);
  }
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = locked ? "#555" : COLORS.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = locked ? "#888" : COLORS.textPrimary;
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (locked) {
    ctx.fillText("🔒 未解锁", x + w / 2, y + h / 2 - 8);
    ctx.font = "12px sans-serif";
    ctx.fillText("通关上一关", x + w / 2, y + h / 2 + 10);
  } else {
    ctx.fillText(`第 ${level.id} 关`, x + w / 2, y + h / 2 - 12);
    ctx.font = "11px sans-serif";
    ctx.fillStyle = COLORS.textSecondary;
    const shortDesc = level.desc.length > 14 ? level.desc.slice(0, 14) + "…" : level.desc;
    ctx.fillText(shortDesc, x + w / 2, y + h / 2 + 10);
  }
  ctx.restore();
}

function drawPlantCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, def: { name: string; cost: number; color: string; type: string }, selected: boolean, affordable: boolean, cooldown: number) {
  ctx.save();
  ctx.globalAlpha = affordable ? 1 : 0.5;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, selected ? COLORS.bgLight : COLORS.bgMedium);
  grad.addColorStop(1, COLORS.bgDark);
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = selected ? COLORS.highlight : COLORS.border;
  ctx.lineWidth = selected ? 2 : 1;
  ctx.stroke();

  // 植物预览
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 22, 14, 0, Math.PI * 2);
  ctx.fill();

  // 名字
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const shortName = def.name.length > 4 ? def.name.slice(0, 4) : def.name;
  ctx.fillText(shortName, x + w / 2, y + 44);

  // 花费
  ctx.fillStyle = COLORS.gold;
  ctx.font = "10px sans-serif";
  ctx.fillText(String(def.cost), x + w / 2, y + 55);

  // 冷却遮罩
  if (cooldown > 0) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = "#000";
    const maxCd = 30; // 简化
    const ratio = Math.min(1, cooldown / maxCd);
    ctx.fillRect(x, y, w, h * ratio);
  }

  if (selected) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShovel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, selected: boolean) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, selected ? COLORS.bgLight : COLORS.bgMedium);
  grad.addColorStop(1, COLORS.bgDark);
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = selected ? COLORS.highlight : COLORS.border;
  ctx.lineWidth = selected ? 2 : 1;
  ctx.stroke();
  // 铲子图标
  ctx.strokeStyle = "#8D6E63";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 10, y + h / 2 + 10);
  ctx.lineTo(x + w / 2 + 10, y + h / 2 - 10);
  ctx.stroke();
  ctx.fillStyle = "#9E9E9E";
  ctx.beginPath();
  ctx.arc(x + w / 2 + 10, y + h / 2 - 10, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.textPrimary;
  ctx.font = "10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("铲子", x + w / 2, y + h - 8);
  ctx.restore();
}

function drawSunIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  grad.addColorStop(0, COLORS.gold);
  grad.addColorStop(1, COLORS.goldDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#F9A825";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2));
    ctx.lineTo(cx + Math.cos(a) * (r + 6), cy + Math.sin(a) * (r + 6));
    ctx.stroke();
  }
  ctx.restore();
}

function isHover(game: Game, cx: number, cy: number, w: number, h: number) {
  return game.mouse.x >= cx - w / 2 && game.mouse.x <= cx + w / 2 &&
         game.mouse.y >= cy - h / 2 && game.mouse.y <= cy + h / 2;
}

function isHoverRect(game: Game, x: number, y: number, w: number, h: number) {
  return game.mouse.x >= x && game.mouse.x <= x + w &&
         game.mouse.y >= y && game.mouse.y <= y + h;
}
