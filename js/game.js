export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = canvas.width;
    this.height = canvas.height;

    this.keys = new Set();
    this.player = {
      x: this.width / 2 - 16,
      y: this.height / 2 - 16,
      size: 32,
      speed: 240,
      color: "#10b981",
      borderColor: "#6ee7b7",
    };

    this.gridSize = 48;
    this.showGrid = true;
    this.isPaused = true;

    this.score = 0;
    this.pressure = 35; // 0 - 100%
    this.level = 1;
    this.levelProgress = 0; // 0 - 100%
  }

  handleKeyDown(key) {
    this.keys.add(key.toLowerCase());
  }

  handleKeyUp(key) {
    this.keys.delete(key.toLowerCase());
  }

  update(dt) {
    if (this.isPaused) return;

    let dx = 0;
    let dy = 0;

    if (this.keys.has("w") || this.keys.has("arrowup")) dy -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) dy += 1;
    if (this.keys.has("a") || this.keys.has("arrowleft")) dx -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) dx += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    this.player.x += dx * this.player.speed * dt;
    this.player.y += dy * this.player.speed * dt;

    // Clamp player within canvas bounds
    this.player.x = Math.max(0, Math.min(this.width - this.player.size, this.player.x));
    this.player.y = Math.max(0, Math.min(this.height - this.player.size, this.player.y));

    // Update dashboard metrics
    const isMoving = dx !== 0 || dy !== 0;
    if (isMoving) {
      this.pressure = Math.min(100, this.pressure + 12 * dt);
      this.levelProgress += 8 * dt;
      this.score += Math.round(25 * dt);
    } else {
      this.pressure = Math.max(20, this.pressure - 6 * dt);
    }

    if (this.levelProgress >= 100) {
      this.level += 1;
      this.levelProgress = 0;
      this.score += 100;
    }
  }

  render() {
    const { ctx, width, height } = this;

    // Clear background
    ctx.fillStyle = "#0c1713";
    ctx.fillRect(0, 0, width, height);

    // Draw 2D reference grid
    if (this.showGrid) {
      ctx.strokeStyle = "#162c24";
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x += this.gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += this.gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }

    // Draw player
    ctx.fillStyle = this.player.color;
    ctx.fillRect(this.player.x, this.player.y, this.player.size, this.player.size);
    ctx.strokeStyle = this.player.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(this.player.x, this.player.y, this.player.size, this.player.size);
  }
}
