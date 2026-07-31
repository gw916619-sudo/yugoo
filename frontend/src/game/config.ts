// 消消乐游戏配置常量

import { TileType } from "./types";

// 画布尺寸
export const CANVAS_WIDTH = 720;
export const CANVAS_HEIGHT = 1280;

// 棋盘配置
export const BOARD_COLS = 9;
export const BOARD_ROWS = 9;
export const CELL_SIZE = 64;
export const BOARD_PADDING = 8;

// 棋盘区域（居中）
export const BOARD_X = (CANVAS_WIDTH - BOARD_COLS * CELL_SIZE) / 2;
export const BOARD_Y = 280;

// UI 区域
export const TOP_BAR_HEIGHT = 260;
export const BOTTOM_BAR_HEIGHT = CANVAS_HEIGHT - (BOARD_Y + BOARD_ROWS * CELL_SIZE) - 20;

// 动画时长（秒）
export const ANIM = {
  SWAP: 0.2,
  SWAP_BACK: 0.18,
  ELIMINATE: 0.28,
  FALL_SPEED: 14, // 格/秒
  REFILL_STAGGER: 0.04,
  HINT_PULSE: 0.6,
  COMBO_TEXT: 0.9,
  STAR_BOUNCE: 0.4,
};

// 每种元素颜色（可爱糖果色）
export const TILE_COLORS: Record<TileType, { main: string; dark: string; light: string; emoji: string }> = {
  [TileType.Red]:    { main: "#FF5A7A", dark: "#D83A5A", light: "#FFC1D1", emoji: "🍓" },
  [TileType.Orange]: { main: "#FFA040", dark: "#E07820", light: "#FFD6A8", emoji: "🍊" },
  [TileType.Yellow]: { main: "#FFD84A", dark: "#E0B020", light: "#FFF1B0", emoji: "🍋" },
  [TileType.Green]:  { main: "#6ED36A", dark: "#48B048", light: "#C6F0B8", emoji: "🐸" },
  [TileType.Blue]:   { main: "#5AA8FF", dark: "#3880E0", light: "#B8D8FF", emoji: "🫐" },
  [TileType.Purple]: { main: "#C87CE8", dark: "#9A4CC0", light: "#E8C0F8", emoji: "🍇" },
};

// 特殊元素样式
export const SPECIAL_STYLES = {
  line_h: { glow: "#FFF176", symbol: "━" },
  line_v: { glow: "#FFF176", symbol: "┃" },
  area:   { glow: "#FF7043", symbol: "✦" },
  bomb:   { glow: "#E1F5FE", symbol: "🕊" },
};

// 计分
export const SCORE = {
  MATCH_3: 60,
  MATCH_4: 120,
  MATCH_5: 200,
  MATCH_LT: 150,     // L/T 形
  SPECIAL_HIT: 30,   // 特殊元素波及每个元素
  CASCADE_BONUS: 1.5, // 每级连锁倍率
};

// 主题色（糖果粉）
export const THEME = {
  primary: "#EC407A",
  primaryLight: "#F48FB1",
  primaryDark: "#C2185B",
  bgDark: "#4A148C",
  bgMedium: "#6A1B9A",
  bgLight: "#8E24AA",
  highlight: "#FFF176",
  gold: "#FFD54F",
  textPrimary: "#FFFFFF",
  textSecondary: "#F8BBD0",
  success: "#69F0AE",
  warning: "#FF7043",
  danger: "#E53935",
  border: "#AB47BC",
  shadow: "rgba(236, 64, 122, 0.35)",
};

// 世界（章节）配置
export const WORLDS = [
  { id: 1, name: "花之草原", bg1: "#A5D6A7", bg2: "#81C784", icon: "🌸" },
  { id: 2, name: "糖果森林", bg1: "#F48FB1", bg2: "#EC407A", icon: "🍭" },
  { id: 3, name: "星空海岸", bg1: "#90CAF9", bg2: "#42A5F5", icon: "⭐" },
  { id: 4, name: "雪域高原", bg1: "#B3E5FC", bg2: "#81D4FA", icon: "❄️" },
];

// 默认道具数量
export const DEFAULT_PROPS = {
  shuffle: 3,
  hint: 5,
};

// 初始连击文字
export const COMBO_TEXT = [
  "",
  "Nice!",
  "Sweet!",
  "Great!",
  "Amazing!",
  "Fantastic!",
  "Unbelievable!",
];
