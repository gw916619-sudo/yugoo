// 游戏渲染器：绘制菜单、地图、对局、结算等场景

import type { Tile, LevelConfig, SaveData } from "./types";
import { TileType, SpecialType, Scene } from "./types";
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  BOARD_X,
  BOARD_Y,
  BOARD_COLS,
  BOARD_ROWS,
  CELL_SIZE,
  TILE_COLORS,
  THEME,
  WORLDS,
} from "./config";
import { isLevelUnlocked, getLevelsByWorld } from "./levels";
import type { Game } from "./index";

// ===== 通用工具 =====

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPillButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  opts: { color?: string; textColor?: string; fontSize?: number; shadow?: boolean; hovered?: boolean } = {},
): void {
  const color = opts.color ?? THEME.primary;
  const textColor = opts.textColor ?? THEME.textPrimary;
  const fontSize = opts.fontSize ?? 28;
  const r = h / 2;

  if (opts.shadow !== false) {
    ctx.fillStyle = shadeColor(color, -40);
    roundRect(ctx, x, y + 4, w, h, r);
    ctx.fill();
  }

  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();

  // 顶部高光
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, "rgba(255,255,255,0.35)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.05)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();

  ctx.fillStyle = textColor;
  ctx.font = `bold ${fontSize}px "Baloo 2", "ZCOOL KuaiLe", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
}

function shadeColor(color: string, percent: number): string {
  const num = parseInt(color.replace("#", ""), 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + percent));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + percent));
  const b = Math.max(0, Math.min(255, (num & 0xff) + percent));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

// ===== 菜单场景 =====

export function drawMenu(ctx: CanvasRenderingContext2D, time: number): void {
  // 背景渐变
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, "#6A1B9A");
  grad.addColorStop(0.5, "#8E24AA");
  grad.addColorStop(1, "#4A148C");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 漂浮的云朵装饰
  drawClouds(ctx, time);

  // 星星装饰
  drawStars(ctx, time);

  // 标题
  const titleY = 320 + Math.sin(time * 2) * 10;
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, titleY);
  const titleScale = 1 + Math.sin(time * 3) * 0.03;
  ctx.scale(titleScale, titleScale);

  // 标题文字（描边 + 填充）
  ctx.font = 'bold 72px "Baloo 2", "ZCOOL KuaiLe", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = THEME.primaryDark;
  ctx.lineWidth = 10;
  ctx.lineJoin = "round";
  ctx.strokeText("糖果消消乐", 0, 0);
  ctx.fillStyle = THEME.highlight;
  ctx.fillText("糖果消消乐", 0, 0);

  // 副标题
  ctx.font = 'bold 28px "Baloo 2", "ZCOOL KuaiLe", sans-serif';
  ctx.fillStyle = THEME.textSecondary;
  ctx.fillText("— 花之冒险 —", 0, 70);
  ctx.restore();

  // 装饰动物
  drawMenuCharacters(ctx, time);

  // 开始按钮
  const btnW = 320;
  const btnH = 80;
  const btnX = (CANVAS_WIDTH - btnW) / 2;
  const btnY = 780;
  const breath = 1 + Math.sin(time * 2.5) * 0.03;
  ctx.save();
  ctx.translate(btnX + btnW / 2, btnY + btnH / 2);
  ctx.scale(breath, breath);
  ctx.translate(-(btnX + btnW / 2), -(btnY + btnH / 2));
  drawPillButton(ctx, btnX, btnY, btnW, btnH, "开始游戏", {
    fontSize: 36,
  });
  ctx.restore();

  // 提示文字
  ctx.fillStyle = THEME.textSecondary;
  ctx.font = '20px "Noto Sans SC", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("点击任意位置开始", CANVAS_WIDTH / 2, 920);

  // 版本号
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.font = '16px "Noto Sans SC", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("v1.0 · Made with ❤", CANVAS_WIDTH / 2, CANVAS_HEIGHT - 40);
}

function drawClouds(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
  for (let i = 0; i < 5; i++) {
    const x = ((i * 180 + time * 20) % (CANVAS_WIDTH + 200)) - 100;
    const y = 100 + i * 80;
    drawCloud(ctx, x, y, 40 + i * 5);
  }
  ctx.restore();
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.beginPath();
  ctx.arc(x, y, size * 0.7, 0, Math.PI * 2);
  ctx.arc(x + size * 0.6, y - size * 0.2, size * 0.6, 0, Math.PI * 2);
  ctx.arc(x + size * 1.1, y, size * 0.7, 0, Math.PI * 2);
  ctx.arc(x + size * 0.6, y + size * 0.3, size * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawStars(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.save();
  for (let i = 0; i < 30; i++) {
    const x = (i * 97) % CANVAS_WIDTH;
    const y = (i * 53) % 400;
    const twinkle = Math.sin(time * 3 + i) * 0.5 + 0.5;
    ctx.globalAlpha = 0.3 + twinkle * 0.6;
    ctx.fillStyle = i % 3 === 0 ? THEME.gold : THEME.highlight;
    drawStar(ctx, x, y, 3 + twinkle * 2, 5);
  }
  ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, spikes: number): void {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const radius = i % 2 === 0 ? r : r * 0.4;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawMenuCharacters(ctx: CanvasRenderingContext2D, time: number): void {
  const characters = [
    { x: 100, y: 650, type: TileType.Red },
    { x: 220, y: 680, type: TileType.Orange },
    { x: 340, y: 650, type: TileType.Yellow },
    { x: 460, y: 680, type: TileType.Green },
    { x: 580, y: 650, type: TileType.Blue },
  ];
  for (let i = 0; i < characters.length; i++) {
    const c = characters[i];
    const bob = Math.sin(time * 2 + i * 0.5) * 5;
    drawCandyTile(ctx, c.x, c.y + bob, 44, c.type, SpecialType.None);
  }
}

// ===== 世界地图 =====

export function drawWorldMap(
  ctx: CanvasRenderingContext2D,
  game: Game,
  time: number,
): void {
  // 背景
  const world = WORLDS[(game.currentWorldView - 1) % WORLDS.length];
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, world.bg1);
  grad.addColorStop(1, world.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 顶部栏
  drawTopBar(ctx, game.save, world.name);

  // 世界切换按钮
  drawWorldSwitcher(ctx, game.currentWorldView, time);

  // 路径
  drawPath(ctx, game, time);

  // 关卡节点
  const levels = getLevelsByWorld(game.currentWorldView);
  for (const level of levels) {
    const pos = getLevelNodePosition(level.indexInWorld, levels.length);
    drawLevelNode(ctx, game, level, pos.x, pos.y, time);
  }

  // 底部道具栏
  drawPropsBar(ctx, game);
}

function drawTopBar(ctx: CanvasRenderingContext2D, save: SaveData, worldName: string): void {
  // 面板
  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  roundRect(ctx, 20, 20, CANVAS_WIDTH - 40, 80, 20);
  ctx.fill();

  // 世界名
  ctx.fillStyle = THEME.textPrimary;
  ctx.font = 'bold 32px "Baloo 2", "ZCOOL KuaiLe", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(worldName, 50, 60);

  // 星星数
  ctx.fillStyle = THEME.gold;
  ctx.font = 'bold 28px "Baloo 2", sans-serif';
  ctx.textAlign = "right";
  const starText = `⭐ ${save.totalStars}`;
  ctx.fillText(starText, CANVAS_WIDTH - 50, 60);
}

function drawWorldSwitcher(ctx: CanvasRenderingContext2D, current: number, time: number): void {
  const y = 130;
  const tabW = 100;
  const gap = 15;
  const totalW = WORLDS.length * tabW + (WORLDS.length - 1) * gap;
  const startX = (CANVAS_WIDTH - totalW) / 2;

  for (let i = 0; i < WORLDS.length; i++) {
    const x = startX + i * (tabW + gap);
    const isCurrent = i + 1 === current;
    ctx.fillStyle = isCurrent ? THEME.primary : "rgba(255,255,255,0.25)";
    roundRect(ctx, x, y, tabW, 44, 12);
    ctx.fill();
    ctx.fillStyle = THEME.textPrimary;
    ctx.font = `${isCurrent ? "bold " : ""}16px "Noto Sans SC", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(WORLDS[i].icon, x + tabW / 2, y + 22);
  }
}

