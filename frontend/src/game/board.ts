// 棋盘逻辑：数据模型、匹配检测、重力、特殊元素

import { TileType, SpecialType, type Tile, type MatchGroup, type BoardShape } from "./types";
import { BOARD_COLS, BOARD_ROWS, CELL_SIZE, BOARD_X, BOARD_Y } from "./config";

export class Board {
  rows: number;
  cols: number;
  grid: (Tile | null)[][];
  tileTypeCount: number;
  shape: BoardShape | null;

  constructor(rows: number, cols: number, tileTypeCount: number, shape?: BoardShape) {
    this.rows = rows;
    this.cols = cols;
    this.grid = [];
    this.tileTypeCount = tileTypeCount;
    this.shape = shape ?? null;
    this.init();
  }

  // 位置是否有效
  inBounds(r: number, c: number): boolean {
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return false;
    if (this.shape && !this.shape[r][c]) return false;
    return true;
  }

  // 初始化棋盘（确保初始没有三连）
  init(): void {
    this.grid = [];
    for (let r = 0; r < this.rows; r++) {
      this.grid[r] = [];
      for (let c = 0; c < this.cols; c++) {
        if (!this.inBounds(r, c)) {
          this.grid[r][c] = null;
          continue;
        }
        let type: TileType;
        let attempts = 0;
        do {
          type = Math.floor(Math.random() * this.tileTypeCount) as TileType;
          attempts++;
        } while (attempts < 20 && this.wouldMatch(r, c, type));
        this.grid[r][c] = this.makeTile(type, r, c);
      }
    }
  }

  // 创建 tile
  private makeTile(type: TileType, r: number, c: number): Tile {
    const { x, y } = this.cellToPixel(r, c);
    return {
      type,
      special: SpecialType.None,
      row: r,
      col: c,
      x,
      y,
      tx: x,
      ty: y,
      removing: false,
      scale: 1,
      alpha: 1,
      rotation: 0,
      selected: false,
      hinted: false,
      ice: 0,
      vine: 0,
      caged: false,
      isCollectible: false,
    };
  }

  // 放置 tile（带初始位置）
  private makeTileAt(type: TileType, r: number, c: number, fromRow: number): Tile {
    const { x, y } = this.cellToPixel(r, c);
    const fromY = this.cellToPixel(fromRow, c).y;
    return {
      type,
      special: SpecialType.None,
      row: r,
      col: c,
      x,
      y: fromY,
      tx: x,
      ty: y,
      removing: false,
      scale: 1,
      alpha: 1,
      rotation: 0,
      selected: false,
      hinted: false,
      ice: 0,
      vine: 0,
      caged: false,
      isCollectible: false,
    };
  }

  // 单元格 → 像素坐标
  cellToPixel(r: number, c: number): { x: number; y: number } {
    return {
      x: BOARD_X + c * CELL_SIZE + CELL_SIZE / 2,
      y: BOARD_Y + r * CELL_SIZE + CELL_SIZE / 2,
    };
  }

  // 像素 → 单元格
  pixelToCell(px: number, py: number): { r: number; c: number } | null {
    const c = Math.floor((px - BOARD_X) / CELL_SIZE);
    const r = Math.floor((py - BOARD_Y) / CELL_SIZE);
    if (!this.inBounds(r, c)) return null;
    return { r, c };
  }

  // 检查新放元素是否会立即构成三连
  private wouldMatch(r: number, c: number, type: TileType): boolean {
    // 横向
    if (
      c >= 2 &&
      this.grid[r][c - 1]?.type === type &&
      this.grid[r][c - 2]?.type === type
    ) return true;
    // 纵向
    if (
      r >= 2 &&
      this.grid[r - 1]?.[c]?.type === type &&
      this.grid[r - 2]?.[c]?.type === type
    ) return true;
    return false;
  }

  // 交换两个 tile 的位置
  swap(r1: number, c1: number, r2: number, c2: number): void {
    const a = this.grid[r1][c1];
    const b = this.grid[r2][c2];
    if (!a || !b) return;
    this.grid[r1][c1] = b;
    this.grid[r2][c2] = a;
    a.row = r2;
    a.col = c2;
    b.row = r1;
    b.col = c1;
    const pa = this.cellToPixel(r2, c2);
    const pb = this.cellToPixel(r1, c1);
    a.tx = pa.x;
    a.ty = pa.y;
    b.tx = pb.x;
    b.ty = pb.y;
  }

