// 消消乐游戏入口

import "./index.css";
import { Game } from "./game/index";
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

  // 启动游戏循环
  game.running = true;
  game.lastTime = performance.now();
  const step = (t: number) => {
    if (!game.running) return;
    const dtRaw = Math.min(0.05, (t - game.lastTime) / 1000);
    game.lastTime = t;
    game.step(dtRaw);
    game.render();
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);

  // 输入：坐标转换
  function getPos(e: MouseEvent | Touch) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener("click", (e) => {
    const { x, y } = getPos(e);
    game.handleClick(x, y);
  });

  canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const { x, y } = getPos(touch);
    game.handleClick(x, y);
  }, { passive: false });

  // 键盘快捷键
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && game.scene === "playing") {
      game.scene = "worldmap" as any;
    }
  });

  // 标签页隐藏时暂停
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      game.running = false;
    } else {
      game.running = true;
      game.lastTime = performance.now();
      requestAnimationFrame(step);
    }
  });
});
