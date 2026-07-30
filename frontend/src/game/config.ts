// 游戏全局配置常量

export const CANVAS_WIDTH = 900;
export const CANVAS_HEIGHT = 600;

// 顶部 UI 区高度
export const TOP_BAR_HEIGHT = 80;

// 游戏网格
export const GRID_COLS = 9;
export const GRID_ROWS = 5;
export const CELL_WIDTH = (CANVAS_WIDTH) / GRID_COLS;   // 100
export const CELL_HEIGHT = (CANVAS_HEIGHT - TOP_BAR_HEIGHT) / GRID_ROWS; // 104

// 初始阳光
export const INITIAL_SUN = 150;

// 天空掉落阳光间隔（秒）
export const SKY_SUN_INTERVAL = 12;
export const SKY_SUN_VALUE = 25;
export const SKY_SUN_LIFETIME = 8; // 消失时间

// 向日葵产阳光间隔
export const SUNFLOWER_SUN_INTERVAL = 20;
export const SUN_VALUE = 25;

// 僵尸到达左侧判定 X
export const LOSE_LINE_X = 0;

// 卡通风格色板（明亮、活泼）
export const COLORS = {
  primary: "#4CAF50",
  primaryLight: "#81C784",
  primaryDark: "#388E3C",
  bgDark: "#4FC3F7",
  bgMedium: "#B3E5FC",
  bgLight: "#E1F5FE",
  highlight: "#FF7043",
  gold: "#FFD54F",
  goldDark: "#F9A825",
  textPrimary: "#263238",
  textSecondary: "#546E7A",
  success: "#66BB6A",
  warning: "#FFA726",
  border: "#78909C",
  grassLight: "#7EC850",
  grassDark: "#5DA83A",
  gridLine: "rgba(255,255,255,0.2)",
  skyBlue: "#81D4FA",
  cloud: "#FFFFFF",
  menuGradientTop: "#4FC3F7",
  menuGradientBottom: "#B2EBF2",
};

// 植物定义
export interface PlantDef {
  type: string;
  name: string;
  cost: number;
  hp: number;
  cooldown: number;    // 种植冷却（秒）
  color: string;
  desc: string;
}

export const PLANT_DEFS: Record<string, PlantDef> = {
  sunflower: {
    type: "sunflower",
    name: "向日葵",
    cost: 50,
    hp: 100,
    cooldown: 5,
    color: "#FDD835",
    desc: "每 20 秒产出 25 阳光",
  },
  peashooter: {
    type: "peashooter",
    name: "豌豆射手",
    cost: 100,
    hp: 100,
    cooldown: 5,
    color: "#66BB6A",
    desc: "每 1.4 秒发射一颗豌豆",
  },
  wallnut: {
    type: "wallnut",
    name: "坚果墙",
    cost: 50,
    hp: 2000,
    cooldown: 15,
    color: "#A1887F",
    desc: "高血量挡路",
  },
  icepea: {
    type: "icepea",
    name: "寒冰射手",
    cost: 175,
    hp: 100,
    cooldown: 5,
    color: "#4FC3F7",
    desc: "射击并减速僵尸 50%",
  },
  cherrybomb: {
    type: "cherrybomb",
    name: "樱桃炸弹",
    cost: 150,
    hp: 100,
    cooldown: 30,
    color: "#E53935",
    desc: "3×3 范围爆炸 1800 伤害",
  },
};

// 植物卡牌顺序
export const PLANT_ORDER: string[] = [
  "sunflower", "peashooter", "wallnut", "icepea", "cherrybomb",
];

// 子弹配置
export const PEA_SPEED = 300;     // px/s
export const PEA_DAMAGE = 20;
export const ICE_PEA_DAMAGE = 20;
export const SLOW_FACTOR = 0.5;
export const SLOW_DURATION = 5;   // 秒

// 樱桃炸弹
export const CHERRY_DAMAGE = 1800;
export const CHERRY_RADIUS_CELLS = 1; // 中心 + 周围 1 圈 = 3x3

// 攻击间隔
export const PEASHOOTER_INTERVAL = 1.4;

// 僵尸定义
export interface ZombieDef {
  type: string;
  name: string;
  hp: number;
  speed: number;       // px/s
  damage: number;      // 啃食 DPS
  color: string;
  hatColor?: string;
}

export const ZOMBIE_DEFS: Record<string, ZombieDef> = {
  normal: {
    type: "normal",
    name: "普通僵尸",
    hp: 200,
    speed: 10,
    damage: 60,
    color: "#8D9D6D",
  },
  cone: {
    type: "cone",
    name: "路障僵尸",
    hp: 370,
    speed: 10,
    damage: 60,
    color: "#8D9D6D",
    hatColor: "#FF8A65",
  },
  bucket: {
    type: "bucket",
    name: "铁桶僵尸",
    hp: 1100,
    speed: 9,
    damage: 60,
    color: "#8D9D6D",
    hatColor: "#90A4AE",
  },
  fast: {
    type: "fast",
    name: "冲锋僵尸",
    hp: 180,
    speed: 26,
    damage: 60,
    color: "#7D8D5D",
  },
};

// 关卡配置
export interface LevelDef {
  id: number;
  name: string;
  waves: WaveDef[];
  availablePlants: string[];
  initialSun: number;
  desc: string;
}

export interface WaveDef {
  delay: number;         // 距离上一波的秒数
  zombies: Array<{ type: string; row: number; delay: number }>; // delay = 进入延迟秒
}

function makeWave(zombies: Array<{ type: string; row: number; delay: number }>): WaveDef {
  return { delay: 25, zombies };
}

