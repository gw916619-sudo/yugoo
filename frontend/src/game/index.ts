// 游戏主类：状态机、场景切换、对局逻辑

import {
  Scene,
  PlayState,
  SpecialType,
  GoalType,
  TileType,
  type LevelConfig,
  type SaveData,
  type MatchGroup,
} from "./types";
import { Board } from "./board";
import { TweenManager, Ease } from "./tween";
import { ParticleSystem } from "./particles";
import { AudioManager } from "./audio";
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  ANIM,
  SCORE,
  THEME,
  WORLDS,
  COMBO_TEXT,
  TILE_COLORS,
} from "./config";
import { getLevelById, getLevelsByWorld, isLevelUnlocked, isWorldUnlocked } from "./levels";
import { loadSave, writeSave, completeLevel, useProp } from "./storage";
import {
  drawMenu,
  drawWorldMap,
  drawPlaying,
  drawResult,
} from "./renderer";

export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  scene: Scene = Scene.Menu;
  save: SaveData;

  // 世界地图视角
  currentWorldView = 1;

  // 对局相关
  currentLevel!: LevelConfig;
  board!: Board;
  playState: PlayState = PlayState.Idle;
  score = 0;
  remaining = 0; // 剩余步数或毫秒
  cascade = 0; // 当前连锁级别
  comboText: string | null = null;
  comboTextElapsed = 0;

  // 选中 tile
  selectedTile: { r: number; c: number } | null = null;
  swapAnim: { from: { r: number; c: number }; to: { r: number; c: number } } | null = null;

  // 结果
  result: "win" | "lose" | null = null;
  resultStars: number | null = null;
  resultElapsed = 0;

  // 系统
  tweens: TweenManager = new TweenManager();
  particles: ParticleSystem = new ParticleSystem();
  audio: AudioManager = new AudioManager();

  // 计时
  lastTime = 0;
  running = true;
  time = 0; // 累计时间，用于动画

  // 提示
  hintTiles: Array<{ r: number; c: number }> = [];
  hintElapsed = 0;
  autoHintTimer = 0;

  // 洗牌中
  shuffleAnimElapsed = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("无法获取 2D 上下文");
    this.ctx = ctx;
    this.save = loadSave();
    this.currentWorldView = this.save.currentWorld;
  }

  // 主循环每帧
  step(dt: number): void {
    if (!this.running) return;
    this.time += dt;
    this.tweens.update(dt);
    this.particles.update(dt);

    if (this.comboText) {
      this.comboTextElapsed += dt;
      if (this.comboTextElapsed > 1.2) this.comboText = null;
    }

    if (this.scene === Scene.Playing) {
      this.stepPlaying(dt);
    } else if (this.scene === Scene.Result) {
      this.resultElapsed += dt;
    }
  }

  private stepPlaying(dt: number): void {
    // 限时关卡倒计时
    if (
      this.currentLevel.limit.type === "time" &&
      this.playState === PlayState.Idle
    ) {
      this.remaining -= dt * 1000;
      if (this.remaining <= 0) {
        this.remaining = 0;
        this.endPlay(false);
        return;
      }
    }

    // 提示高亮动画
    if (this.hintTiles.length > 0) {
      this.hintElapsed += dt;
      if (this.hintElapsed > 2.5) {
        this.clearHint();
      }
    }

    // 自动提示（闲置 5 秒后）
    if (this.playState === PlayState.Idle) {
      this.autoHintTimer += dt;
      if (this.autoHintTimer > 5 && this.hintTiles.length === 0) {
        this.showHint();
      }
    } else {
      this.autoHintTimer = 0;
    }

    switch (this.playState) {
      case PlayState.Swapping:
        this.updateSwapping();
        break;
      case PlayState.Matching:
        this.updateMatching();
        break;
      case PlayState.Falling:
        this.updateFalling();
        break;
      case PlayState.Refilling:
        this.updateRefilling();
        break;
      case PlayState.Shuffling:
        this.updateShuffling(dt);
        break;
      case PlayState.BombResolve:
        this.updateBombResolve();
        break;
    }
  }

  // ===== 对局流程 =====

  startLevel(levelId: number): void {
    const level = getLevelById(levelId);
    if (!level) return;
    this.currentLevel = level;
    this.board = new Board(level.rows, level.cols, level.tileTypes, level.shape);
    if (level.obstacles) this.board.applyObstacles(level.obstacles);
    if (level.collectibles) this.board.placeCollectibles(level.collectibles);
    this.score = 0;
    this.remaining =
      level.limit.type === "steps"
        ? level.limit.value
        : level.limit.value * 1000;
    this.cascade = 0;
    this.playState = PlayState.Idle;
    this.selectedTile = null;
    this.result = null;
    this.resultStars = null;
    this.resultElapsed = 0;
    this.comboText = null;
    this.hintTiles = [];
    this.autoHintTimer = 0;
    this.tweens.clear();
    this.particles.clear();
    this.scene = Scene.Playing;
  }

  // 玩家点击棋盘
  handleBoardClick(r: number, c: number): void {
    if (this.playState !== PlayState.Idle) return;
    if (!this.board.inBounds(r, c)) return;
    this.clearHint();
    this.autoHintTimer = 0;

    if (!this.selectedTile) {
      this.selectedTile = { r, c };
      const tile = this.board.getTile(r, c);
      if (tile) tile.selected = true;
      this.audio.playTap();
      return;
    }

    const sel = this.selectedTile;
    const prevTile = this.board.getTile(sel.r, sel.c);
    if (prevTile) prevTile.selected = false;

    if (sel.r === r && sel.c === c) {
      // 取消选择
      this.selectedTile = null;
      return;
    }

    if (this.board.isAdjacent(sel.r, sel.c, r, c)) {
      // 尝试交换
      this.trySwap(sel.r, sel.c, r, c);
    } else {
      // 选择新的
      this.selectedTile = { r, c };
      const tile = this.board.getTile(r, c);
      if (tile) tile.selected = true;
      this.audio.playTap();
    }
  }

  private trySwap(r1: number, c1: number, r2: number, c2: number): void {
    this.selectedTile = null;
    const t1 = this.board.getTile(r1, c1);
    const t2 = this.board.getTile(r2, c2);
    if (!t1 || !t2) return;

    // 魔法鸟特殊处理：与任意交换
    if (t1.special === SpecialType.ColorBomb || t2.special === SpecialType.ColorBomb) {
      this.startSwap(r1, c1, r2, c2, true);
      return;
    }

    // 普通交换：需要类型不同才允许（同色交换无意义）
    if (t1.type === t2.type && t1.special === SpecialType.None && t2.special === SpecialType.None) {
      // 还是允许交换，检测后会回弹
    }
    this.startSwap(r1, c1, r2, c2, false);
  }

  private startSwap(r1: number, c1: number, r2: number, c2: number, isBomb: boolean): void {
    this.playState = PlayState.Swapping;
    this.swapAnim = { from: { r: r1, c: c1 }, to: { r: r2, c: c2 } };
    (this as any)._swapIsBomb = isBomb;

    const t1 = this.board.getTile(r1, c1)!;
    const t2 = this.board.getTile(r2, c2)!;
    const target1 = this.board.cellToPixel(r2, c2);
    const target2 = this.board.cellToPixel(r1, c1);

    this.tweens.add({
      target: t1,
      props: { x: target1.x, y: target1.y },
      duration: ANIM.SWAP,
      easing: Ease.inOutQuad,
    });
    this.tweens.add({
      target: t2,
      props: { x: target2.x, y: target2.y },
      duration: ANIM.SWAP,
      easing: Ease.inOutQuad,
      onComplete: () => {
        // 交换数据
        this.board.swap(r1, c1, r2, c2);
        t1.x = target1.x;
        t1.y = target1.y;
        t2.x = target2.x;
        t2.y = target2.y;
        this.audio.playSwap();
        this.finishSwap(isBomb);
      },
    });
  }

  private finishSwap(isBomb: boolean): void {
    const { from, to } = this.swapAnim!;
    const t1 = this.board.getTile(to.r, to.c);
    const t2 = this.board.getTile(from.r, from.c);
    this.swapAnim = null;

    if (isBomb && (t1?.special === SpecialType.ColorBomb || t2?.special === SpecialType.ColorBomb)) {
      this.resolveBombSwap(from, to);
      return;
    }

    // 检查是否形成匹配
    const matches = this.board.findMatches();
    if (matches.length === 0) {
      // 回弹
      this.playState = PlayState.Swapping;
      const a = this.board.getTile(from.r, from.c)!;
      const b = this.board.getTile(to.r, to.c)!;
      this.board.swap(from.r, from.c, to.r, to.c);
      const targetA = this.board.cellToPixel(from.r, from.c);
      const targetB = this.board.cellToPixel(to.r, to.c);
      this.tweens.add({
        target: a,
        props: { x: targetA.x, y: targetA.y },
        duration: ANIM.SWAP_BACK,
        easing: Ease.outQuad,
      });
      this.tweens.add({
        target: b,
        props: { x: targetB.x, y: targetB.y },
        duration: ANIM.SWAP_BACK,
        easing: Ease.outQuad,
        onComplete: () => {
          this.audio.playInvalid();
          this.playState = PlayState.Idle;
        },
      });
      return;
    }

    // 扣步
    if (this.currentLevel.limit.type === "steps") {
      this.remaining--;
      if (this.remaining <= 0 && this.remaining < 0) this.remaining = 0;
    }

    // 开始匹配处理
    this.cascade = 1;
    this.processMatches(matches);
  }

  private resolveBombSwap(from: { r: number; c: number }, to: { r: number; c: number }): void {
    const bomb = this.board.getTile(to.r, to.c)?.special === SpecialType.ColorBomb
      ? { r: to.r, c: to.c }
      : { r: from.r, c: from.c };
    const other = bomb.r === to.r && bomb.c === to.c
      ? this.board.getTile(from.r, from.c)
      : this.board.getTile(to.r, to.c);

    // 扣步
    if (this.currentLevel.limit.type === "steps") {
      this.remaining = Math.max(0, this.remaining - 1);
    }

    if (!other) {
      this.playState = PlayState.Idle;
      return;
    }

    // 消除所有与 other 同色的 tile
    const targetType = other.type;
    const toRemove: Array<[number, number]> = [];
    for (let r = 0; r < this.board.rows; r++) {
      for (let c = 0; c < this.board.cols; c++) {
        const t = this.board.getTile(r, c);
        if (t && t.type === targetType) toRemove.push([r, c]);
      }
    }
    // 加上炸弹本身
    toRemove.push([bomb.r, bomb.c]);

    this.cascade = 1;
    this.resolveRemoval(toRemove, true);
  }

  private processMatches(matches: MatchGroup[]): void {
    this.playState = PlayState.Matching;

    // 计算得分
    let gained = 0;
    const allRemoved = new Set<string>();
    const specialsToCreate: Array<{ r: number; c: number; special: SpecialType; type: TileType }> = [];

    for (const g of matches) {
      // 基础分
      let base = SCORE.MATCH_3;
      if (g.length === 4) base = SCORE.MATCH_4;
      else if (g.length >= 5 && g.direction !== "lt") base = SCORE.MATCH_5;
      else if (g.direction === "lt") base = SCORE.MATCH_LT;
      gained += base;

      // 生成特殊元素
      const center = g.center;
      const centerTile = this.board.getTile(center[0], center[1]);
      if (!centerTile) continue;
      const type = centerTile.type;

      if (g.length === 4) {
        const special = g.direction === "h" ? SpecialType.LineH : SpecialType.LineV;
        specialsToCreate.push({ r: center[0], c: center[1], special, type });
      } else if (g.direction === "lt") {
        specialsToCreate.push({ r: center[0], c: center[1], special: SpecialType.AreaBlast, type });
      } else if (g.length >= 5) {
        specialsToCreate.push({ r: center[0], c: center[1], special: SpecialType.ColorBomb, type });
      }

      // 标记所有 tile 待移除
      for (const [r, c] of g.tiles) {
        allRemoved.add(`${r},${c}`);
        // 触发特殊元素
        const t = this.board.getTile(r, c);
        if (t && t.special !== SpecialType.None) {
          const extra = this.triggerSpecial(r, c);
          for (const [er, ec] of extra) allRemoved.add(`${er},${ec}`);
        }
      }
    }

    // 连锁加成
    const mult = Math.pow(SCORE.CASCADE_BONUS, this.cascade - 1);
    gained = Math.floor(gained * mult);
    this.score += gained;

    // 显示连击文字
    if (this.cascade >= 2) {
      const idx = Math.min(this.cascade - 1, COMBO_TEXT.length - 1);
      this.comboText = COMBO_TEXT[idx];
      this.comboTextElapsed = 0;
    }

    this.audio.playMatch(this.cascade);

    // 更新关卡目标（clear）
    for (const key of allRemoved) {
      const [r, c] = key.split(",").map(Number);
      const t = this.board.getTile(r, c);
      if (!t) continue;
      for (const g of this.currentLevel.goals) {
        if (g.type === GoalType.Clear && g.tileType === t.type) {
          g.remaining = Math.max(0, g.remaining - 1);
        }
      }
    }

    // 消除动画
    const removedArray: Array<[number, number]> = [];
    for (const key of allRemoved) {
      const [r, c] = key.split(",").map(Number);
      const t = this.board.getTile(r, c);
      if (t) {
        t.removing = true;
        removedArray.push([r, c]);
        this.tweens.add({
          target: t,
          props: { scale: 0, alpha: 0, rotation: Math.random() * 2 - 1 },
          duration: ANIM.ELIMINATE,
          easing: Ease.outQuad,
        });
        // 粒子
        const color = TILE_COLORS[t.type].main;
        this.particles.emit({
          x: t.x,
          y: t.y,
          count: 8,
          color,
          speed: 150,
          life: 0.6,
          size: 5,
        });
      }
    }

    // 处理障碍物
    const broken = this.board.processObstaclesAround(removedArray);
    for (const [r, c] of broken) {
      const t = this.board.getTile(r, c);
      if (t) {
        this.particles.emit({
          x: t.x,
          y: t.y,
          count: 6,
          colors: ["#B3E5FC", "#E1F5FE", "#FFFFFF"],
          speed: 100,
          life: 0.5,
        });
      }
    }

    // 等待消除动画完成后下落
    setTimeout(() => {
      // 创建特殊元素（放在要消除的位置中心）
      for (const s of specialsToCreate) {
        const t = this.board.getTile(s.r, s.c);
        if (t) {
          t.removing = false;
          t.scale = 1;
          t.alpha = 1;
          t.rotation = 0;
          t.special = s.special;
          // 如果特殊元素类型与要消除的类型不同，改类型（对 magic bird）
          if (s.special === SpecialType.ColorBomb) {
            // 保留原类型也可以，这里保留
          }
        }
      }
      // 清除已消除（保留特殊）
      this.board.clearRemoving();
      // 重力
      const gravityMoves = this.board.applyGravity();
      // 为每个下落的 tile 添加动画
      for (const move of gravityMoves) {
        const { tile } = move;
        const target = this.board.cellToPixel(tile.row, tile.col);
        const distance = Math.abs(move.toRow - move.fromRow);
        this.tweens.add({
          target: tile,
          props: { x: target.x, y: target.y },
          duration: Math.max(0.15, distance * 0.08),
          easing: Ease.inQuad,
        });
      }
      this.playState = PlayState.Falling;
    }, ANIM.ELIMINATE * 1000);
  }

  // 触发特殊元素
  private triggerSpecial(r: number, c: number): Array<[number, number]> {
    const tile = this.board.getTile(r, c);
    if (!tile || tile.special === SpecialType.None) return [];
    const affected: Array<[number, number]> = [];
    const special = tile.special;
    tile.special = SpecialType.None;

    if (special === SpecialType.LineH) {
      for (let cc = 0; cc < this.board.cols; cc++) {
        if (this.board.inBounds(r, cc)) affected.push([r, cc]);
      }
    } else if (special === SpecialType.LineV) {
      for (let rr = 0; rr < this.board.rows; rr++) {
        if (this.board.inBounds(rr, c)) affected.push([rr, c]);
      }
    } else if (special === SpecialType.AreaBlast) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (this.board.inBounds(nr, nc)) affected.push([nr, nc]);
        }
      }
    } else if (special === SpecialType.ColorBomb) {
      // 在普通匹配时触发 color bomb 比较罕见；通常由交换触发
      // 这里消除周围 3x3
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (this.board.inBounds(nr, nc)) affected.push([nr, nc]);
        }
      }
    }

    // 加分（波及每个元素）
    this.score += affected.length * SCORE.SPECIAL_HIT;
    this.audio.playSpecial();

    // 连锁触发其他特殊
    const final: Array<[number, number]> = [];
    for (const [ar, ac] of affected) {
      final.push([ar, ac]);
      const t = this.board.getTile(ar, ac);
      if (t && t.special !== SpecialType.None && !(ar === r && ac === c)) {
        const extra = this.triggerSpecial(ar, ac);
        final.push(...extra);
      }
    }
    return final;
  }

  private resolveRemoval(
    tiles: Array<[number, number]>,
    playSound = false,
  ): void {
    this.playState = PlayState.Matching;
    let gained = 0;
    const allRemoved = new Set<string>();

    for (const [r, c] of tiles) {
      const key = `${r},${c}`;
      if (allRemoved.has(key)) continue;
      allRemoved.add(key);
      const t = this.board.getTile(r, c);
      if (!t) continue;

      // 更新目标
      for (const g of this.currentLevel.goals) {
        if (g.type === GoalType.Clear && g.tileType === t.type) {
          g.remaining = Math.max(0, g.remaining - 1);
        }
      }

      gained += 30;

      // 触发特殊
      if (t.special !== SpecialType.None) {
        const extra = this.triggerSpecial(r, c);
        for (const [er, ec] of extra) allRemoved.add(`${er},${ec}`);
      }
    }

    this.score += gained;
    if (playSound) this.audio.playSpecial();

    // 动画
    for (const key of allRemoved) {
      const [r, c] = key.split(",").map(Number);
      const t = this.board.getTile(r, c);
      if (t) {
        t.removing = true;
        this.tweens.add({
          target: t,
          props: { scale: 0, alpha: 0 },
          duration: ANIM.ELIMINATE,
          easing: Ease.outQuad,
        });
        this.particles.emit({
          x: t.x,
          y: t.y,
          count: 8,
          color: TILE_COLORS[t.type].main,
        });
      }
    }

    setTimeout(() => {
      this.board.clearRemoving();
      const gravityMoves = this.board.applyGravity();
      for (const move of gravityMoves) {
        const { tile } = move;
        const target = this.board.cellToPixel(tile.row, tile.col);
        const distance = Math.abs(move.toRow - move.fromRow);
        this.tweens.add({
          target: tile,
          props: { x: target.x, y: target.y },
          duration: Math.max(0.15, distance * 0.08),
          easing: Ease.inQuad,
        });
      }
      this.playState = PlayState.Falling;
    }, ANIM.ELIMINATE * 1000);
  }

  private updateSwapping(): void {
    if (!this.tweens.isRunning()) {
      // 已在 onComplete 处理
    }
  }

  private updateMatching(): void {
    // 等待匹配动画完成
    if (!this.tweens.isRunning()) {
      // 已在 setTimeout 中转入 Falling
    }
  }

  private updateFalling(): void {
    // 等待所有下落动画完成
    if (this.tweens.isRunning()) return;

    // 检查是否有新匹配（连锁）
    const matches = this.board.findMatches();
    if (matches.length > 0) {
      this.cascade++;
      this.processMatches(matches);
      return;
    }

    // 检查是否有空位需要补充
    let needsRefill = false;
    for (let r = 0; r < this.board.rows && !needsRefill; r++) {
      for (let c = 0; c < this.board.cols && !needsRefill; c++) {
        if (this.board.inBounds(r, c) && !this.board.grid[r][c]) {
          needsRefill = true;
        }
      }
    }

    if (needsRefill) {
      const newTiles = this.board.refill();
      for (const t of newTiles) {
        const target = this.board.cellToPixel(t.row, t.col);
        this.tweens.add({
          target: t,
          props: { x: target.x, y: target.y },
          duration: 0.4,
          easing: Ease.bounce,
        });
      }
      // 保持在 Falling 状态，等待补充动画完成
      return;
    }

    // 无空位、无匹配 → 本回合结束
    this.finishTurn();
  }

  private updateRefilling(): void {
    // 已合并到 updateFalling 中
    if (!this.tweens.isRunning()) {
      this.playState = PlayState.Falling;
    }
  }

  private updateBombResolve(): void {
    if (!this.tweens.isRunning()) {
      this.finishTurn();
    }
  }

  private updateShuffling(dt: number): void {
    this.shuffleAnimElapsed += dt;
    if (this.shuffleAnimElapsed > 0.6) {
      this.shuffleAnimElapsed = 0;
      this.playState = PlayState.Idle;
      // 再次检查死局
      if (this.board.hasDeadlock()) {
        this.board.shuffle();
      }
    }
  }

  private finishTurn(): void {
    this.cascade = 0;
    this.clearHint();

    // 检查关卡目标
    if (this.checkWin()) {
      this.endPlay(true);
      return;
    }

    // 检查失败（步数耗尽或时间耗尽，但目标未完成）
    if (this.currentLevel.limit.type === "steps" && this.remaining <= 0) {
      this.endPlay(false);
      return;
    }

    // 死局检测
    if (this.board.hasDeadlock()) {
      this.playState = PlayState.Shuffling;
      this.shuffleAnimElapsed = 0;
      this.board.shuffle();
      // 洗牌后再检查
      if (this.board.hasDeadlock()) {
        this.board.init();
      }
      return;
    }

    this.playState = PlayState.Idle;
  }

  private checkWin(): boolean {
    return this.currentLevel.goals.every((g) => {
      if (g.type === GoalType.Score) {
        return this.score >= g.count;
      }
      return g.remaining <= 0;
    });
  }

  private endPlay(win: boolean): void {
    this.result = win ? "win" : "lose";
    this.resultElapsed = 0;

    if (win) {
      // 计算星级
      const stars = this.calculateStars();
      this.resultStars = stars;
      this.save = completeLevel(this.save, this.currentLevel.id, stars, this.score);

      // 解锁下一关
      if (
        this.currentLevel.world === this.save.currentWorld &&
        this.currentLevel.indexInWorld === this.save.currentIndex
      ) {
        const levels = getLevelsByWorld(this.currentLevel.world);
        const nextIdx = this.currentLevel.indexInWorld + 1;
        if (nextIdx > levels.length) {
          // 下一个世界
          if (isWorldUnlocked(this.currentLevel.world + 1, this.save.totalStars)) {
            this.save.currentWorld = this.currentLevel.world + 1;
            this.save.currentIndex = 1;
          }
        } else {
          this.save.currentIndex = nextIdx;
        }
        writeSave(this.save);
      }
      this.audio.playWin();
      // 金色彩带
      this.particles.emit({
        x: CANVAS_WIDTH / 2,
        y: CANVAS_HEIGHT / 2,
        count: 80,
        colors: [THEME.gold, THEME.highlight, THEME.primary],
        speed: 400,
        life: 1.5,
        size: 8,
        gravity: 200,
      });
    } else {
      this.audio.playLose();
    }

    this.scene = Scene.Result;
  }

  private calculateStars(): number {
    const [s1, s2, s3] = this.currentLevel.stars;
    if (this.score >= s3) return 3;
    if (this.score >= s2) return 2;
    if (this.score >= s1) return 1;
    return 0;
  }

  // ===== 道具 =====

  useShuffleProp(): void {
    if (this.scene !== Scene.Playing || this.playState !== PlayState.Idle) return;
    if (this.save.props.shuffle <= 0) return;
    this.save = useProp(this.save, "shuffle");
    this.board.shuffle();
    // 确保洗牌后没有匹配
    let safety = 0;
    while (this.board.findMatches().length > 0 && safety < 10) {
      this.board.shuffle();
      safety++;
    }
    // 确保没有死局
    if (this.board.hasDeadlock()) {
      this.board.init();
    }
    this.audio.playProp();
    this.particles.emit({
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT / 2,
      count: 40,
      colors: ["#B3E5FC", "#FFF176", "#F48FB1"],
      speed: 250,
      life: 0.8,
    });
  }

  useHintProp(): void {
    if (this.scene !== Scene.Playing || this.playState !== PlayState.Idle) return;
    if (this.save.props.hint <= 0) return;
    this.save = useProp(this.save, "hint");
    this.showHint();
    this.audio.playProp();
  }

  showHint(): void {
    const hint = this.board.findHint();
    if (!hint) return;
    const [r1, c1, r2, c2] = hint;
    this.hintTiles = [{ r: r1, c: c1 }, { r: r2, c: c2 }];
    this.hintElapsed = 0;
    const t1 = this.board.getTile(r1, c1);
    const t2 = this.board.getTile(r2, c2);
    if (t1) t1.hinted = true;
    if (t2) t2.hinted = true;
  }

  clearHint(): void {
    for (const { r, c } of this.hintTiles) {
      const t = this.board.getTile(r, c);
      if (t) t.hinted = false;
    }
    this.hintTiles = [];
    this.hintElapsed = 0;
  }

  // ===== 输入 =====

  handleClick(x: number, y: number): void {
    if (this.scene === Scene.Menu) {
      this.audio.playTap();
      this.scene = Scene.WorldMap;
      return;
    }

    if (this.scene === Scene.WorldMap) {
      this.handleWorldMapClick(x, y);
      return;
    }

    if (this.scene === Scene.Playing) {
      this.handlePlayingClick(x, y);
      return;
    }

    if (this.scene === Scene.Result) {
      this.handleResultClick(x, y);
      return;
    }
  }

  private handleWorldMapClick(x: number, y: number): void {
    // 世界切换按钮
    const tabW = 100;
    const gap = 15;
    const totalW = WORLDS.length * tabW + (WORLDS.length - 1) * gap;
    const startX = (CANVAS_WIDTH - totalW) / 2;
    const tabY = 130;
    const tabH = 44;

    if (y >= tabY && y <= tabY + tabH) {
      for (let i = 0; i < WORLDS.length; i++) {
        const tx = startX + i * (tabW + gap);
        if (x >= tx && x <= tx + tabW) {
          const worldId = i + 1;
          if (isWorldUnlocked(worldId, this.save.totalStars)) {
            this.currentWorldView = worldId;
            this.audio.playTap();
          }
          return;
        }
      }
    }

    // 道具按钮
    if (this.handlePropsClick(x, y)) return;

    // 关卡节点
    const levels = getLevelsByWorld(this.currentWorldView);
    for (const level of levels) {
      const pos = this.getLevelNodePosition(level.indexInWorld, levels.length);
      const dx = x - pos.x;
      const dy = y - pos.y;
      if (dx * dx + dy * dy <= 42 * 42) {
        if (isLevelUnlocked(level, this.save)) {
          this.audio.playTap();
          this.startLevel(level.id);
        } else {
          this.audio.playInvalid();
        }
        return;
      }
    }
  }

  private getLevelNodePosition(index: number, total: number): { x: number; y: number } {
    const startY = 250;
    const endY = CANVAS_HEIGHT - 200;
    const stepY = (endY - startY) / (total - 1 || 1);
    const y = startY + (index - 1) * stepY;
    const phase = ((index - 1) / (total - 1 || 1)) * Math.PI * 2;
    const amplitude = 140;
    const x = CANVAS_WIDTH / 2 + Math.sin(phase) * amplitude;
    return { x, y };
  }

  private handlePlayingClick(x: number, y: number): void {
    // 检查是否点到了道具栏
    if (this.handlePropsClick(x, y)) return;

    // 检查是否点到了棋盘
    const cell = this.board.pixelToCell(x, y);
    if (cell) {
      this.handleBoardClick(cell.r, cell.c);
    }
  }

  private handlePropsClick(x: number, y: number): boolean {
    const propY = CANVAS_HEIGHT - 120;
    const propW = 100;
    const gap = 40;
    const props = ["shuffle", "hint"] as const;
    const totalW = props.length * propW + (props.length - 1) * gap;
    const startX = (CANVAS_WIDTH - totalW) / 2;

    if (y >= propY && y <= propY + 90) {
      for (let i = 0; i < props.length; i++) {
        const px = startX + i * (propW + gap);
        if (x >= px && x <= px + propW) {
          if (props[i] === "shuffle") this.useShuffleProp();
          else if (props[i] === "hint") this.useHintProp();
          return true;
        }
      }
    }
    return false;
  }

  private handleResultClick(x: number, y: number): void {
    const panelW = 560;
    const panelH = 720;
    const panelX = (CANVAS_WIDTH - panelW) / 2;
    const panelY = 200;
    const btnY = panelY + panelH - 160;

    // 下一关/再试一次
    if (y >= btnY && y <= btnY + 70 && x >= panelX + 40 && x <= panelX + panelW - 40) {
      this.audio.playTap();
      if (this.result === "win") {
        // 下一关
        const nextLevel = getLevelById(this.currentLevel.id + 1);
        if (nextLevel) {
          this.startLevel(nextLevel.id);
        } else {
          this.scene = Scene.WorldMap;
        }
      } else {
        this.startLevel(this.currentLevel.id);
      }
      return;
    }

    // 返回地图
    if (y >= btnY + 90 && y <= btnY + 150 && x >= panelX + 40 && x <= panelX + panelW - 40) {
      this.audio.playTap();
      this.scene = Scene.WorldMap;
      // 重置关卡目标剩余（因为 goal 是引用修改的）
      const level = getLevelById(this.currentLevel.id);
      if (level) {
        for (let i = 0; i < level.goals.length; i++) {
          level.goals[i].remaining = level.goals[i].count;
        }
      }
      return;
    }
  }

  // ===== 渲染 =====

  render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (this.scene === Scene.Menu) {
      drawMenu(ctx, this.time);
    } else if (this.scene === Scene.WorldMap) {
      drawWorldMap(ctx, this, this.time);
    } else if (this.scene === Scene.Playing) {
      drawPlaying(ctx, this, this.time);
    } else if (this.scene === Scene.Result) {
      drawResult(ctx, this, this.time);
    }

    // 粒子最上层
    this.particles.draw(ctx);
  }
}