  // 全盘扫描：找到所有匹配
  findMatches(): MatchGroup[] {
    const groups: MatchGroup[] = [];
    const visited: boolean[][] = Array.from({ length: this.rows }, () =>
      Array(this.cols).fill(false),
    );

    // 横向扫描
    for (let r = 0; r < this.rows; r++) {
      let c = 0;
      while (c < this.cols) {
        const tile = this.grid[r][c];
        if (!tile || !this.inBounds(r, c)) {
          c++;
          continue;
        }
        const type = tile.type;
        let end = c + 1;
        while (
          end < this.cols &&
          this.grid[r][end] &&
          this.inBounds(r, end) &&
          this.grid[r][end]!.type === type
        ) end++;
        const length = end - c;
        if (length >= 3) {
          const tiles: Array<[number, number]> = [];
          for (let i = c; i < end; i++) tiles.push([r, i]);
          const center: [number, number] = [r, Math.floor((c + end - 1) / 2)];
          groups.push({
            tiles,
            length,
            direction: "h",
            center,
          });
          for (let i = c; i < end; i++) visited[r][i] = true;
        }
        c = end;
      }
    }

    // 纵向扫描
    for (let c = 0; c < this.cols; c++) {
      let r = 0;
      while (r < this.rows) {
        const tile = this.grid[r][c];
        if (!tile || !this.inBounds(r, c)) {
          r++;
          continue;
        }
        const type = tile.type;
        let end = r + 1;
        while (
          end < this.rows &&
          this.grid[end][c] &&
          this.inBounds(end, c) &&
          this.grid[end][c]!.type === type
        ) end++;
        const length = end - r;
        if (length >= 3) {
          const tiles: Array<[number, number]> = [];
          for (let i = r; i < end; i++) tiles.push([i, c]);
          const center: [number, number] = [Math.floor((r + end - 1) / 2), c];
          groups.push({
            tiles,
            length,
            direction: "v",
            center,
          });
          for (let i = r; i < end; i++) visited[i][c] = true;
        }
        r = end;
      }
    }

    // 合并 L/T 形：同一元素既属于横组又属于纵组
    return this.mergeLShapes(groups);
  }

  private mergeLShapes(groups: MatchGroup[]): MatchGroup[] {
    // 简单合并：找出同时出现在横组和纵组的元素
    const hGroups = groups.filter((g) => g.direction === "h");
    const vGroups = groups.filter((g) => g.direction === "v");
    const merged: MatchGroup[] = [];
    const consumed = new Set<number>();

    for (let i = 0; i < hGroups.length; i++) {
      for (let j = 0; j < vGroups.length; j++) {
        if (consumed.has(j)) continue;
        // 找共同元素
        const common = hGroups[i].tiles.filter(([r, c]) =>
          vGroups[j].tiles.some(([r2, c2]) => r === r2 && c === c2),
        );
        if (common.length > 0) {
          // 合并
          const mergedTiles = new Set<string>();
          const allTiles: Array<[number, number]> = [];
          for (const [r, c] of [...hGroups[i].tiles, ...vGroups[j].tiles]) {
            const key = `${r},${c}`;
            if (!mergedTiles.has(key)) {
              mergedTiles.add(key);
              allTiles.push([r, c]);
            }
          }
          merged.push({
            tiles: allTiles,
            length: allTiles.length,
            direction: "lt",
            center: common[0],
          });
          consumed.add(j);
          // 标记 h 组为已合并
          (hGroups[i] as any).merged = true;
          (vGroups[j] as any).merged = true;
        }
      }
    }

    // 加入未合并的横组/纵组
    for (const g of hGroups) if (!(g as any).merged) merged.push(g);
    for (const g of vGroups) if (!(g as any).merged) merged.push(g);

    return merged;
  }

  // 判断两个 tile 是否相邻
  isAdjacent(r1: number, c1: number, r2: number, c2: number): boolean {
    return (Math.abs(r1 - r2) === 1 && c1 === c2) ||
           (Math.abs(c1 - c2) === 1 && r1 === r2);
  }

  // 应用重力：让所有浮空元素下落
  applyGravity(): Array<{ tile: Tile; fromRow: number; toRow: number }> {
    const moves: Array<{ tile: Tile; fromRow: number; toRow: number }> = [];
    for (let c = 0; c < this.cols; c++) {
      let writeRow = this.rows - 1;
      // 从底部向上扫描
      for (let r = this.rows - 1; r >= 0; r--) {
        if (!this.inBounds(r, c)) continue;
        const tile = this.grid[r][c];
        if (tile && !tile.removing) {
          if (writeRow !== r) {
            this.grid[writeRow][c] = tile;
            this.grid[r][c] = null;
            tile.row = writeRow;
            tile.col = c;
            const target = this.cellToPixel(writeRow, c);
            tile.tx = target.x;
            tile.ty = target.y;
            moves.push({ tile, fromRow: r, toRow: writeRow });
          }
          writeRow--;
          // 跳过不可用位置
          while (writeRow >= 0 && !this.inBounds(writeRow, c)) writeRow--;
        }
      }
    }
    return moves;
  }