function getLevelNodePosition(index: number, total: number): { x: number; y: number } {
  const startY = 250;
  const endY = CANVAS_HEIGHT - 200;
  const stepY = (endY - startY) / (total - 1 || 1);
  const y = startY + (index - 1) * stepY;
  // 蜿蜒 S 形路径
  const phase = ((index - 1) / (total - 1 || 1)) * Math.PI * 2;
  const amplitude = 140;
  const x = CANVAS_WIDTH / 2 + Math.sin(phase) * amplitude;
  return { x, y };
}

function drawPath(ctx: CanvasRenderingContext2D, game: Game, time: number): void {
  const levels = getLevelsByWorld(game.currentWorldView);
  if (levels.length < 2) return;

  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.setLineDash([20, 15]);
  ctx.lineDashOffset = -time * 30;

  ctx.beginPath();
  for (let i = 0; i < levels.length; i++) {
    const pos = getLevelNodePosition(levels[i].indexInWorld, levels.length);
    if (i === 0) ctx.moveTo(pos.x, pos.y);
    else ctx.lineTo(pos.x, pos.y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawLevelNode(
  ctx: CanvasRenderingContext2D,
  game: Game,
  level: LevelConfig,
  x: number,
  y: number,
  time: number,
): void {
  const unlocked = isLevelUnlocked(level, game.save);
  const stars = game.save.levelStars[level.id] ?? 0;
  const isCurrent =
    level.world === game.save.currentWorld &&
    level.indexInWorld === game.save.currentIndex;

  // 光圈（当前关）
  if (isCurrent) {
    const pulse = Math.sin(time * 3) * 0.2 + 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "rgba(255, 213, 79, 0.4)";
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 节点圆形
  const r = 42;
  if (unlocked) {
    const grad = ctx.createRadialGradient(x - 10, y - 10, 10, x, y, r);
    grad.addColorStop(0, "#FFF59D");
    grad.addColorStop(1, THEME.primary);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = "#9E9E9E";
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // 描边
  ctx.strokeStyle = unlocked ? "#FFFFFF" : "#616161";
  ctx.lineWidth = 4;
  ctx.stroke();

  // 关卡编号或锁
  ctx.fillStyle = unlocked ? THEME.textPrimary : "#EEEEEE";
  ctx.font = 'bold 28px "Baloo 2", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (!unlocked) {
    ctx.fillText("🔒", x, y);
  } else {
    ctx.fillText(`${level.id}`, x, y);
  }

  // 星星
  if (stars > 0) {
    const starY = y + r + 12;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < stars ? THEME.gold : "rgba(255,255,255,0.3)";
      ctx.font = '20px sans-serif';
      ctx.fillText("★", x - 22 + i * 22, starY);
    }
  }
}

function drawPropsBar(ctx: CanvasRenderingContext2D, game: Game): void {
  const y = CANVAS_HEIGHT - 120;
  const propW = 100;
  const gap = 40;
  const props = [
    { key: "shuffle" as const, icon: "🔀", label: "洗牌" },
    { key: "hint" as const, icon: "💡", label: "提示" },
  ];
  const totalW = props.length * propW + (props.length - 1) * gap;
  const startX = (CANVAS_WIDTH - totalW) / 2;

  for (let i = 0; i < props.length; i++) {
    const x = startX + i * (propW + gap);
    const p = props[i];
    const count = game.save.props[p.key];

    // 按钮背景
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    roundRect(ctx, x, y, propW, 90, 16);
    ctx.fill();

    // 图标
    ctx.font = '40px sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.icon, x + propW / 2, y + 35);

    // 数量角标
    ctx.fillStyle = THEME.primary;
    ctx.beginPath();
    ctx.arc(x + propW - 8, y + 8, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = THEME.textPrimary;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`${count}`, x + propW - 8, y + 9);

    // 标签
    ctx.fillStyle = THEME.textPrimary;
    ctx.font = '14px "Noto Sans SC", sans-serif';
    ctx.fillText(p.label, x + propW / 2, y + 75);
  }
}

// ===== 对局场景 =====

export function drawPlaying(ctx: CanvasRenderingContext2D, game: Game, time: number): void {
  // 背景
  const world = WORLDS[(game.currentLevel.world - 1) % WORLDS.length];
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, world.bg1);
  grad.addColorStop(1, world.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawPlayingTopBar(ctx, game, time);
  drawBoard(ctx, game, time);
  drawPropsBar(ctx, game);
  drawComboText(ctx, game, time);
}

function drawPlayingTopBar(ctx: CanvasRenderingContext2D, game: Game, time: number): void {
  // 顶部面板
  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  roundRect(ctx, 20, 16, CANVAS_WIDTH - 40, 240, 20);
  ctx.fill();

  // 关卡名
  ctx.fillStyle = THEME.textPrimary;
  ctx.font = 'bold 24px "Baloo 2", "ZCOOL KuaiLe", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`关卡 ${game.currentLevel.id} · ${game.currentLevel.name}`, CANVAS_WIDTH / 2, 48);

  // 目标
  const goals = game.currentLevel.goals;
  const goalY = 110;
  const goalW = 90;
  const totalW = goals.length * goalW + (goals.length - 1) * 12;
  const startX = (CANVAS_WIDTH - totalW) / 2;
  for (let i = 0; i < goals.length; i++) {
    const g = goals[i];
    const x = startX + i * (goalW + 12);
    // 目标图标背景
    ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
    roundRect(ctx, x, goalY - 30, goalW, 70, 12);
    ctx.fill();

    ctx.font = '32px sans-serif';
    ctx.textAlign = "center";
    if (g.type === "score") {
      ctx.fillStyle = THEME.gold;
      ctx.fillText("🎯", x + goalW / 2, goalY);
      ctx.fillStyle = THEME.textPrimary;
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`${game.score}`, x + goalW / 2, goalY + 30);
    } else {
      const tileType = g.tileType ?? TileType.Red;
      drawCandyTile(ctx, x + goalW / 2, goalY, 18, tileType as TileType, SpecialType.None);
      ctx.fillStyle = THEME.textPrimary;
      ctx.font = 'bold 20px sans-serif';
      const remaining = Math.max(0, g.remaining);
      ctx.fillText(`${remaining}`, x + goalW / 2, goalY + 30);
    }
  }

  // 剩余步数/时间
  const limitY = 215;
  const limitText =
    game.currentLevel.limit.type === "steps"
      ? `剩余步数`
      : `剩余时间`;
  const limitValue =
    game.currentLevel.limit.type === "steps"
      ? `${game.remaining}`
      : `${Math.ceil(game.remaining / 1000)}s`;

  ctx.fillStyle = THEME.textSecondary;
  ctx.font = '18px "Noto Sans SC", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(limitText, CANVAS_WIDTH / 2, limitY - 15);

  ctx.fillStyle = game.remaining <= 5 ? THEME.danger : THEME.highlight;
  ctx.font = 'bold 44px "Baloo 2", sans-serif';
  ctx.fillText(limitValue, CANVAS_WIDTH / 2, limitY + 20);
}

function drawBoard(ctx: CanvasRenderingContext2D, game: Game, time: number): void {
  const { board } = game;

  // 棋盘外框
  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  roundRect(
    ctx,
    BOARD_X - 10,
    BOARD_Y - 10,
    BOARD_COLS * CELL_SIZE + 20,
    BOARD_ROWS * CELL_SIZE + 20,
    16,
  );
  ctx.fill();

  // 棋盘格子背景（深浅交替）
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      if (!board.inBounds(r, c)) continue;
      const { x, y } = board.cellToPixel(r, c);
      const isLight = (r + c) % 2 === 0;
      ctx.fillStyle = isLight ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.04)";
      ctx.fillRect(
        x - CELL_SIZE / 2,
        y - CELL_SIZE / 2,
        CELL_SIZE,
        CELL_SIZE,
      );
    }
  }

  // 绘制 tile
  const tiles: Tile[] = [];
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const t = board.grid[r][c];
      if (t) tiles.push(t);
    }
  }
  // 按选中排序，让选中的绘制在最上层
  tiles.sort((a, b) => (a.selected ? 1 : 0) - (b.selected ? 1 : 0));

  for (const t of tiles) {
    drawTileOnBoard(ctx, t, time);
  }
}

