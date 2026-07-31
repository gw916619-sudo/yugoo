// 关卡配置数据

import { TileType, GoalType, type LevelConfig } from "./types";

export const LEVELS: LevelConfig[] = [
  // ============ 世界 1：花之草原 ============
  {
    id: 1,
    name: "初遇花田",
    world: 1,
    indexInWorld: 1,
    rows: 9,
    cols: 9,
    tileTypes: 5,
    goals: [{ type: GoalType.Score, count: 1500, remaining: 1500 }],
    limit: { type: "steps", value: 25 },
    stars: [1000, 2500, 4000],
  },
  {
    id: 2,
    name: "草莓派对",
    world: 1,
    indexInWorld: 2,
    rows: 9,
    cols: 9,
    tileTypes: 5,
    goals: [
      { type: GoalType.Clear, tileType: TileType.Red, count: 25, remaining: 25 },
    ],
    limit: { type: "steps", value: 22 },
    stars: [1200, 3000, 5000],
  },
  {
    id: 3,
    name: "柠檬雨",
    world: 1,
    indexInWorld: 3,
    rows: 9,
    cols: 9,
    tileTypes: 5,
    goals: [
      { type: GoalType.Clear, tileType: TileType.Yellow, count: 20, remaining: 20 },
      { type: GoalType.Clear, tileType: TileType.Green, count: 20, remaining: 20 },
    ],
    limit: { type: "steps", value: 28 },
    stars: [1500, 3500, 6000],
  },
  {
    id: 4,
    name: "冰霜晨曦",
    world: 1,
    indexInWorld: 4,
    rows: 9,
    cols: 9,
    tileTypes: 5,
    goals: [
      { type: GoalType.Score, count: 3000, remaining: 3000 },
    ],
    obstacles: {
      ice: [
        [2, 2, 1], [2, 6, 1], [6, 2, 1], [6, 6, 1],
        [3, 3, 2], [3, 5, 2], [5, 3, 2], [5, 5, 2],
      ],
    },
    limit: { type: "steps", value: 26 },
    stars: [2000, 4000, 6500],
  },
  // ============ 世界 2：糖果森林 ============
  {
    id: 5,
    name: "浆果密林",
    world: 2,
    indexInWorld: 1,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Score, count: 4000, remaining: 4000 },
    ],
    limit: { type: "steps", value: 25 },
    stars: [3000, 6000, 9000],
  },
  {
    id: 6,
    name: "藤蔓迷宫",
    world: 2,
    indexInWorld: 2,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Score, count: 5000, remaining: 5000 },
    ],
    obstacles: {
      vine: [
        [1, 2], [1, 6], [3, 4], [5, 4], [7, 2], [7, 6],
      ],
    },
    limit: { type: "steps", value: 28 },
    stars: [3500, 7000, 10000],
  },
  {
    id: 7,
    name: "蜂蜜罐子",
    world: 2,
    indexInWorld: 3,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Clear, tileType: TileType.Orange, count: 30, remaining: 30 },
      { type: GoalType.Clear, tileType: TileType.Blue, count: 30, remaining: 30 },
    ],
    limit: { type: "steps", value: 30 },
    stars: [4000, 8000, 12000],
  },
  {
    id: 8,
    name: "糖霜小屋",
    world: 2,
    indexInWorld: 4,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Score, count: 6000, remaining: 6000 },
    ],
    obstacles: {
      cage: [[2, 3], [2, 5], [6, 3], [6, 5]],
      ice: [[4, 4, 2]],
    },
    limit: { type: "steps", value: 28 },
    stars: [4500, 9000, 14000],
  },
  // ============ 世界 3：星空海岸 ============
  {
    id: 9,
    name: "海星沙滩",
    world: 3,
    indexInWorld: 1,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Score, count: 8000, remaining: 8000 },
    ],
    limit: { type: "steps", value: 28 },
    stars: [6000, 12000, 18000],
  },
  {
    id: 10,
    name: "珍珠贝壳",
    world: 3,
    indexInWorld: 2,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Clear, tileType: TileType.Purple, count: 35, remaining: 35 },
    ],
    obstacles: {
      ice: [[3, 3, 1], [3, 5, 1], [5, 3, 1], [5, 5, 1]],
    },
    limit: { type: "steps", value: 26 },
    stars: [7000, 14000, 20000],
  },
  {
    id: 11,
    name: "月光灯塔",
    world: 3,
    indexInWorld: 3,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Score, count: 10000, remaining: 10000 },
    ],
    obstacles: {
      vine: [[2, 2], [2, 6], [6, 2], [6, 6]],
      cage: [[4, 1], [4, 7]],
    },
    limit: { type: "steps", value: 30 },
    stars: [8000, 16000, 24000],
  },
  {
    id: 12,
    name: "深海宝藏",
    world: 3,
    indexInWorld: 4,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Clear, tileType: TileType.Blue, count: 25, remaining: 25 },
      { type: GoalType.Clear, tileType: TileType.Purple, count: 25, remaining: 25 },
      { type: GoalType.Clear, tileType: TileType.Green, count: 25, remaining: 25 },
    ],
    limit: { type: "steps", value: 32 },
    stars: [9000, 18000, 28000],
  },
  // ============ 世界 4：雪域高原 ============
  {
    id: 13,
    name: "雪峰初晓",
    world: 4,
    indexInWorld: 1,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Score, count: 12000, remaining: 12000 },
    ],
    limit: { type: "steps", value: 28 },
    stars: [10000, 22000, 34000],
  },
  {
    id: 14,
    name: "冰川裂缝",
    world: 4,
    indexInWorld: 2,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Score, count: 15000, remaining: 15000 },
    ],
    obstacles: {
      ice: [
        [1, 1, 2], [1, 7, 2], [7, 1, 2], [7, 7, 2],
        [4, 2, 2], [4, 6, 2],
      ],
    },
    limit: { type: "steps", value: 30 },
    stars: [12000, 25000, 38000],
  },
  {
    id: 15,
    name: "极光之舞",
    world: 4,
    indexInWorld: 3,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Clear, tileType: TileType.Red, count: 40, remaining: 40 },
      { type: GoalType.Clear, tileType: TileType.Blue, count: 40, remaining: 40 },
    ],
    obstacles: {
      vine: [[3, 1], [3, 7], [5, 1], [5, 7]],
      ice: [[4, 4, 2]],
    },
    limit: { type: "steps", value: 35 },
    stars: [14000, 28000, 42000],
  },
  {
    id: 16,
    name: "星愿之巅",
    world: 4,
    indexInWorld: 4,
    rows: 9,
    cols: 9,
    tileTypes: 6,
    goals: [
      { type: GoalType.Score, count: 20000, remaining: 20000 },
    ],
    obstacles: {
      ice: [[2, 4, 2], [6, 4, 2]],
      cage: [[4, 2], [4, 6]],
      vine: [[0, 4], [8, 4]],
    },
    limit: { type: "steps", value: 32 },
    stars: [16000, 32000, 50000],
  },
];

export function getLevelById(id: number): LevelConfig | undefined {
  return LEVELS.find((l) => l.id === id);
}

export function getLevelsByWorld(world: number): LevelConfig[] {
  return LEVELS.filter((l) => l.world === world).sort((a, b) => a.indexInWorld - b.indexInWorld);
}

// 根据星星总数解锁世界（每 8 颗星解锁下一世界）
export function isWorldUnlocked(worldId: number, totalStars: number): boolean {
  if (worldId === 1) return true;
  return totalStars >= (worldId - 1) * 8;
}

// 根据通关数解锁当前世界的下一关
export function isLevelUnlocked(level: LevelConfig, save: { levelStars: Record<number, number>; currentWorld: number; currentIndex: number }): boolean {
  if (level.world < save.currentWorld) return true;
  if (level.world > save.currentWorld) return false;
  return level.indexInWorld <= save.currentIndex;
}
