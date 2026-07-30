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
  // 卡通天空背景
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, "#81D4FA");
  grad.addColorStop(0.5, "#B3E5FC");
  grad.addColorStop(1, "#C8E6C9");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 飘动的云朵
  ctx.save();
  const t = game.menuTime;
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 250 + t * 15) % (CANVAS_WIDTH + 200)) - 100;
    const cy = 60 + i * 40 + Math.sin(t * 0.5 + i) * 10;
    drawCloud(ctx, cx, cy, 40 + i * 5);
  }
  ctx.restore();

  // 底部草地
  ctx.fillStyle = "#7EC850";
  ctx.fillRect(0, CANVAS_HEIGHT - 100, CANVAS_WIDTH, 100);
  // 草地锯齿边缘
  ctx.fillStyle = "#5DA83A";
  for (let i = 0; i < CANVAS_WIDTH; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, CANVAS_HEIGHT - 100);
    ctx.lineTo(i + 10, CANVAS_HEIGHT - 110);
    ctx.lineTo(i + 20, CANVAS_HEIGHT - 100);
    ctx.fill();
  }

  // 花朵装饰
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const fx = 80 + i * 140;
    const fy = CANVAS_HEIGHT - 50 + Math.sin(t + i * 1.5) * 5;
    drawCartoonFlower(ctx, fx, fy, ["#FF7043", "#FFCA28", "#AB47BC", "#42A5F5", "#EF5350", "#66BB6A"][i]);
  }
  ctx.restore();

  // 标题（带白色描边，卡通气泡感）
  const pulse = 1 + Math.sin(t * 2) * 0.03;
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 160);
  ctx.scale(pulse, pulse);
  ctx.font = "bold 52px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // 白色描边
  ctx.strokeStyle = "#FFF";
  ctx.lineWidth = 6;
  ctx.strokeText("植物大战僵尸", 0, 0);
  // 彩色填充
  ctx.fillStyle = "#4CAF50";
  ctx.fillText("植物大战僵尸", 0, 0);
  // 阴影
  ctx.shadowColor = "rgba(0,0,0,0.2)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillText("植物大战僵尸", 0, 0);
  ctx.restore();

  // 副标题
  ctx.font = "bold 18px sans-serif";
  ctx.fillStyle = "#546E7A";
  ctx.textAlign = "center";
  ctx.strokeStyle = "#FFF";
  ctx.lineWidth = 3;
  ctx.strokeText("Cartoon Edition", CANVAS_WIDTH / 2, 220);
  ctx.fillText("Cartoon Edition", CANVAS_WIDTH / 2, 220);

  // 按钮（圆角彩色）
  drawCartoonButton(ctx, CANVAS_WIDTH / 2, 310, 200, 50, "开始游戏", isHover(game, CANVAS_WIDTH / 2, 310, 200, 50), "#66BB6A");
  drawCartoonButton(ctx, CANVAS_WIDTH / 2, 375, 200, 50, "游戏帮助", isHover(game, CANVAS_WIDTH / 2, 375, 200, 50), "#42A5F5");

  // 底部僵尸剪影（卡通可爱版）
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const zx = 120 + i * 320;
    ctx.fillStyle = "rgba(141, 157, 109, 0.5)";
    ctx.beginPath();
    ctx.arc(zx, CANVAS_HEIGHT - 30, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(zx - 8, CANVAS_HEIGHT - 14, 16, 24);
  }
  // 植物剪影
  ctx.fillStyle = "rgba(102, 187, 106, 0.5)";
  for (let i = 0; i < 4; i++) {
    const px = 180 + i * 180;
    ctx.beginPath();
    ctx.arc(px, CANVAS_HEIGHT - 20, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 版本
  ctx.font = "12px sans-serif";
  ctx.fillStyle = "#78909C";
  ctx.textAlign = "right";
  ctx.fillText("v1.0 · Cartoon Edition", CANVAS_WIDTH - 20, CANVAS_HEIGHT - 10);
}

function renderLevelSelect(game: Game) {
  const ctx = game.ctx;
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, "#81D4FA");
  grad.addColorStop(1, "#C8E6C9");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 云朵装饰
  for (let i = 0; i < 3; i++) {
    drawCloud(ctx, 100 + i * 300, 40 + i * 15, 30);
  }

  ctx.font = "bold 32px sans-serif";
  ctx.fillStyle = "#4CAF50";
  ctx.textAlign = "center";
  ctx.strokeStyle = "#FFF";
  ctx.lineWidth = 4;
  ctx.strokeText("选择关卡", CANVAS_WIDTH / 2, 80);
  ctx.fillText("选择关卡", CANVAS_WIDTH / 2, 80);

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
  drawCartoonButton(ctx, ex + btnW / 2, ey + btnH / 2, btnW, btnH, "无尽模式", isHoverRect(game, ex, ey, btnW, btnH), "#AB47BC");
  ctx.font = "14px sans-serif";
  ctx.fillStyle = "#546E7A";
  ctx.textAlign = "left";
  ctx.strokeStyle = "#FFF";
  ctx.lineWidth = 3;
  ctx.strokeText("无限波次 · 难度递增", ex + btnW + 10, ey + btnH / 2 + 4);
  ctx.fillText("无限波次 · 难度递增", ex + btnW + 10, ey + btnH / 2 + 4);

  // 返回按钮
  const backHover = isHoverRect(game, 40, 520, 100, 40);
  ctx.fillStyle = backHover ? "#EF5350" : "#FF7043";
  ctx.strokeStyle = "#BF360C";
  ctx.lineWidth = 2;
  roundRect(ctx, 40, 520, 100, 40, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#FFF";
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("返回", 90, 540);
}

function renderPlaying(game: Game) {
  const ctx = game.ctx;

  // 背景草地（卡通棋盘格）
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const even = (r + c) % 2 === 0;
      ctx.fillStyle = even ? COLORS.grassLight : COLORS.grassDark;
      ctx.fillRect(c * CELL_WIDTH, TOP_BAR_HEIGHT + r * CELL_HEIGHT, CELL_WIDTH, CELL_HEIGHT);
    }
  }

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

  // 左侧警戒线（卡通风格）
  ctx.fillStyle = "rgba(255, 167, 38, 0.4)";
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
  // 卡通顶部栏（木质感）
  const grad = ctx.createLinearGradient(0, 0, 0, TOP_BAR_HEIGHT);
  grad.addColorStop(0, "#FFE082");
  grad.addColorStop(1, "#FFCA28");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, TOP_BAR_HEIGHT);
  ctx.strokeStyle = "#F9A825";
  ctx.lineWidth = 3;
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
  ctx.fillStyle = speedHover ? "#42A5F5" : "#64B5F6";
  ctx.strokeStyle = "#1565C0";
  ctx.lineWidth = 2;
  roundRect(ctx, CANVAS_WIDTH - 150, 20, 60, 40, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#FFF";
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(game.settings.speed === 1 ? "1×" : "2×", CANVAS_WIDTH - 120, 40);

  // 暂停按钮
  const pauseHover = isHoverRect(game, CANVAS_WIDTH - 80, 20, 60, 40);
  ctx.fillStyle = pauseHover ? "#EF5350" : "#FF7043";
  ctx.strokeStyle = "#BF360C";
  ctx.lineWidth = 2;
  roundRect(ctx, CANVAS_WIDTH - 80, 20, 60, 40, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#FFF";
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
  // 卡通进度条背景
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  roundRect(ctx, px - 10, py - 10, 20, ph + 20, 10);
  ctx.fill();
  ctx.strokeStyle = "#78909C";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ECEFF1";
  roundRect(ctx, px - 6, py, 12, ph, 4);
  ctx.fill();
  // 僵尸头指示（彩色渐变）
  const headY = py + ph * (1 - ratio);
  const grad = ctx.createLinearGradient(0, py + ph * (1 - ratio), 0, py + ph);
  grad.addColorStop(0, "#66BB6A");
  grad.addColorStop(1, "#4CAF50");
  ctx.fillStyle = grad;
  roundRect(ctx, px - 6, headY, 12, py + ph - headY, 4);
  ctx.fill();
  // 旗帜图标
  ctx.fillStyle = "#FF7043";
  ctx.beginPath();
  ctx.moveTo(px - 14, py - 4);
  ctx.lineTo(px + 4, py + 4);
  ctx.lineTo(px - 14, py + 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#BF360C";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function renderVictoryOverlay(game: Game) {
  const ctx = game.ctx;
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const pulse = 1 + Math.sin(game.menuTime * 3) * 0.05;
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 200);
  ctx.scale(pulse, pulse);
  ctx.font = "bold 64px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // 白色描边
  ctx.strokeStyle = "#FFF";
  ctx.lineWidth = 6;
  ctx.strokeText("胜 利！", 0, 0);
  ctx.fillStyle = "#FFD54F";
  ctx.fillText("胜 利！", 0, 0);
  ctx.restore();

  ctx.font = "bold 18px sans-serif";
  ctx.fillStyle = "#4CAF50";
  ctx.textAlign = "center";
  ctx.strokeStyle = "#FFF";
  ctx.lineWidth = 3;
  const msg = game.isEndless ? `坚持到了第 ${game.endlessWaveIndex} 波` : "你成功守护了家园！";
  ctx.strokeText(msg, CANVAS_WIDTH / 2, 290);
  ctx.fillText(msg, CANVAS_WIDTH / 2, 290);

  // 彩色纸屑
  const confettiColors = ["#FF7043", "#FFD54F", "#66BB6A", "#42A5F5", "#AB47BC", "#EF5350"];
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + game.menuTime;
    const r = 120 + Math.sin(game.menuTime * 2 + i) * 30;
    const x = CANVAS_WIDTH / 2 + Math.cos(a) * r;
    const y = 220 + Math.sin(a) * r * 0.6;
    ctx.fillStyle = confettiColors[i % confettiColors.length];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(game.menuTime * 3 + i);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }

  drawCartoonButton(ctx, CANVAS_WIDTH / 2 - 110, 404, 180, 48, game.isEndless ? "再来一次" : "再玩一次", undefined, "#66BB6A");
  drawCartoonButton(ctx, CANVAS_WIDTH / 2 + 110, 404, 180, 48, "返回菜单", undefined, "#42A5F5");
}

