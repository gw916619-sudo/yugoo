// 入口文件

import "./index.css";
import { Game } from "./game/game";
import { render } from "./game/renderer";
import { CANVAS_WIDTH, CANVAS_HEIGHT } from "./game/config";

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`缺少必要元素: ${selector}`);
  }
  return element;
}

window.addEventListener("DOMContentLoaded", () => {
  const canvas = requireElement<HTMLCanvasElement>("#game-canvas");

  // 自适应缩放
  const root = requireElement<HTMLElement>("#root");
  function resize() {
    const w = root.clientWidth;
    const h = root.clientHeight;
    const scale = Math.min(w / CANVAS_WIDTH, h / CANVAS_HEIGHT);
    canvas.style.width = `${CANVAS_WIDTH * scale}px`;
    canvas.style.height = `${CANVAS_HEIGHT * scale}px`;
  }
  window.addEventListener("resize", resize);
  resize();

  const game = new Game(canvas);

  // 启动自定义循环：外部驱动，每帧调用 game.step + render(game)
  game.running = true;
  game.lastTime = performance.now();
  const step = (t: number) => {
    if (!game.running) return;
    const dtRaw = Math.min(0.05, (t - game.lastTime) / 1000);
    game.lastTime = t;
    game.step(dtRaw);
    render(game);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);

  // 输入
  function getMousePos(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener("mousemove", (e) => {
    const { x, y } = getMousePos(e);
    game.handleMove(x, y);
  });

  canvas.addEventListener("click", (e) => {
    const { x, y } = getMousePos(e);
    // 先检查是否点到了阳光
    if (game.scene === "playing" && game.handleSunClick(x, y)) {
      return;
    }
    game.handleClick(x, y);
  });

  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    const { x, y } = getMousePos(e);
    game.handleRightClick(x, y);
  });

  // 触摸支持
  canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const x = (touch.clientX - rect.left) * scaleX;
    const y = (touch.clientY - rect.top) * scaleY;
    game.handleMove(x, y);
    if (game.scene === "playing" && game.handleSunClick(x, y)) {
      return;
    }
    game.handleClick(x, y);
  }, { passive: false });

  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const x = (touch.clientX - rect.left) * scaleX;
    const y = (touch.clientY - rect.top) * scaleY;
    game.handleMove(x, y);
  }, { passive: false });

  // 键盘
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (game.scene === "playing") {
        game.selectedPlantType = null;
        game.shovelMode = false;
      }
    }
    if (e.key === " " && game.scene === "playing") {
      e.preventDefault();
      game.paused = !game.paused;
    }
  });
});
