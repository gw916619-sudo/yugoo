// localStorage 持久化

import type { SaveData } from "./types";
import { DEFAULT_PROPS } from "./config";

const STORAGE_KEY = "match3_save_v1";

function defaultSave(): SaveData {
  return {
    currentWorld: 1,
    currentIndex: 1,
    levelStars: {},
    levelScores: {},
    totalStars: 0,
    props: { ...DEFAULT_PROPS },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    return { ...defaultSave(), ...parsed };
  } catch {
    return defaultSave();
  }
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 忽略
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 忽略
  }
}

// 通关后更新记录
export function completeLevel(
  save: SaveData,
  levelId: number,
  stars: number,
  score: number,
): SaveData {
  const prevStars = save.levelStars[levelId] ?? 0;
  if (stars > prevStars) {
    save.levelStars[levelId] = stars;
  }
  const prevScore = save.levelScores[levelId] ?? 0;
  if (score > prevScore) {
    save.levelScores[levelId] = score;
  }
  // 更新当前进度
  const totalStars = Object.values(save.levelStars).reduce((a, b) => a + b, 0);
  save.totalStars = totalStars;
  writeSave(save);
  return save;
}

export function useProp(save: SaveData, kind: keyof SaveData["props"]): SaveData {
  if (save.props[kind] > 0) {
    save.props[kind]--;
    writeSave(save);
  }
  return save;
}
