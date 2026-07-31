// 消消乐游戏类型定义

// 元素基础类型（6 种可爱动物/水果）
export enum TileType {
  Red = 0,    // 小草莓
  Orange = 1, // 小橙子
  Yellow = 2, // 小柠檬
  Green = 3,  // 小青蛙
  Blue = 4,   // 小蓝莓
  Purple = 5, // 小葡萄
}

// 特殊元素类型
export enum SpecialType {
  None = "none",
  LineH = "line_h",       // 横向直线消除
  LineV = "line_v",       // 纵向直线消除
  AreaBlast = "area",     // 3×3 范围爆炸
  ColorBomb = "bomb",     // 魔法鸟（同色全消）
}

// 元素数据
export interface Tile {
  type: TileType;
  special: SpecialType;
  row: number;
  col: number;
  // 动画插值坐标（像素）
  x: number;
  y: number;
  // 目标坐标
  tx: number;
  ty: number;
  // 状态
  removing: boolean;
  scale: number;
  alpha: number;
  rotation: number;
  // 选中高亮
  selected: boolean;
  // 提示高亮
  hinted: boolean;
  // 冰块层数（0 表示无障碍）
  ice: number;
  // 藤蔓层数
  vine: number;
  // 笼子
  caged: boolean;
  // 掉落物标记
  isCollectible: boolean;
  collectibleType?: TileType;
}

// 对局状态机
export enum PlayState {
  Idle = "idle",
  Swapping = "swapping",
  Matching = "matching",
  Falling = "falling",
  Refilling = "refilling",
  Shuffling = "shuffling",
  BombResolve = "bomb",
  Win = "win",
  Lose = "lose",
}

// 场景
export enum Scene {
  Menu = "menu",
  WorldMap = "worldmap",
  Playing = "playing",
  Result = "result",
}

// 关卡目标类型
export enum GoalType {
  Score = "score",              // 达到目标分数
  Clear = "clear",              // 消除指定类型元素 N 个
  Collect = "collect",          // 收集掉落物到棋盘底部
  Rescue = "rescue",            // 救援角色到底部
}

export interface LevelGoal {
  type: GoalType;
  tileType?: TileType; // clear/collect/rescue 目标类型
  count: number;       // 需要达成数量
  remaining: number;   // 当前剩余
}

// 关卡限制
export type LimitType = "steps" | "time";

// 棋盘形状遮罩（true 表示可放元素的位置）
export type BoardShape = boolean[][];

// 关卡配置
export interface LevelConfig {
  id: number;
  name: string;
  world: number;            // 世界（章节）编号
  indexInWorld: number;     // 世界内序号
  rows: number;
  cols: number;
  tileTypes: number;        // 使用几种元素（5 或 6）
  shape?: BoardShape;       // 棋盘形状
  obstacles?: {
    ice?: Array<[number, number, number?]>;    // [row, col, layer]
    vine?: Array<[number, number]>;
    cage?: Array<[number, number]>;
  };
  collectibles?: Array<[number, number, TileType]>;  // 掉落物初始位置
  goals: LevelGoal[];
  limit: {
    type: LimitType;
    value: number;
  };
  // 三星阈值（分）
  stars: [number, number, number]; // [1星, 2星, 3星]
}

// 交换动作
export interface SwapAction {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

// 匹配结果
export interface MatchGroup {
  tiles: Array<[number, number]>; // 坐标列表
  length: number;
  direction: "h" | "v" | "lt" | "five"; // 方向 / L/T 形 / 5 连
  // 中心位置（用于生成特殊元素）
  center: [number, number];
}

// 补间动画
export interface Tween {
  target: { [key: string]: number };
  props: Array<{
    key: string;
    from: number;
    to: number;
  }>;
  duration: number;
  elapsed: number;
  easing: (t: number) => number;
  onUpdate?: () => void;
  onComplete?: () => void;
  done: boolean;
}

// 粒子
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  alpha: number;
  rotation: number;
  rotationSpeed: number;
}

// 存储数据
export interface SaveData {
  currentWorld: number;
  currentIndex: number;
  levelStars: Record<number, number>; // levelId -> stars
  levelScores: Record<number, number>; // levelId -> best score
  totalStars: number;
  // 道具数量
  props: {
    shuffle: number;
    hint: number;
  };
}
