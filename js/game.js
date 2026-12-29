export class Game {
  constructor(canvas, audio = null) {
    this.canvas = canvas;
    this.audio = audio;
    this.ctx = canvas.getContext("2d");
    this.width = canvas.width;
    this.height = canvas.height;

    this.keys = new Set();
    this.player = {
      x: this.width / 2 - 16,
      y: this.height / 2 - 16,
      z: 0,
      vz: 0,
      jumpForce: 320,
      gravity: 980,
      isGrounded: true,
      landTimer: 0,
      hitTimer: 0,
      standingPlatform: null,
      facingX: 0,
      facingY: 1,
      size: 32,
      speed: 260,
      pointerTarget: null,
      color: "#10b981",
      borderColor: "#6ee7b7",
    };

    this.gridSize = 48;
    this.showGrid = true;
    this.isPaused = true;

    this.score = 0;
    this.bestScore = Number(localStorage.getItem("jade_autoclave_best_score") || 0);
    this.pressure = 35; // 0 - 100%
    this.level = 1;
    this.maxLevel = 3;
    this.unlockedLevel = Number(localStorage.getItem("jade_autoclave_unlocked_level") || 1);
    this.levelConfigs = {
      1: { name: "Easy · Outer Terrace", platformSpeedMult: 1.0, cycleDuration: 3.0, pressureDrift: 5 },
      2: { name: "Medium · Jade Sanctum", platformSpeedMult: 1.35, cycleDuration: 4.0, pressureDrift: 7 },
      3: { name: "Hard · Imperial Core", platformSpeedMult: 1.7, cycleDuration: 5.0, pressureDrift: 9 },
    };
    this.levelProgress = 0; // 0 - 100%
    this.levelComplete = false;
    this.gameOver = false;
    this.lives = 3;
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

    // Stone & moving platforms
    this.platforms = [
      { x: 260, y: 220, w: 96, h: 48, elevation: 26, moving: false, dx: 0, dy: 0 },
      { x: 604, y: 220, w: 96, h: 48, elevation: 26, moving: false, dx: 0, dy: 0 },
      {
        x: 420,
        y: 130,
        w: 110,
        h: 44,
        elevation: 32,
        moving: true,
        vx: 90,
        minX: 300,
        maxX: 550,
        dx: 0,
        dy: 0,
      },
      {
        x: 420,
        y: 366,
        w: 110,
        h: 44,
        elevation: 32,
        moving: true,
        vx: -90,
        minX: 300,
        maxX: 550,
        dx: 0,
        dy: 0,
      },
    ];

    // Interactive steam valves
    this.valves = [
      { x: 308, y: 180, radius: 14, active: false },
      { x: 652, y: 180, radius: 14, active: false },
      { x: 480, y: 270, radius: 16, active: false },
    ];
    this.steamParticles = [];

    // Jade-tablet autoclave assemblies with sealed sterilization trays
    this.autoclaves = [
      { x: 240, y: 410, w: 68, h: 46, trayState: "sealed", cycleTimer: 0, cycleDuration: 3.0 },
      { x: 652, y: 410, w: 68, h: 46, trayState: "sealed", cycleTimer: 0, cycleDuration: 3.0 },
    ];

    // Stone counterweights for pressure balancing puzzles
    this.counterweights = [
      { x: 370, y: 260, size: 28, engaged: false, scored: false },
      { x: 562, y: 260, size: 28, engaged: false, scored: false },
    ];

    // Moving hazards (scaled per difficulty in loadLevel)
    this.hazards = [
      { x: 480, y: 200, radius: 14, vx: 110, vy: 0, minX: 220, maxX: 740 },
    ];
  }

  loadLevel(levelNum) {
    this.level = Math.max(1, Math.min(this.maxLevel, levelNum));
    this.levelProgress = 0;
    this.levelComplete = false;
    this.gameOver = false;
    this.lives = 3;
    this.pressure = 35;
    this.steamParticles = [];

    // Reset player position & physics state
    this.player.x = this.width / 2 - this.player.size / 2;
    this.player.y = this.height / 2 - this.player.size / 2;
    this.player.z = 0;
    this.player.vz = 0;
    this.player.isGrounded = true;
    this.player.standingPlatform = null;
    this.player.pointerTarget = null;
    this.player.hitTimer = 0;

    const cfg = this.levelConfigs[this.level];

    // Progressive obstacles per difficulty level
    const baseStructures = [
      { x: 160, y: 120, w: 48, h: 48, type: "monolith" },
      { x: 752, y: 120, w: 48, h: 48, type: "monolith" },
      { x: 160, y: 372, w: 48, h: 48, type: "monolith" },
      { x: 752, y: 372, w: 48, h: 48, type: "monolith" },
    ];
    if (this.level >= 2) {
      baseStructures.push(
        { x: 350, y: 195, w: 40, h: 40, type: "monolith" },
        { x: 570, y: 195, w: 40, h: 40, type: "monolith" }
      );
    }
    if (this.level >= 3) {
      baseStructures.push(
        { x: 350, y: 315, w: 40, h: 40, type: "monolith" },
        { x: 570, y: 315, w: 40, h: 40, type: "monolith" }
      );
    }
    this.structures = baseStructures;

    for (const ac of this.autoclaves) {
      ac.trayState = "sealed";
      ac.cycleTimer = 0;
      ac.cycleDuration = cfg.cycleDuration;
    }
    for (const v of this.valves) v.active = false;
    for (const cw of this.counterweights) {
      cw.engaged = false;
      cw.scored = false;
    }

    // Moving hazards scaled by difficulty (Easy: 1, Medium: 2, Hard: 3)
    const hazardList = [
      { x: 480, y: 200, radius: 14, vx: 110 * cfg.platformSpeedMult, vy: 0, minX: 220, maxX: 740 },
    ];
    if (this.level >= 2) {
      hazardList.push({
        x: 480,
        y: 340,
        radius: 14,
        vx: -125 * cfg.platformSpeedMult,
        vy: 0,
        minX: 220,
        maxX: 740,
      });
    }
    if (this.level >= 3) {
      hazardList.push({
        x: 480,
        y: 270,
        radius: 16,
        vx: 0,
        vy: 130 * cfg.platformSpeedMult,
        minY: 100,
        maxY: 440,
      });
    }
    this.hazards = hazardList;
  }

  handleKeyDown(key) {
    const k = key.toLowerCase();
    this.keys.add(k);
    if (k === " " && !this.isPaused && this.player.isGrounded) {
      this.player.vz = this.player.jumpForce;
      this.player.isGrounded = false;
      this.audio?.playJump();
    }
    if (k === "e" && !this.isPaused) {
      if (!this.toggleNearbyValve() && !this.interactWithNearbyAutoclave()) {
        this.toggleNearbyCounterweight();
      }
    }
    if (k === "q" && !this.isPaused) {
      this.pressure = Math.max(10, this.pressure - 12);
      this.audio?.playSteamVent();
    }
  }

  toggleNearbyValve() {
    const px = this.player.x + this.player.size / 2;
    const py = this.player.y + this.player.size / 2;
    for (const valve of this.valves) {
      const dist = Math.hypot(px - valve.x, py - valve.y);
      if (dist <= 54) {
        valve.active = !valve.active;
        this.audio?.playValve();
        if (valve.active) {
          this.pressure = Math.min(100, this.pressure + 15);
          this.score += 50;
          this.levelProgress += 15;
        }
        return true;
      }
    }
    return false;
  }

  interactWithNearbyAutoclave() {
    const px = this.player.x + this.player.size / 2;
    const py = this.player.y + this.player.size / 2;
    for (const ac of this.autoclaves) {
      const cx = ac.x + ac.w / 2;
      const cy = ac.y + ac.h / 2;
      if (Math.hypot(px - cx, py - cy) <= 70) {
        if (ac.trayState === "sealed" && this.pressure >= 30) {
          ac.trayState = "sterilizing";
          ac.cycleTimer = 0;
          this.pressure = Math.max(20, this.pressure - 10);
          this.audio?.playAutoclaveStart();
        } else if (ac.trayState === "sterilized") {
          ac.trayState = "sealed";
        }
        return true;
      }
    }
    return false;
  }

  toggleNearbyCounterweight() {
    const px = this.player.x + this.player.size / 2;
    const py = this.player.y + this.player.size / 2;
    for (const cw of this.counterweights) {
      const cx = cw.x + cw.size / 2;
      const cy = cw.y + cw.size / 2;
      if (Math.hypot(px - cx, py - cy) <= 56) {
        cw.engaged = !cw.engaged;
        if (cw.engaged && !cw.scored) {
          cw.scored = true;
          this.score += 75;
        }
        return true;
      }
    }
    return false;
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

    if (dx !== 0 || dy !== 0) {
      this.player.pointerTarget = null;
    } else if (this.player.pointerTarget) {
      const px = this.player.x + this.player.size / 2;
      const py = this.player.y + this.player.size / 2;
      const tx = this.player.pointerTarget.x - px;
      const ty = this.player.pointerTarget.y - py;
      const dist = Math.hypot(tx, ty);
      if (dist > 6) {
        dx = tx / dist;
        dy = ty / dist;
      } else {
        this.player.pointerTarget = null;
      }
    }

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    if (dx !== 0 || dy !== 0) {
      this.player.facingX = dx;
      this.player.facingY = dy;
    }

    // Update moving platforms (accelerated by level difficulty & active steam flow)
    const activeValveCount = this.valves.filter((v) => v.active).length;
    const cfg = this.levelConfigs[this.level];
    const steamBoost = cfg.platformSpeedMult * (1 + activeValveCount * 0.25);
    for (const plat of this.platforms) {
      if (plat.moving) {
        const prevX = plat.x;
        plat.x += plat.vx * steamBoost * dt;
        if (plat.x <= plat.minX) {
          plat.x = plat.minX;
          plat.vx = Math.abs(plat.vx);
        } else if (plat.x >= plat.maxX) {
          plat.x = plat.maxX;
          plat.vx = -Math.abs(plat.vx);
        }
        plat.dx = plat.x - prevX;
      } else {
        plat.dx = 0;
      }
    }

    // Carry player if standing on a moving platform
    if (this.player.standingPlatform && this.player.isGrounded) {
      this.player.x += this.player.standingPlatform.dx;
      this.player.y += this.player.standingPlatform.dy;
    }

    // Jump & landing physics + platform collision
    const prevZ = this.player.z;
    if (!this.player.isGrounded) {
      this.player.z += this.player.vz * dt;
      this.player.vz -= this.player.gravity * dt;

      // Check landing on elevated stone/moving platforms
      if (this.player.vz <= 0) {
        const plat = this.getPlatformUnderPlayer(this.player.x, this.player.y);
        if (plat && prevZ >= plat.elevation - 4 && this.player.z <= plat.elevation) {
          this.player.z = plat.elevation;
          this.player.vz = 0;
          this.player.isGrounded = true;
          this.player.standingPlatform = plat;
          this.player.landTimer = 0.22;
        }
      }

      // Check landing on temple floor
      if (this.player.z <= 0) {
        this.player.z = 0;
        this.player.vz = 0;
        this.player.isGrounded = true;
        this.player.standingPlatform = null;
        this.player.landTimer = 0.22;
      }
    } else if (this.player.standingPlatform) {
      // Check if player walked off the platform
      const stillOn = this.getPlatformUnderPlayer(this.player.x, this.player.y);
      if (stillOn !== this.player.standingPlatform) {
        this.player.standingPlatform = null;
        this.player.isGrounded = false;
        this.player.vz = 0;
      }
    }
    if (this.player.landTimer > 0) {
      this.player.landTimer = Math.max(0, this.player.landTimer - dt);
    }
    if (this.player.hitTimer > 0) {
      this.player.hitTimer = Math.max(0, this.player.hitTimer - dt);
    }

    // Update moving hazards & check collision (player can jump over them when z >= 12)
    for (const hz of this.hazards) {
      hz.x += hz.vx * dt;
      hz.y += hz.vy * dt;
      if (hz.vx !== 0 && (hz.x <= hz.minX || hz.x >= hz.maxX)) {
        hz.x = Math.max(hz.minX, Math.min(hz.maxX, hz.x));
        hz.vx *= -1;
      }
      if (hz.vy !== 0 && (hz.y <= hz.minY || hz.y >= hz.maxY)) {
        hz.y = Math.max(hz.minY, Math.min(hz.maxY, hz.y));
        hz.vy *= -1;
      }

      if (this.player.hitTimer <= 0 && this.player.z < 12) {
        const px = this.player.x + this.player.size / 2;
        const py = this.player.y + this.player.size / 2;
        if (Math.hypot(px - hz.x, py - hz.y) < hz.radius + this.player.size * 0.4) {
          this.player.hitTimer = 1.0;
          this.score = Math.max(0, this.score - 50);
          this.pressure = Math.min(100, this.pressure + 8);
          this.lives -= 1;
          this.audio?.playHit();
          if (this.lives <= 0) {
            this.gameOver = true;
            this.isPaused = true;
          }
        }
      }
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

    // Update dashboard & pressure mechanics
    const activeValves = this.valves.filter((v) => v.active).length;
    const isMoving = dx !== 0 || dy !== 0;

    if (activeValves > 0) {
      this.pressure = Math.min(100, this.pressure + activeValves * 7 * dt);
    } else if (!isMoving) {
      this.pressure = Math.max(15, this.pressure - cfg.pressureDrift * dt);
    }

    if (isMoving) {
      this.pressure = Math.min(100, this.pressure + 4 * dt);
      this.levelProgress += 8 * dt;
      this.score += Math.round(25 * dt);
    }

    // Counterweight pressure balancing: gently pulls pressure toward 52% (SAFE zone)
    const engagedWeights = this.counterweights.filter((cw) => cw.engaged).length;
    if (engagedWeights > 0) {
      const targetPressure = 52;
      const diff = targetPressure - this.pressure;
      this.pressure += Math.sign(diff) * Math.min(Math.abs(diff), engagedWeights * 6 * dt);
    }

    // Bonus for maintaining safe pressure (30% - 75%)
    if (this.pressure >= 30 && this.pressure <= 75) {
      this.score += Math.round(10 * dt);
    }

    // Update autoclave sterilization cycles
    for (const ac of this.autoclaves) {
      if (ac.trayState === "sterilizing") {
        ac.cycleTimer += dt;
        if (ac.cycleTimer >= ac.cycleDuration) {
          ac.trayState = "sterilized";
          ac.cycleTimer = ac.cycleDuration;
          this.score += 150 * this.level;
          this.levelProgress += 25;
          this.audio?.playSterilizeComplete();
        }
      }
    }

    // Check successful completion condition (all trays sterilized)
    if (!this.levelComplete && this.autoclaves.every((ac) => ac.trayState === "sterilized")) {
      this.levelComplete = true;
      this.isPaused = true;
      const safeBonus = this.pressure >= 30 && this.pressure <= 75 ? 100 : 0;
      this.score += 250 * this.level + safeBonus;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        localStorage.setItem("jade_autoclave_best_score", String(this.bestScore));
      }
      if (this.level < this.maxLevel && this.unlockedLevel <= this.level) {
        this.unlockedLevel = this.level + 1;
        localStorage.setItem("jade_autoclave_unlocked_level", String(this.unlockedLevel));
      }
    }

    if (this.levelProgress >= 100) {
      this.level += 1;
      this.levelProgress = 0;
      this.score += 100;
    }

    // Emit & update realistic steam flow particles (capped at 120 for performance)
    if (this.steamParticles.length < 120) {
      for (const valve of this.valves) {
      if (valve.active && Math.random() < 0.55) {
        this.steamParticles.push({
          x: valve.x + (Math.random() - 0.5) * 12,
          y: valve.y - 6,
          vx: (Math.random() - 0.5) * 18,
          vy: -45 - Math.random() * 35,
          alpha: 0.65,
          size: 6 + Math.random() * 6,
        });
      }
    }
    for (const ac of this.autoclaves) {
      if (ac.trayState === "sterilizing" && Math.random() < 0.5) {
        this.steamParticles.push({
          x: ac.x + ac.w / 2 + (Math.random() - 0.5) * 24,
          y: ac.y,
          vx: (Math.random() - 0.5) * 14,
          vy: -35 - Math.random() * 25,
          alpha: 0.6,
          size: 7 + Math.random() * 6,
        });
      }
    }
    }
    for (let i = this.steamParticles.length - 1; i >= 0; i--) {
      const sp = this.steamParticles[i];
      sp.x += (sp.vx + Math.sin(this.time * 5 + sp.y * 0.05) * 14) * dt;
      sp.y += sp.vy * dt;
      sp.alpha -= 0.55 * dt;
      sp.size += 10 * dt;
      if (sp.alpha <= 0) {
        this.steamParticles.splice(i, 1);
      }
    }

    // Steam updraft: boost player jump height when airborne near an active valve
    if (!this.player.isGrounded) {
      const px = this.player.x + this.player.size / 2;
      const py = this.player.y + this.player.size / 2;
      for (const valve of this.valves) {
        if (valve.active && Math.hypot(px - valve.x, py - valve.y) <= 44) {
          this.player.vz += 420 * dt;
          break;
        }
      }
    }
  }

  collidesWithStructures(px, py) {
    const s = this.player.size;
    return this.structures.some(
      (st) => px < st.x + st.w && px + s > st.x && py < st.y + st.h && py + s > st.y
    );
  }

  getPlatformUnderPlayer(px, py) {
    const s = this.player.size;
    const cx = px + s / 2;
    const cy = py + s / 2;
    return this.platforms.find(
      (p) => cx >= p.x && cx <= p.x + p.w && cy >= p.y && cy <= p.y + p.h
    ) || null;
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

    // Stone & moving platforms
    for (const plat of this.platforms) {
      // Platform drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.fillRect(plat.x + 4, plat.y + 6, plat.w, plat.h);

      // Platform stone body
      ctx.fillStyle = plat.moving ? "#1b3a30" : "#1a2e28";
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

      // Carved stone/jade trim
      ctx.strokeStyle = plat.moving ? "#d4af37" : "#34d399";
      ctx.lineWidth = 2;
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
    }

      {
        x: 420,
        y: 366,
        w: 110,
        h: 44,
        elevation: 32,
        moving: true,
        vx: -90,
        minX: 300,
        maxX: 550,
        dx: 0,
        dy: 0,
      },
    ];

    // Interactive steam valves
    const px = this.player.x + this.player.size / 2;
    const py = this.player.y + this.player.size / 2;
    for (const valve of this.valves) {
      ctx.fillStyle = valve.active ? "#10b981" : "#374151";
      ctx.beginPath();
      ctx.arc(valve.x, valve.y, valve.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Valve cross handle
      ctx.beginPath();
      ctx.moveTo(valve.x - 6, valve.y);
      ctx.lineTo(valve.x + 6, valve.y);
      ctx.moveTo(valve.x, valve.y - 6);
      ctx.lineTo(valve.x, valve.y + 6);
      ctx.stroke();

      if (Math.hypot(px - valve.x, py - valve.y) <= 54) {
        ctx.fillStyle = "#ecfdf5";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("[E]", valve.x, valve.y - valve.radius - 8);
      }
    }

    // Jade-tablet autoclave assemblies & sealed sterilization trays
    for (const ac of this.autoclaves) {
      // Autoclave chamber housing
      ctx.fillStyle = "#122620";
      ctx.fillRect(ac.x, ac.y, ac.w, ac.h);
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 2;
      ctx.strokeRect(ac.x, ac.y, ac.w, ac.h);

      // Sealed sterilization tray inside
      const trayColor =
        ac.trayState === "sterilized"
          ? "#6ee7b7"
          : ac.trayState === "sterilizing"
            ? "#d4af37"
            : "#047857";
      ctx.fillStyle = trayColor;
      ctx.fillRect(ac.x + 10, ac.y + 12, ac.w - 20, ac.h - 24);

      // Jade tablet emblem on tray
      ctx.fillStyle = "#ecfdf5";
      ctx.fillRect(ac.x + ac.w / 2 - 6, ac.y + ac.h / 2 - 4, 12, 8);

      // Cycle progress bar & percentage
      if (ac.trayState === "sterilizing") {
        const pct = ac.cycleTimer / ac.cycleDuration;
        ctx.fillStyle = "#070d0b";
        ctx.fillRect(ac.x + 6, ac.y - 10, ac.w - 12, 5);
        ctx.fillStyle = "#6ee7b7";
        ctx.fillRect(ac.x + 6, ac.y - 10, (ac.w - 12) * pct, 5);
        ctx.fillStyle = "#ecfdf5";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${Math.round(pct * 100)}%`, ac.x + ac.w / 2, ac.y - 15);
      } else if (Math.hypot(px - (ac.x + ac.w / 2), py - (ac.y + ac.h / 2)) <= 70) {
        ctx.fillStyle = "#ecfdf5";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        const label = ac.trayState === "sealed" ? "[E] Sterilize" : "[E] Reset Tray";
        ctx.fillText(label, ac.x + ac.w / 2, ac.y - 8);
      }
    }

    // Stone counterweights
    for (const cw of this.counterweights) {
      ctx.fillStyle = cw.engaged ? "#1f3d33" : "#26302d";
      ctx.fillRect(cw.x, cw.y, cw.size, cw.size);
      ctx.strokeStyle = cw.engaged ? "#6ee7b7" : "#d4af37";
      ctx.lineWidth = 2;
      ctx.strokeRect(cw.x, cw.y, cw.size, cw.size);

      // Brass ring on counterweight
      ctx.beginPath();
      ctx.arc(cw.x + cw.size / 2, cw.y + cw.size / 2, 5, 0, Math.PI * 2);
      ctx.stroke();

      const cx = cw.x + cw.size / 2;
      const cy = cw.y + cw.size / 2;
      if (Math.hypot(px - cx, py - cy) <= 56) {
        ctx.fillStyle = "#ecfdf5";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(cw.engaged ? "[E] Release" : "[E] Balance", cx, cw.y - 8);
      }
    }

    // Realistic radial steam particles
    for (const sp of this.steamParticles) {
      const grad = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, sp.size);
      grad.addColorStop(0, `rgba(236, 253, 245, ${sp.alpha})`);
      grad.addColorStop(0.5, `rgba(110, 231, 183, ${sp.alpha * 0.55})`);
      grad.addColorStop(1, "rgba(16, 185, 129, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moving hazards (crimson/brass steam-blades)
    for (const hz of this.hazards) {
      ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius + 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Draw player shadow
    const p = this.player;
    const shadowScale = Math.max(0.5, 1 - p.z / 120);
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(
      p.x + p.size / 2,
      p.y + p.size - 2,
      (p.size / 2) * shadowScale,
      6 * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Landing ring effect
    if (p.landTimer > 0) {
      const ringRadius = p.size * (0.6 + (0.22 - p.landTimer) * 2.5);
      ctx.strokeStyle = `rgba(110, 231, 183, ${p.landTimer * 3})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x + p.size / 2, p.y + p.size - 2, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw playable character with walk bob & jump/land squash-stretch
    const isMoving =
      this.keys.has("w") ||
      this.keys.has("s") ||
      this.keys.has("a") ||
      this.keys.has("d") ||
      this.keys.has("arrowup") ||
      this.keys.has("arrowdown") ||
      this.keys.has("arrowleft") ||
      this.keys.has("arrowright") ||
      Boolean(p.pointerTarget);
    const walkBob = p.isGrounded && isMoving ? Math.sin(this.time * 16) * 2.5 : 0;
    const drawY = p.y - p.z + walkBob;
    ctx.fillStyle = p.hitTimer > 0 && Math.floor(p.hitTimer * 10) % 2 === 0 ? "#ef4444" : p.color;
    ctx.fillRect(p.x, drawY, p.size, p.size);
    ctx.strokeStyle = p.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x, drawY, p.size, p.size);

    // Character visor / eyes facing movement direction
    const eyeOffsetX = p.facingX * 5;
    const eyeOffsetY = p.facingY * 4;
    ctx.fillStyle = "#ecfdf5";
    ctx.fillRect(p.x + 8 + eyeOffsetX, drawY + 10 + eyeOffsetY, 5, 5);
    ctx.fillRect(p.x + 19 + eyeOffsetX, drawY + 10 + eyeOffsetY, 5, 5);
  }
}
