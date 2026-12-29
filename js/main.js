import { Game } from "./game.js";
import { AudioManager } from "./audio.js";

const canvas = document.getElementById("game-canvas");
const audio = new AudioManager();
const game = new Game(canvas, audio);

const mainMenu = document.getElementById("main-menu");
const settingsMenu = document.getElementById("settings-menu");
const pauseMenu = document.getElementById("pause-menu");
const btnPause = document.getElementById("btn-pause");
const btnResume = document.getElementById("btn-resume");
const btnPauseSettings = document.getElementById("btn-pause-settings");
const btnPauseMain = document.getElementById("btn-pause-main");
const togglePointer = document.getElementById("toggle-pointer");
const rangeSpeed = document.getElementById("range-speed");
let pointerEnabled = true;
const completionMenu = document.getElementById("completion-menu");
const completionTitle = document.getElementById("completion-title");
const completionSubtitle = document.getElementById("completion-subtitle");
const completionScore = document.getElementById("completion-score");
const completionBest = document.getElementById("completion-best");
const btnNextLevel = document.getElementById("btn-next-level");
const btnReplayLevel = document.getElementById("btn-replay-level");
const btnCompletionMenu = document.getElementById("btn-completion-menu");
const gameoverMenu = document.getElementById("gameover-menu");
const gameoverScore = document.getElementById("gameover-score");
const btnRestartLevel = document.getElementById("btn-restart-level");
const btnGameoverMenu = document.getElementById("btn-gameover-menu");
const statusText = document.getElementById("status-text");
const btnPlay = document.getElementById("btn-play");
const btnSettings = document.getElementById("btn-settings");
const btnSettingsBack = document.getElementById("btn-settings-back");
const toggleGrid = document.getElementById("toggle-grid");
const hudScore = document.getElementById("hud-score");
const hudBest = document.getElementById("hud-best");
const hudTrays = document.getElementById("hud-trays");
const hudPressure = document.getElementById("hud-pressure");
const pressureStatus = document.getElementById("pressure-status");
const pressureFill = document.getElementById("pressure-fill");
const hudLevel = document.getElementById("hud-level");
const hudProgressPct = document.getElementById("hud-progress-pct");
const levelProgressFill = document.getElementById("level-progress-fill");
const levelButtons = document.querySelectorAll(".btn-level");

function refreshLevelButtons() {
  const labels = { 1: "Easy", 2: "Medium", 3: "Hard" };
  levelButtons.forEach((btn) => {
    const lvl = Number(btn.dataset.level);
    btn.disabled = false;
    btn.textContent = labels[lvl] || `Lvl ${lvl}`;
    btn.classList.toggle("active", lvl === game.level);
  });
}

levelButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const lvl = Number(btn.dataset.level);
    game.loadLevel(lvl);
    refreshLevelButtons();
  });
});

refreshLevelButtons();