function spreadZombies(specs: Array<[string, number]>, spreadDelay = 2): WaveDef {
  const rows = [0, 1, 2, 3, 4];
  const shuffled = specs.map(([type, row], i) => ({
    type,
    row: row >= 0 ? row : rows[i % rows.length],
    delay: i * spreadDelay,
  }));
  return makeWave(shuffled);
}

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: "第一关：后院初战",
    desc: "只有普通僵尸，熟悉种植",
    initialSun: 150,
    availablePlants: ["sunflower", "peashooter", "wallnut"],
    waves: [
      spreadZombies([["normal", -1], ["normal", -1], ["normal", -1]], 3),
      spreadZombies([["normal", -1], ["normal", -1], ["normal", -1], ["normal", -1]], 2),
      spreadZombies([["normal", 0], ["normal", 1], ["normal", 2], ["normal", 3], ["normal", 4]], 2),
    ],
  },
  {
    id: 2,
    name: "第二关：路障来袭",
    desc: "路障僵尸登场，解锁寒冰射手",
    initialSun: 175,
    availablePlants: ["sunflower", "peashooter", "wallnut", "icepea"],
    waves: [
      spreadZombies([["normal", -1], ["normal", -1], ["cone", -1]], 2),
      spreadZombies([["normal", -1], ["cone", -1], ["cone", -1], ["normal", -1]], 2),
      spreadZombies([["cone", 0], ["cone", 2], ["cone", 4], ["normal", 1], ["normal", 3]], 2),
      spreadZombies([["cone", -1], ["cone", -1], ["cone", -1], ["cone", -1], ["cone", -1]], 1.5),
    ],
  },
  {
    id: 3,
    name: "第三关：铁桶危机",
    desc: "铁桶僵尸登场，解锁樱桃炸弹",
    initialSun: 200,
    availablePlants: ["sunflower", "peashooter", "wallnut", "icepea", "cherrybomb"],
    waves: [
      spreadZombies([["normal", -1], ["normal", -1], ["cone", -1]], 2),
      spreadZombies([["cone", -1], ["cone", -1], ["bucket", -1]], 2),
      spreadZombies([["bucket", 0], ["bucket", 2], ["bucket", 4], ["cone", 1], ["cone", 3]], 2),
      spreadZombies([["bucket", -1], ["bucket", -1], ["cone", -1], ["cone", -1], ["normal", -1]], 1.5),
      spreadZombies([["bucket", 0], ["bucket", 1], ["bucket", 2], ["bucket", 3], ["bucket", 4]], 1),
    ],
  },
  {
    id: 4,
    name: "第四关：冲锋狂潮",
    desc: "冲锋僵尸高速突袭",
    initialSun: 225,
    availablePlants: ["sunflower", "peashooter", "wallnut", "icepea", "cherrybomb"],
    waves: [
      spreadZombies([["fast", -1], ["fast", -1], ["normal", -1]], 1.5),
      spreadZombies([["fast", 0], ["fast", 2], ["fast", 4], ["cone", 1], ["cone", 3]], 1.5),
      spreadZombies([["bucket", -1], ["bucket", -1], ["fast", -1], ["fast", -1]], 1.5),
      spreadZombies([["fast", 0], ["fast", 1], ["fast", 2], ["fast", 3], ["fast", 4]], 1),
      spreadZombies([["bucket", -1], ["fast", -1], ["fast", -1], ["bucket", -1], ["cone", -1]], 1),
    ],
  },
  {
    id: 5,
    name: "第五关：终极决战",
    desc: "混合僵尸潮，坚守阵地！",
    initialSun: 250,
    availablePlants: ["sunflower", "peashooter", "wallnut", "icepea", "cherrybomb"],
    waves: [
      spreadZombies([["normal", -1], ["cone", -1], ["fast", -1], ["bucket", -1]], 1.5),
      spreadZombies([["bucket", -1], ["bucket", -1], ["bucket", -1], ["fast", -1], ["fast", -1]], 1),
      spreadZombies([["bucket", 0], ["bucket", 2], ["bucket", 4], ["fast", 1], ["fast", 3]], 1),
      spreadZombies([["fast", -1], ["fast", -1], ["fast", -1], ["fast", -1], ["fast", -1], ["bucket", -1]], 0.8),
      spreadZombies([["bucket", -1], ["bucket", -1], ["bucket", -1], ["bucket", -1], ["bucket", -1]], 1),
      spreadZombies([["bucket", 0], ["bucket", 1], ["bucket", 2], ["bucket", 3], ["bucket", 4], ["fast", -1], ["fast", -1]], 0.8),
    ],
  },
];

// 无尽模式配置
export function endlessWaveConfig(waveIndex: number): WaveDef {
  const difficulty = Math.min(1 + waveIndex * 0.3, 5);
  const count = Math.floor(3 + waveIndex * 1.5);
  const zombies: Array<{ type: string; row: number; delay: number }> = [];
  const types = ["normal", "cone", "bucket", "fast"];
  const weights = [
    Math.max(0.4 - waveIndex * 0.05, 0.1),
    0.3,
    Math.min(0.1 + waveIndex * 0.05, 0.4),
    Math.min(0.15 + waveIndex * 0.03, 0.3),
  ];
  const total = weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < count; i++) {
    let r = Math.random() * total;
    let typeIdx = 0;
    for (let j = 0; j < weights.length; j++) {
      r -= weights[j];
      if (r <= 0) { typeIdx = j; break; }
    }
    const t = types[typeIdx];
    // 根据难度缩放血量在系统层处理（通过 hpScale）
    zombies.push({
      type: t,
      row: Math.floor(Math.random() * GRID_ROWS),
      delay: i * Math.max(2 - waveIndex * 0.1, 0.8),
    });
  }
  return { delay: Math.max(25 - waveIndex * 1.5, 12), zombies };
}

export const ENDLESS_HP_SCALE_PER_WAVE = 0.15; // 每波 HP 提升 15%