function renderGameOverOverlay(game: Game) {
  const ctx = game.ctx;
  ctx.fillStyle = "rgba(128, 0, 0, 0.6)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const shake = Math.sin(game.menuTime * 12) * 2;
  ctx.font = "bold 42px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "#FFF";
  ctx.lineWidth = 5;
  ctx.strokeText("僵尸吃掉了你的脑子！", CANVAS_WIDTH / 2 + shake, 220);
  ctx.fillStyle = "#EF5350";
  ctx.fillText("僵尸吃掉了你的脑子！", CANVAS_WIDTH / 2 + shake, 220);

  ctx.font = "bold 18px sans-serif";
  ctx.fillStyle = "#FF7043";
  const msg = game.isEndless ? `坚持到了第 ${game.endlessWaveIndex} 波` : "再接再厉！";
  ctx.strokeStyle = "#FFF";
  ctx.lineWidth = 3;
  ctx.strokeText(msg, CANVAS_WIDTH / 2, 290);
  ctx.fillText(msg, CANVAS_WIDTH / 2, 290);

  drawCartoonButton(ctx, CANVAS_WIDTH / 2 - 110, 404, 180, 48, "重试", undefined, "#66BB6A");
  drawCartoonButton(ctx, CANVAS_WIDTH / 2 + 110, 404, 180, 48, "返回菜单", undefined, "#FF7043");
}

