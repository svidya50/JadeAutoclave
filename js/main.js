import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const game = new Game(canvas);

window.addEventListener("keydown", (event) => {
  game.handleKeyDown(event.key);
});

window.addEventListener("keyup", (event) => {
  game.handleKeyUp(event.key);
});

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  game.update(dt);
  game.render();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