function updateDashboard() {
  hudScore.textContent = game.score.toLocaleString();
  if (game.score > game.bestScore) {
    game.bestScore = game.score;
  }
  hudBest.textContent = game.bestScore.toLocaleString();
  const sterilizedCount = game.autoclaves.filter((ac) => ac.trayState === "sterilized").length;
  hudTrays.textContent = `${sterilizedCount} / ${game.autoclaves.length}`;

  if (game.levelComplete && completionMenu.classList.contains("hidden")) {
    const isFinalVictory = game.level >= game.maxLevel;
    completionTitle.textContent = isFinalVictory ? "Imperial Victory!" : "Chamber Sterilized";
    completionSubtitle.textContent = isFinalVictory
      ? "All 3 Jade Autoclave Levels Mastered"
      : "All Jade-Tablet Trays Complete";
    btnNextLevel.textContent = isFinalVictory ? "Play Again (Easy)" : "Next Level";
    completionScore.textContent = `Score: ${game.score.toLocaleString()}`;
    completionBest.textContent = `Best Score: ${game.bestScore.toLocaleString()}`;
    completionMenu.classList.remove("hidden");
    statusText.textContent = isFinalVictory ? "Phase 23 — Victory!" : "Phase 23 — Level Complete!";
  }

  if (game.gameOver && gameoverMenu.classList.contains("hidden")) {
    gameoverScore.textContent = `Score: ${game.score.toLocaleString()}`;
    gameoverMenu.classList.remove("hidden");
    statusText.textContent = "Phase 23 — Game Over";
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
  pauseMenu.classList.add("hidden");
  btnPause.classList.add("hidden");
  statusText.textContent = "Jade Autoclave — Main Menu";
}

function showPauseMenu() {
  game.isPaused = true;
  pauseMenu.classList.remove("hidden");
  settingsMenu.classList.add("hidden");
  btnPause.textContent = "Resume";
  statusText.textContent = "Jade Autoclave — Paused";
}

function startGame() {
  game.isPaused = false;
  audio.startMusic();
  mainMenu.classList.add("hidden");
  settingsMenu.classList.add("hidden");
  pauseMenu.classList.add("hidden");
  btnPause.classList.remove("hidden");
  btnPause.textContent = "Pause";
  statusText.textContent = "Jade Autoclave — Exploring Chamber";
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

btnReplayLevel.addEventListener("click", () => {
  game.loadLevel(game.level);
  completionMenu.classList.add("hidden");
  startGame();
});

btnCompletionMenu.addEventListener("click", () => {
  completionMenu.classList.add("hidden");
  showMainMenu();
});

btnRestartLevel.addEventListener("click", () => {
  game.loadLevel(game.level);
  gameoverMenu.classList.add("hidden");
  startGame();
});

btnGameoverMenu.addEventListener("click", () => {
  gameoverMenu.classList.add("hidden");
  showMainMenu();
});

toggleGrid.addEventListener("change", (event) => {
  game.showGrid = event.target.checked;
});

btnPause.addEventListener("click", () => {
  if (game.isPaused) {
    startGame();
  } else {
    showPauseMenu();
  }
});
btnResume.addEventListener("click", startGame);
btnPauseSettings.addEventListener("click", () => {
  pauseMenu.classList.add("hidden");
  settingsMenu.classList.remove("hidden");
  statusText.textContent = "Phase 21 — Settings";
});
btnPauseMain.addEventListener("click", showMainMenu);

togglePointer.addEventListener("change", (event) => {
  pointerEnabled = event.target.checked;
  if (!pointerEnabled) game.player.pointerTarget = null;
});

rangeSpeed.addEventListener("input", (event) => {
  game.player.speed = Number(event.target.value);
});
  game.showGrid = event.target.checked;
});

document.getElementById("toggle-audio").addEventListener("change", (event) => {
  audio.enabled = event.target.checked;
  if (!audio.enabled) {
    audio.stopMusic();
  } else if (!game.isPaused) {
    audio.startMusic();
  }
});

window.addEventListener("keydown", (event) => {
  if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
    event.preventDefault();
  }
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

function setPointerTarget(clientX, clientY) {
  if (game.isPaused || !pointerEnabled) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  game.player.pointerTarget = {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

let pointerDown = false;
canvas.addEventListener("pointerdown", (event) => {
  pointerDown = true;
  setPointerTarget(event.clientX, event.clientY);
});
canvas.addEventListener("pointermove", (event) => {
  if (pointerDown) setPointerTarget(event.clientX, event.clientY);
});
window.addEventListener("pointerup", () => {
  pointerDown = false;
});

document.getElementById("btn-touch-jump").addEventListener("click", () => game.handleKeyDown(" "));
document.getElementById("btn-touch-interact").addEventListener("click", () => game.handleKeyDown("e"));
document.getElementById("btn-touch-vent").addEventListener("click", () => game.handleKeyDown("q"));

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