function renderHelp(game: Game) {
  const ctx = game.ctx;
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, "#E1F5FE");
  grad.addColorStop(1, "#C8E6C9");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 云朵
  drawCloud(ctx, 120, 40, 25);
  drawCloud(ctx, 500, 55, 30);
  drawCloud(ctx, 750, 35, 20);

  ctx.font = "bold 32px sans-serif";
  ctx.fillStyle = "#4CAF50";
  ctx.textAlign = "center";
  ctx.strokeStyle = "#FFF";
  ctx.lineWidth = 4;
  ctx.strokeText("游戏帮助", CANVAS_WIDTH / 2, 60);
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
      ctx.fillStyle = "#FF7043";
      ctx.font = "bold 16px sans-serif";
    } else {
      ctx.fillStyle = "#37474F";
      ctx.font = "14px sans-serif";
    }
    ctx.fillText(line, 60, y);
    y += line === "" ? 8 : 22;
  }

  drawCartoonButton(ctx, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 60, 160, 44, "返回", undefined, "#FF7043");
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

function drawCartoonButton(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, text: string, _hover?: boolean, color = "#66BB6A") {
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.save();
  // 3D 卡通按钮效果
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  roundRect(ctx, x + 2, y + 3, w, h, 12);
  ctx.fill();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, color);
  grad.addColorStop(1, shadeColor(color, -30));
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  // 高光
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  roundRect(ctx, x + 2, y + 2, w - 4, h / 2 - 2, 10);
  ctx.fill();
  // 描边
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  // 文字
  ctx.fillStyle = "#FFF";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  ctx.lineWidth = 2;
  ctx.strokeText(text, cx, cy + 1);
  ctx.fillText(text, cx, cy + 1);
  ctx.restore();
}

function shadeColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xFF) + percent));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xFF) + percent));
  const b = Math.max(0, Math.min(255, (num & 0xFF) + percent));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function drawCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.fillStyle = "#FFF";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.arc(cx - r * 0.8, cy + r * 0.2, r * 0.7, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.8, cy + r * 0.2, r * 0.7, 0, Math.PI * 2);
  ctx.arc(cx - r * 0.4, cy - r * 0.5, r * 0.6, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.4, cy - r * 0.4, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCartoonFlower(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  // 茎
  ctx.strokeStyle = "#388E3C";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 20);
  ctx.stroke();
  // 花瓣
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // 花心
  ctx.fillStyle = "#FFD54F";
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawMenuButton(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, text: string, hover = false) {
  drawCartoonButton(ctx, cx, cy, w, h, text, hover);
}

function drawLevelButton(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, level: { id: number; name: string; desc: string }, locked: boolean, hover: boolean) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (locked) {
    grad.addColorStop(0, "#CFD8DC");
    grad.addColorStop(1, "#B0BEC5");
  } else {
    grad.addColorStop(0, hover ? "#81C784" : "#66BB6A");
    grad.addColorStop(1, "#4CAF50");
  }
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  // 卡通描边
  ctx.strokeStyle = locked ? "#90A4AE" : "#2E7D32";
  ctx.lineWidth = 2;
  ctx.stroke();
  // 高光
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  roundRect(ctx, x + 2, y + 2, w - 4, h / 2 - 2, 8);
  ctx.fill();

  ctx.fillStyle = locked ? "#78909C" : "#FFF";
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
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    const shortDesc = level.desc.length > 14 ? level.desc.slice(0, 14) + "…" : level.desc;
    ctx.fillText(shortDesc, x + w / 2, y + h / 2 + 10);
  }
  ctx.restore();
}

function drawPlantCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, def: { name: string; cost: number; color: string; type: string }, selected: boolean, affordable: boolean, cooldown: number) {
  ctx.save();
  ctx.globalAlpha = affordable ? 1 : 0.45;
  // 卡通卡片背景
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, selected ? "#FFF9C4" : "#FFF8E1");
  grad.addColorStop(1, "#FFECB3");
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = selected ? "#FF7043" : "#BCAAA4";
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.stroke();
  // 高光
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  roundRect(ctx, x + 2, y + 2, w - 4, h / 2 - 2, 8);
  ctx.fill();

  // 植物预览
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 22, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 名字
  ctx.fillStyle = "#37474F";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const shortName = def.name.length > 4 ? def.name.slice(0, 4) : def.name;
  ctx.fillText(shortName, x + w / 2, y + 44);

  // 花费（带小太阳图标）
  ctx.fillStyle = "#F57F17";
  ctx.font = "bold 10px sans-serif";
  ctx.fillText("☀" + def.cost, x + w / 2, y + 55);

  // 冷却遮罩
  if (cooldown > 0) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = "#90A4AE";
    const maxCd = 30;
    const ratio = Math.min(1, cooldown / maxCd);
    roundRect(ctx, x + 2, y + 2, w - 4, (h - 4) * ratio, 8);
    ctx.fill();
  }

  if (selected) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#FF7043";
    ctx.lineWidth = 2.5;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShovel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, selected: boolean) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, selected ? "#FFE0B2" : "#FFF3E0");
  grad.addColorStop(1, "#FFCC80");
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = selected ? "#FF7043" : "#BCAAA4";
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.stroke();
  // 铲子图标（卡通）
  ctx.strokeStyle = "#5D4037";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 10, y + h / 2 + 10);
  ctx.lineTo(x + w / 2 + 8, y + h / 2 - 8);
  ctx.stroke();
  ctx.fillStyle = "#9E9E9E";
  ctx.strokeStyle = "#616161";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + w / 2 + 8, y + h / 2 - 8, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#37474F";
  ctx.font = "bold 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("铲子", x + w / 2, y + h - 8);
  ctx.restore();
}

function drawSunIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  grad.addColorStop(0, "#FFF176");
  grad.addColorStop(1, "#FFD54F");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#F9A825";
  ctx.lineWidth = 2;
  ctx.stroke();
  // 光芒
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3));
    ctx.lineTo(cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8));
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
