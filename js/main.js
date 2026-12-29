import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const game = new Game(canvas);

const mainMenu = document.getElementById("main-menu");
const settingsMenu = document.getElementById("settings-menu");
const completionMenu = document.getElementById("completion-menu");
const completionScore = document.getElementById("completion-score");
const btnNextLevel = document.getElementById("btn-next-level");
const btnCompletionMenu = document.getElementById("btn-completion-menu");
const statusText = document.getElementById("status-text");
const btnPlay = document.getElementById("btn-play");
const btnSettings = document.getElementById("btn-settings");
const btnSettingsBack = document.getElementById("btn-settings-back");
const toggleGrid = document.getElementById("toggle-grid");
const hudScore = document.getElementById("hud-score");
const hudTrays = document.getElementById("hud-trays");
const hudPressure = document.getElementById("hud-pressure");
const pressureStatus = document.getElementById("pressure-status");
const pressureFill = document.getElementById("pressure-fill");
const hudLevel = document.getElementById("hud-level");
const hudProgressPct = document.getElementById("hud-progress-pct");
const levelProgressFill = document.getElementById("level-progress-fill");
const levelButtons = document.querySelectorAll(".btn-level");

function refreshLevelButtons() {
  levelButtons.forEach((btn) => {
    const lvl = Number(btn.dataset.level);
    const unlocked = lvl <= game.unlockedLevel;
    btn.disabled = !unlocked;
    btn.textContent = unlocked ? `Lvl ${lvl}` : `Lvl ${lvl} 🔒`;
    btn.classList.toggle("active", lvl === game.level);
  });
}

levelButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const lvl = Number(btn.dataset.level);
    if (lvl <= game.unlockedLevel) {
      game.loadLevel(lvl);
      refreshLevelButtons();
    }
  });
});

refreshLevelButtons();

function updateDashboard() {
  hudScore.textContent = game.score.toLocaleString();
  const sterilizedCount = game.autoclaves.filter((ac) => ac.trayState === "sterilized").length;
  hudTrays.textContent = `${sterilizedCount} / ${game.autoclaves.length}`;

  if (game.levelComplete && completionMenu.classList.contains("hidden")) {
    completionScore.textContent = `Score: ${game.score.toLocaleString()}`;
    completionMenu.classList.remove("hidden");
    statusText.textContent = "Phase 13 — Chamber Sterilized!";
  }
  const psi = Math.round(60 + game.pressure * 1.4);
  hudPressure.textContent = `${psi} PSI`;
  pressureFill.style.width = `${Math.round(game.pressure)}%`;

  if (game.pressure < 30) {
    pressureStatus.textContent = "LOW";
    pressureStatus.className = "status-badge status-low";
  } else if (game.pressure <= 75) {
    pressureStatus.textContent = "SAFE";
    pressureStatus.className = "status-badge status-safe";
  } else {
    pressureStatus.textContent = "HIGH";
    pressureStatus.className = "status-badge status-high";
  }
  hudLevel.textContent = `Level ${game.level}`;
  const pct = Math.round(game.levelProgress);
  hudProgressPct.textContent = `${pct}%`;
  levelProgressFill.style.width = `${pct}%`;
}

function showMainMenu() {
  game.isPaused = true;
  refreshLevelButtons();
  mainMenu.classList.remove("hidden");
  settingsMenu.classList.add("hidden");
  statusText.textContent = "Phase 15 — Main Menu";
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

btnNextLevel.addEventListener("click", () => {
  const nextLvl = game.level < game.maxLevel ? game.level + 1 : 1;
  game.loadLevel(nextLvl);
  refreshLevelButtons();
  completionMenu.classList.add("hidden");
  startGame();
});

btnCompletionMenu.addEventListener("click", () => {
  completionMenu.classList.add("hidden");
  showMainMenu();
});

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
  updateDashboard();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