  // 填充新元素
  refill(): Tile[] {
    const newTiles: Tile[] = [];
    for (let c = 0; c < this.cols; c++) {
      // 计算这一列需要补多少
      let emptyCount = 0;
      for (let r = 0; r < this.rows; r++) {
        if (this.inBounds(r, c) && (!this.grid[r][c] || this.grid[r][c]!.removing)) {
          emptyCount++;
        }
      }
      // 从顶向下填充
      let fromRow = -1;
      for (let r = 0; r < this.rows; r++) {
        if (!this.inBounds(r, c)) continue;
        if (!this.grid[r][c] || this.grid[r][c]!.removing) {
          const type = Math.floor(Math.random() * this.tileTypeCount) as TileType;
          const tile = this.makeTileAt(type, r, c, fromRow);
          this.grid[r][c] = tile;
          newTiles.push(tile);
          fromRow--;
        }
      }
    }
    return newTiles;
  }

  // 清除消除的元素
  clearRemoving(): void {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const tile = this.grid[r][c];
        if (tile && tile.removing) {
          this.grid[r][c] = null;
        }
      }
    }
  }

  // 应用关卡初始障碍
  applyObstacles(obstacles?: {
    ice?: Array<[number, number, number?]>;
    vine?: Array<[number, number]>;
    cage?: Array<[number, number]>;
  }): void {
    if (!obstacles) return;
    for (const [r, c, layer = 1] of obstacles.ice ?? []) {
      if (this.grid[r]?.[c]) this.grid[r][c]!.ice = layer;
    }
    for (const [r, c] of obstacles.vine ?? []) {
      if (this.grid[r]?.[c]) this.grid[r][c]!.vine = 1;
    }
    for (const [r, c] of obstacles.cage ?? []) {
      if (this.grid[r]?.[c]) this.grid[r][c]!.caged = true;
    }
  }

  // 放置掉落物
  placeCollectibles(items?: Array<[number, number, TileType]>): void {
    if (!items) return;
    for (const [r, c, type] of items) {
      if (this.grid[r]?.[c]) {
        this.grid[r][c]!.isCollectible = true;
        this.grid[r][c]!.collectibleType = type;
      }
    }
  }

  // 找到一个可行的交换（用于提示）
  findHint(): [number, number, number, number] | null {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (!this.grid[r][c]) continue;
        // 尝试右/下两个方向
        const directions: Array<[number, number]> = [[0, 1], [1, 0]];
        for (const [dr, dc] of directions) {
          const nr = r + dr;
          const nc = c + dc;
          if (!this.inBounds(nr, nc) || !this.grid[nr][nc]) continue;
          // 临时交换
          this.swap(r, c, nr, nc);
          const matches = this.findMatches();
          this.swap(r, c, nr, nc);
          if (matches.length > 0) {
            return [r, c, nr, nc];
          }
        }
      }
    }
    return null;
  }

  // 是否有死局
  hasDeadlock(): boolean {
    return this.findHint() === null;
  }

  // 洗牌（保持元素类型，但重排）
  shuffle(): void {
    const types: Array<{ type: TileType; special: SpecialType; ice: number; vine: number; caged: boolean; isCollectible: boolean; collectibleType?: TileType }> = [];
    const positions: Array<[number, number]> = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const tile = this.grid[r][c];
        if (tile) {
          types.push({
            type: tile.type,
            special: tile.special,
            ice: tile.ice,
            vine: tile.vine,
            caged: tile.caged,
            isCollectible: tile.isCollectible,
            collectibleType: tile.collectibleType,
          });
          positions.push([r, c]);
        }
      }
    }
    // Fisher-Yates
    for (let i = types.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [types[i], types[j]] = [types[j], types[i]];
    }
    for (let i = 0; i < positions.length; i++) {
      const [r, c] = positions[i];
      const t = types[i];
      const tile = this.grid[r][c]!;
      tile.type = t.type;
      tile.special = t.special;
      tile.ice = t.ice;
      tile.vine = t.vine;
      tile.caged = t.caged;
      tile.isCollectible = t.isCollectible;
      tile.collectibleType = t.collectibleType;
    }
  }

  // 获取指定位置 tile
  getTile(r: number, c: number): Tile | null {
    if (!this.inBounds(r, c)) return null;
    return this.grid[r][c] ?? null;
  }

  // 处理冰块/藤蔓（相邻消除时减少）
  processObstaclesAround(removed: Array<[number, number]>): Array<[number, number]> {
    const broken: Array<[number, number]> = [];
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const affected = new Set<string>();
    for (const [r, c] of removed) {
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        const key = `${nr},${nc}`;
        if (affected.has(key)) continue;
        affected.add(key);
        const tile = this.getTile(nr, nc);
        if (!tile) continue;
        let changed = false;
        if (tile.ice > 0) {
          tile.ice--;
          changed = true;
        }
        if (tile.vine > 0) {
          tile.vine--;
          changed = true;
        }
        if (tile.caged) {
          tile.caged = false;
          changed = true;
        }
        if (changed) broken.push([nr, nc]);
      }
    }
    return broken;
  }
}