function drawTileOnBoard(ctx: CanvasRenderingContext2D, tile: Tile, time: number): void {
  ctx.save();

  // 缩放和透明度（用于消除动画）
  ctx.globalAlpha = tile.alpha;
  ctx.translate(tile.x, tile.y);
  ctx.scale(tile.scale, tile.scale);
  ctx.rotate(tile.rotation);
  ctx.translate(-tile.x, -tile.y);

  // 选中跳动
  let offsetY = 0;
  if (tile.selected) {
    offsetY = Math.sin(time * 8) * 3;
  }
  if (tile.hinted) {
    const pulse = Math.sin(time * 6) * 0.15 + 1;
    ctx.translate(tile.x, tile.y + offsetY);
    ctx.scale(pulse, pulse);
    ctx.translate(-tile.x, -(tile.y + offsetY));
  }

  // 绘制糖果主体
  drawCandyTile(ctx, tile.x, tile.y + offsetY, CELL_SIZE * 0.42, tile.type, tile.special);

  // 冰块覆盖
  if (tile.ice > 0) {
    ctx.globalAlpha = 0.5 + tile.ice * 0.15;
    ctx.strokeStyle = "#B3E5FC";
    ctx.lineWidth = 3;
    roundRect(
      ctx,
      tile.x - CELL_SIZE * 0.45,
      tile.y - CELL_SIZE * 0.45 + offsetY,
      CELL_SIZE * 0.9,
      CELL_SIZE * 0.9,
      8,
    );
    ctx.stroke();
    // 冰霜高光
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tile.x - CELL_SIZE * 0.3, tile.y - CELL_SIZE * 0.3 + offsetY);
    ctx.lineTo(tile.x - CELL_SIZE * 0.15, tile.y - CELL_SIZE * 0.3 + offsetY);
    ctx.stroke();
  }

  // 藤蔓
  if (tile.vine > 0) {
    ctx.strokeStyle = "#4CAF50";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const x1 = tile.x + Math.cos(a) * CELL_SIZE * 0.35;
      const y1 = tile.y + Math.sin(a) * CELL_SIZE * 0.35 + offsetY;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(a) * 8, y1 + Math.sin(a) * 8);
    }
    ctx.stroke();
  }

  // 笼子
  if (tile.caged) {
    ctx.strokeStyle = "#757575";
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(tile.x + i * 10, tile.y - CELL_SIZE * 0.4 + offsetY);
      ctx.lineTo(tile.x + i * 10, tile.y + CELL_SIZE * 0.4 + offsetY);
      ctx.stroke();
    }
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(tile.x - CELL_SIZE * 0.4, tile.y + i * 10 + offsetY);
      ctx.lineTo(tile.x + CELL_SIZE * 0.4, tile.y + i * 10 + offsetY);
      ctx.stroke();
    }
  }

  // 选中光圈
  if (tile.selected) {
    ctx.strokeStyle = THEME.highlight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(tile.x, tile.y + offsetY, CELL_SIZE * 0.46, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// 绘制单个糖果/动物
export function drawCandyTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  type: TileType,
  special: SpecialType,
): void {
  const color = TILE_COLORS[type];

  // 底部阴影
  ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fill();

  // 主体渐变
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  grad.addColorStop(0, color.light);
  grad.addColorStop(0.4, color.main);
  grad.addColorStop(1, color.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // 高光
  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.25, r * 0.15, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();

  // 特殊元素标记
  if (special !== SpecialType.None) {
    drawSpecialMark(ctx, x, y, r, special);
  }
}

function drawSpecialMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  special: SpecialType,
): void {
  ctx.save();
  if (special === SpecialType.LineH) {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y);
    ctx.lineTo(x + r * 0.7, y);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    ctx.moveTo(x + r * 0.7, y);
    ctx.lineTo(x + r * 0.5, y - 5);
    ctx.lineTo(x + r * 0.5, y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y);
    ctx.lineTo(x - r * 0.5, y - 5);
    ctx.lineTo(x - r * 0.5, y + 5);
    ctx.closePath();
    ctx.fill();
  } else if (special === SpecialType.LineV) {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.7);
    ctx.lineTo(x, y + r * 0.7);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.7);
    ctx.lineTo(x - 5, y + r * 0.5);
    ctx.lineTo(x + 5, y + r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.7);
    ctx.lineTo(x - 5, y - r * 0.5);
    ctx.lineTo(x + 5, y - r * 0.5);
    ctx.closePath();
    ctx.fill();
  } else if (special === SpecialType.AreaBlast) {
    ctx.strokeStyle = THEME.warning;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3);
      ctx.lineTo(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75);
      ctx.stroke();
    }
  } else if (special === SpecialType.ColorBomb) {
    const colors = ["#FF5A7A", "#FFA040", "#FFD84A", "#6ED36A", "#5AA8FF", "#C87CE8"];
    for (let i = 0; i < colors.length; i++) {
      const a1 = (i * Math.PI * 2) / colors.length;
      const a2 = ((i + 1) * Math.PI * 2) / colors.length;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, r * 0.75, a1, a2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.6, y - r * 0.1, r * 0.35, r * 0.2, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + r * 0.6, y - r * 0.1, r * 0.35, r * 0.2, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawComboText(ctx: CanvasRenderingContext2D, game: Game, time: number): void {
  if (!game.comboText || game.comboTextElapsed > 1.2) return;
  const progress = game.comboTextElapsed / 1.2;
  const scale = 1 + Math.sin(progress * Math.PI) * 0.3;
  const alpha = progress < 0.3 ? progress / 0.3 : 1 - (progress - 0.3) / 0.7;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.4);
  ctx.scale(scale, scale);
  ctx.font = 'bold 72px "Baloo 2", "ZCOOL KuaiLe", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = THEME.primaryDark;
  ctx.lineWidth = 8;
  ctx.lineJoin = "round";
  ctx.strokeText(game.comboText, 0, 0);
  ctx.fillStyle = THEME.highlight;
  ctx.fillText(game.comboText, 0, 0);
  ctx.restore();
}

// ===== 结算场景 =====

export function drawResult(
  ctx: CanvasRenderingContext2D,
  game: Game,
  time: number,
): void {
  const world = WORLDS[(game.currentLevel.world - 1) % WORLDS.length];
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, world.bg1);
  grad.addColorStop(1, world.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const panelW = 560;
  const panelH = 720;
  const panelX = (CANVAS_WIDTH - panelW) / 2;
  const panelY = 200;

  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  roundRect(ctx, panelX + 6, panelY + 6, panelW, panelH, 30);
  ctx.fill();

  const panelGrad = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
  panelGrad.addColorStop(0, THEME.bgMedium);
  panelGrad.addColorStop(1, THEME.bgDark);
  ctx.fillStyle = panelGrad;
  roundRect(ctx, panelX, panelY, panelW, panelH, 30);
  ctx.fill();

  ctx.strokeStyle = THEME.primaryLight;
  ctx.lineWidth = 3;
  roundRect(ctx, panelX, panelY, panelW, panelH, 30);
  ctx.stroke();

  if (game.result === "win") {
    drawWinResult(ctx, game, time, panelX, panelY, panelW, panelH);
  } else {
    drawLoseResult(ctx, game, time, panelX, panelY, panelW, panelH);
  }
}

function drawWinResult(
  ctx: CanvasRenderingContext2D,
  game: Game,
  time: number,
  px: number,
  py: number,
  pw: number,
  ph: number,
): void {
  ctx.fillStyle = THEME.highlight;
  ctx.font = 'bold 48px "Baloo 2", "ZCOOL KuaiLe", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("关卡通过！", px + pw / 2, py + 70);

  const stars = game.resultStars ?? 0;
  const starY = py + 180;
  for (let i = 0; i < 3; i++) {
    const delay = i * 0.3;
    const elapsed = game.resultElapsed - delay;
    let scale = 0;
    if (elapsed > 0) {
      scale = Math.min(1, elapsed / 0.3);
      scale = 1 - Math.pow(1 - scale, 3);
    }
    const cx = px + pw / 2 + (i - 1) * 80;
    ctx.save();
    ctx.translate(cx, starY);
    ctx.scale(scale, scale);
    ctx.fillStyle = i < stars ? THEME.gold : "rgba(255,255,255,0.3)";
    drawStar(ctx, 0, 0, 40, 5);
    if (i < stars) {
      ctx.strokeStyle = "#FFF59D";
      ctx.lineWidth = 3;
      drawStarPath(ctx, 0, 0, 40, 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.fillStyle = THEME.textPrimary;
  ctx.font = 'bold 28px "Noto Sans SC", sans-serif';
  ctx.fillText("得分", px + pw / 2, py + 280);

  ctx.fillStyle = THEME.highlight;
  ctx.font = 'bold 56px "Baloo 2", sans-serif';
  const displayScore = Math.floor(Math.min(game.score, game.score * Math.min(1, game.resultElapsed / 1.5)));
  ctx.fillText(`${displayScore}`, px + pw / 2, py + 340);

  const btnY = py + ph - 160;
  drawPillButton(ctx, px + 40, btnY, pw - 80, 70, "下一关", {
    color: THEME.success,
    fontSize: 30,
  });
  drawPillButton(ctx, px + 40, btnY + 90, pw - 80, 60, "返回地图", {
    color: THEME.primary,
    fontSize: 24,
  });
}

function drawStarPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, spikes: number): void {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const radius = i % 2 === 0 ? r : r * 0.4;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawLoseResult(
  ctx: CanvasRenderingContext2D,
  game: Game,
  time: number,
  px: number,
  py: number,
  pw: number,
  ph: number,
): void {
  ctx.fillStyle = THEME.warning;
  ctx.font = 'bold 48px "Baloo 2", "ZCOOL KuaiLe", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("可惜失败了", px + pw / 2, py + 70);

  ctx.font = '120px sans-serif';
  ctx.fillText("😢", px + pw / 2, py + 220);

  ctx.fillStyle = THEME.textSecondary;
  ctx.font = '24px "Noto Sans SC", sans-serif';
  ctx.fillText(
    game.currentLevel.limit.type === "steps" ? "步数用完了" : "时间到了",
    px + pw / 2,
    py + 340,
  );
  ctx.fillText(`本关得分：${game.score}`, px + pw / 2, py + 380);

  const btnY = py + ph - 160;
  drawPillButton(ctx, px + 40, btnY, pw - 80, 70, "再试一次", {
    color: THEME.primary,
    fontSize: 30,
  });
  drawPillButton(ctx, px + 40, btnY + 90, pw - 80, 60, "返回地图", {
    color: THEME.bgLight,
    fontSize: 24,
  });
}
