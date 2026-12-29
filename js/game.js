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
    this.time = 0;

    // Ancient temple & jade structures (solid obstacles)
    this.structures = [
      { x: 160, y: 120, w: 48, h: 48, type: "monolith" },
      { x: 752, y: 120, w: 48, h: 48, type: "monolith" },
      { x: 160, y: 372, w: 48, h: 48, type: "monolith" },
      { x: 752, y: 372, w: 48, h: 48, type: "monolith" },
    ];

    // Imperial terrace garden ponds
    this.ponds = [
      { x: 72, y: 210, w: 64, h: 120 },
      { x: 824, y: 210, w: 64, h: 120 },
    ];
  }

  handleKeyDown(key) {
    this.keys.add(key.toLowerCase());
  }

  handleKeyUp(key) {
    this.keys.delete(key.toLowerCase());
  }

  update(dt) {
    this.time += dt;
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

    const nextX = this.player.x + dx * this.player.speed * dt;
    const nextY = this.player.y + dy * this.player.speed * dt;

    // Clamp player within temple inner walls (24px border)
    const minBound = 24;
    const maxX = this.width - minBound - this.player.size;
    const maxY = this.height - minBound - this.player.size;

    const clampedX = Math.max(minBound, Math.min(maxX, nextX));
    const clampedY = Math.max(minBound, Math.min(maxY, nextY));

    if (!this.collidesWithStructures(clampedX, this.player.y)) {
      this.player.x = clampedX;
    }
    if (!this.collidesWithStructures(this.player.x, clampedY)) {
      this.player.y = clampedY;
    }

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

  collidesWithStructures(px, py) {
    const s = this.player.size;
    return this.structures.some(
      (st) => px < st.x + st.w && px + s > st.x && py < st.y + st.h && py + s > st.y
    );
  }

  render() {
    const { ctx, width, height } = this;

    // Ancient temple stone floor
    ctx.fillStyle = "#0c1713";
    ctx.fillRect(0, 0, width, height);

    // Imperial terrace garden beds (left & right)
    ctx.fillStyle = "#10281f";
    ctx.fillRect(24, 24, 130, height - 48);
    ctx.fillRect(width - 154, 24, 130, height - 48);

    // Lotus ponds with subtle animated ripples
    for (const pond of this.ponds) {
      ctx.fillStyle = "#0a332b";
      ctx.fillRect(pond.x, pond.y, pond.w, pond.h);
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pond.x, pond.y, pond.w, pond.h);

      const ripple = 8 + Math.sin(this.time * 2) * 3;
      ctx.strokeStyle = "rgba(110, 231, 183, 0.35)";
      ctx.beginPath();
      ctx.arc(pond.x + pond.w / 2, pond.y + pond.h / 2, ripple, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw 2D reference grid
    if (this.showGrid) {
      ctx.strokeStyle = "rgba(22, 44, 36, 0.85)";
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

    // Central Jade Autoclave Seal
    ctx.strokeStyle = "rgba(212, 175, 55, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(16, 185, 129, 0.3)";
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 52, 0, Math.PI * 2);
    ctx.stroke();

    // Ancient temple perimeter walls
    ctx.strokeStyle = "#1e3f35";
    ctx.lineWidth = 24;
    ctx.strokeRect(12, 12, width - 24, height - 24);

    // Jade structures & monoliths
    for (const st of this.structures) {
      ctx.fillStyle = "#047857";
      ctx.fillRect(st.x, st.y, st.w, st.h);
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 2;
      ctx.strokeRect(st.x, st.y, st.w, st.h);
      // Brass cap detail
      ctx.fillStyle = "#d4af37";
      ctx.fillRect(st.x + 14, st.y + 14, st.w - 28, st.h - 28);
    }

    // Draw player
    ctx.fillStyle = this.player.color;
    ctx.fillRect(this.player.x, this.player.y, this.player.size, this.player.size);
    ctx.strokeStyle = this.player.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(this.player.x, this.player.y, this.player.size, this.player.size);
  }
}
