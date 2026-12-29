import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const game = new Game(canvas);

const mainMenu = document.getElementById("main-menu");
const settingsMenu = document.getElementById("settings-menu");
const statusText = document.getElementById("status-text");
const btnPlay = document.getElementById("btn-play");
const btnSettings = document.getElementById("btn-settings");
const btnSettingsBack = document.getElementById("btn-settings-back");
const toggleGrid = document.getElementById("toggle-grid");

function showMainMenu() {
  game.isPaused = true;
  mainMenu.classList.remove("hidden");
  settingsMenu.classList.add("hidden");
  statusText.textContent = "Phase 04 — Main Menu";
}

function startGame() {
  game.isPaused = false;
  mainMenu.classList.add("hidden");
  settingsMenu.classList.add("hidden");
  statusText.textContent = "Phase 04 — Exploring Chamber";
}

btnPlay.addEventListener("click", startGame);

btnSettings.addEventListener("click", () => {
  mainMenu.classList.add("hidden");
  settingsMenu.classList.remove("hidden");
  statusText.textContent = "Phase 04 — Settings";
});

btnSettingsBack.addEventListener("click", showMainMenu);

toggleGrid.addEventListener("change", (event) => {
  game.showGrid = event.target.checked;
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (game.isPaused && !settingsMenu.classList.contains("hidden")) {
      showMainMenu();
    } else if (!game.isPaused) {
      showMainMenu();
    }
    return;
  }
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
