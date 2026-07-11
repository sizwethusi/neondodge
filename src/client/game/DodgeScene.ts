import * as Phaser from "phaser";

export const GAME_W = 420;
export const GAME_H = 720;

const PLAYER_Y = GAME_H - 90;
const PLAYER_R = 14;
const SPARKS_PER_CHARGE = 3;
const MAX_CHARGES = 3;
const PHASE_MS = 1200;


const WAVES = [
  { name: "DRIFT", color: 0x00f5d4 },
  { name: "SURGE", color: 0xfee440 },
  { name: "BLOOM", color: 0xf15bb5 },
  { name: "VORTEX", color: 0xb14bff },
  { name: "COLLAPSE", color: 0xff3860 },
  { name: "OMEGA", color: 0x00f5d4 },
];

type HazardShape = "square" | "triangle" | "bar";

interface Hazard {
  gfx: Phaser.GameObjects.Shape;
  vy: number;
  rot: number;
  size: number;
  shape: HazardShape;
}

interface Pickup {
  gfx: Phaser.GameObjects.Arc;
  glow: Phaser.GameObjects.Arc;
  vy: number;
}

interface Particle {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface Star {
  gfx: Phaser.GameObjects.Arc;
  vy: number;
}

export interface SceneCallbacks {
  onScore: (score: number, combo: number, best: number) => void;
onGameOver: (
    score: number,
    best: number,
    pickups: number,
    combo: number,
    wave: number,
    survivalTime: number,
    phaseUses: number
) => void;
  onStart: () => void;
  onCharges: (charges: number, progress: number) => void;
  onWave: (name: string, index: number) => void;
}

export class DodgeScene extends Phaser.Scene {
  private cb: SceneCallbacks;
  private best = 0;

  private player!: Phaser.GameObjects.Container;
  private playerCore!: Phaser.GameObjects.Arc;
  private playerRing!: Phaser.GameObjects.Arc;
  private phaseHalo!: Phaser.GameObjects.Arc;
  private trail: Phaser.GameObjects.Arc[] = [];
  private stars: Star[] = [];

  private hazards: Hazard[] = [];
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];

  private targetX = GAME_W / 2;
  private running = false;

  private score = 0;
  private combo = 0;
  private pickupCount = 0;
  private sparkProgress = 0; // 0..SPARKS_PER_CHARGE toward next charge
  private charges = 0;
  private phaseUntil = 0;
  private elapsedMs = 0;
  private hazardTimer = 0;
  private pickupTimer = 0;
  private difficulty = 1;
  private waveIndex = -1;
  private phaseUses = 0;

  private waveText?: Phaser.GameObjects.Text;

  constructor(cb: SceneCallbacks) {
    super("dodge");
    this.cb = cb;
  }

  create() {
    this.cameras.main.setBackgroundColor(0x0a0e1a);

    // Star field (parallax)
    for (let i = 0; i < 40; i++) {
      const s = this.add.circle(
        Math.random() * GAME_W,
        Math.random() * GAME_H,
        Math.random() < 0.15 ? 1.6 : 0.8,
        0xffffff,
        Math.random() * 0.5 + 0.15,
      );
      this.stars.push({ gfx: s, vy: 20 + Math.random() * 60 });
    }

    // Player
    this.phaseHalo = this.add.circle(0, 0, PLAYER_R + 14, 0xfee440, 0).setStrokeStyle(2, 0xfee440, 0);
    this.playerRing = this.add.circle(0, 0, PLAYER_R + 6, 0x00f5d4, 0).setStrokeStyle(2, 0x00f5d4, 0.9);
    this.playerCore = this.add.circle(0, 0, PLAYER_R, 0x00f5d4, 1);
    this.player = this.add.container(GAME_W / 2, PLAYER_Y, [this.phaseHalo, this.playerRing, this.playerCore]);

    for (let i = 0; i < 8; i++) {
      const c = this.add.circle(GAME_W / 2, PLAYER_Y, PLAYER_R - i * 1.2, 0x00f5d4, 0.35 - i * 0.04);
      this.trail.push(c);
    }

    // Wave banner
    this.waveText = this.add
      .text(GAME_W / 2, GAME_H / 2 - 40, "", {
        fontFamily: "Orbitron, sans-serif",
        fontSize: "38px",
        fontStyle: "900",
        color: "#00f5d4",
      })
      .setOrigin(0.5)
      .setAlpha(0);

    // Input
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (p.isDown || this.input.activePointer.isDown) this.targetX = p.x;
    });
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      this.targetX = p.x;
      if (!this.running) this.startRun();
    });

    const kb = this.input.keyboard;
    if (kb) {
      kb.on("keydown-SPACE", () => {
        if (!this.running) this.startRun();
        else this.triggerPhase();
      });
      kb.on("keydown-SHIFT", () => this.triggerPhase());
    }
  }

  startRun() {
    this.hazards.forEach((h) => h.gfx.destroy());
    this.pickups.forEach((p) => {
      p.gfx.destroy();
      p.glow.destroy();
    });
    this.particles.forEach((p) => p.gfx.destroy());
    this.hazards = [];
    this.pickups = [];
    this.particles = [];

    this.score = 0;
    this.combo = 0;
    this.pickupCount = 0;
    this.sparkProgress = 0;
    this.charges = 0;
    this.phaseUntil = 0;
    this.elapsedMs = 0;
    this.hazardTimer = 500;
    this.pickupTimer = 1000;
    this.difficulty = 1;
    this.waveIndex = -1;
    this.running = true;
    this.targetX = this.player.x;

    this.cb.onStart();
    this.cb.onScore(0, 0, this.best);
    this.cb.onCharges(0, 0);
    this.announceWave(0);
    this.phaseUses = 0;
  }

  setBest(b: number) {
    this.best = b;
  }

  triggerPhase() {
    if (!this.running || this.charges <= 0) return;
    this.charges -= 1;
    this.phaseUses++;
    this.phaseUntil = this.time.now + PHASE_MS;
    this.cameras.main.flash(120, 254, 228, 64, false);
    this.spawnBurst(this.player.x, this.player.y, 0xfee440);
    this.cb.onCharges(this.charges, this.sparkProgress / SPARKS_PER_CHARGE);
  }

  private announceWave(index: number) {
    if (index === this.waveIndex) return;
    this.waveIndex = index;
    const w = WAVES[Math.min(index, WAVES.length - 1)];
    this.cb.onWave(w.name, index);
    if (!this.waveText) return;
    this.waveText.setText(w.name);
    this.waveText.setColor(Phaser.Display.Color.IntegerToColor(w.color).rgba);
    this.waveText.setAlpha(1);
    this.waveText.setScale(0.7);
    this.tweens.add({
      targets: this.waveText,
      scale: 1.1,
      alpha: 0,
      duration: 1200,
      ease: "Cubic.easeOut",
    });
  }

  update(_time: number, deltaMs: number) {
    const dt = deltaMs;

    // Player follow
    const px = Phaser.Math.Linear(this.player.x, this.targetX, 0.25);
    this.player.x = Phaser.Math.Clamp(px, PLAYER_R + 6, GAME_W - PLAYER_R - 6);

    // Trail
    for (let i = this.trail.length - 1; i > 0; i--) {
      this.trail[i].x = this.trail[i - 1].x;
      this.trail[i].y = this.trail[i - 1].y;
    }
    this.trail[0].x = this.player.x;
    this.trail[0].y = this.player.y;

    this.playerRing.setScale(1 + Math.sin(this.time.now / 200) * 0.08);

    // Phase halo visibility
    const phasing = this.time.now < this.phaseUntil;
    if (phasing) {
      const t = (this.phaseUntil - this.time.now) / PHASE_MS;
      this.phaseHalo.setFillStyle(0xfee440, 0.18 * t);
      this.phaseHalo.setStrokeStyle(2, 0xfee440, 0.9 * t);
      this.phaseHalo.setScale(1 + (1 - t) * 0.4);
    } else {
      this.phaseHalo.setFillStyle(0xfee440, 0);
      this.phaseHalo.setStrokeStyle(0, 0xfee440, 0);
    }

    // Stars
    const speedMul = this.running ? this.difficulty : 0.5;
    for (const st of this.stars) {
      st.gfx.y += st.vy * speedMul * (dt / 1000);
      if (st.gfx.y > GAME_H) {
        st.gfx.y = -2;
        st.gfx.x = Math.random() * GAME_W;
      }
    }

    if (!this.running) return;

    this.elapsedMs += dt;
    this.difficulty = 1 + this.elapsedMs / 15000;

    // Waves every 20s
    const nextWave = Math.min(Math.floor(this.elapsedMs / 20000), WAVES.length - 1);
    if (nextWave !== this.waveIndex) this.announceWave(nextWave);

    const prevScore = this.score;
    this.score = Math.floor(this.elapsedMs / 100) + this.pickupCount * 25; // combo bonus applied on pickup separately below
    if (this.score !== prevScore) this.cb.onScore(this.score, this.combo, this.best);

    // Spawn hazards
    this.hazardTimer -= dt;
    if (this.hazardTimer <= 0) {
      this.spawnHazard();
      // occasional burst
      if (this.difficulty > 1.5 && Math.random() < 0.18) this.spawnHazard();
      const base = Math.max(170, 520 - this.elapsedMs / 40);
      this.hazardTimer = base + Math.random() * 120;
    }

    // Spawn pickups
    this.pickupTimer -= dt;
    if (this.pickupTimer <= 0) {
      this.spawnPickup();
      this.pickupTimer = 1400 + Math.random() * 1200;
    }

    // Move hazards
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.gfx.y += h.vy * (dt / 1000);
      h.gfx.rotation += h.rot * (dt / 1000);
      if (h.gfx.y > GAME_H + 60) {
        h.gfx.destroy();
        this.hazards.splice(i, 1);
        continue;
      }
      if (phasing) continue;
      const dx = h.gfx.x - this.player.x;
      const dy = h.gfx.y - this.player.y;
      const r = h.size / 2 + PLAYER_R - 3;
      if (Math.abs(dx) < r && Math.abs(dy) < r) {
        this.gameOver();
        return;
      }
    }

    // Move pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.gfx.y += p.vy * (dt / 1000);
      p.glow.y = p.gfx.y;
      p.glow.setScale(1 + Math.sin(this.time.now / 150) * 0.15);
      if (p.gfx.y > GAME_H + 20) {
        p.gfx.destroy();
        p.glow.destroy();
        this.pickups.splice(i, 1);
        this.combo = 0;
        this.cb.onScore(this.score, this.combo, this.best);
        continue;
      }
      const dx = p.gfx.x - this.player.x;
      const dy = p.gfx.y - this.player.y;
      if (dx * dx + dy * dy < (PLAYER_R + 12) * (PLAYER_R + 12)) {
        this.combo += 1;
        this.pickupCount += 1;
        const bonus = 25 * this.combo;
        this.score += bonus;
        // Charge accumulation
        if (this.charges < MAX_CHARGES) {
          this.sparkProgress += 1;
          if (this.sparkProgress >= SPARKS_PER_CHARGE) {
            this.sparkProgress = 0;
            this.charges = Math.min(MAX_CHARGES, this.charges + 1);
            this.cameras.main.flash(60, 254, 228, 64, false);
          }
        }
        this.spawnBurst(p.gfx.x, p.gfx.y, 0xfee440);
        p.gfx.destroy();
        p.glow.destroy();
        this.pickups.splice(i, 1);
        this.cb.onScore(this.score, this.combo, this.best);
        this.cb.onCharges(this.charges, this.sparkProgress / SPARKS_PER_CHARGE);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.gfx.x += pt.vx * (dt / 1000);
      pt.gfx.y += pt.vy * (dt / 1000);
      pt.gfx.alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.life <= 0) {
        pt.gfx.destroy();
        this.particles.splice(i, 1);
      }
    }
  }

  private spawnHazard() {
    const roll = Math.random();
    const shape: HazardShape = roll < 0.6 ? "square" : roll < 0.85 ? "triangle" : "bar";
    const colors = [0xf15bb5, 0xff3860, 0xb14bff];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const vy = 180 + Math.random() * 120 + this.difficulty * 60;
    const rot = (Math.random() - 0.5) * 3;

    if (shape === "square") {
      const size = 22 + Math.random() * 20;
      const x = Phaser.Math.Between(size, GAME_W - size);
      const rect = this.add.rectangle(x, -size, size, size, color, 0.15).setStrokeStyle(2, color, 1);
      this.hazards.push({ gfx: rect, vy, rot, size, shape });
    } else if (shape === "triangle") {
      const size = 28 + Math.random() * 16;
      const x = Phaser.Math.Between(size, GAME_W - size);
      const tri = this.add
        .triangle(x, -size, 0, size, size, size, size / 2, 0, color, 0.18)
        .setStrokeStyle(2, color, 1);
      this.hazards.push({ gfx: tri, vy, rot, size, shape });
    } else {
      const w = 60 + Math.random() * 80;
      const h = 10;
      const x = Phaser.Math.Between(w / 2, GAME_W - w / 2);
      const bar = this.add.rectangle(x, -h, w, h, color, 0.2).setStrokeStyle(2, color, 1);
      this.hazards.push({ gfx: bar, vy: vy * 0.9, rot: 0, size: h + 8, shape });
    }
  }

  private spawnPickup() {
    const x = Phaser.Math.Between(30, GAME_W - 30);
    const glow = this.add.circle(x, -20, 16, 0xfee440, 0.25);
    const dot = this.add.circle(x, -20, 6, 0xfee440, 1).setStrokeStyle(2, 0xfff7a8, 1);
    const vy = 140 + Math.random() * 60;
    this.pickups.push({ gfx: dot, glow, vy });
  }

  private spawnBurst(x: number, y: number, color: number) {
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const speed = 120 + Math.random() * 120;
      const p = this.add.circle(x, y, 3, color, 1);
      this.particles.push({
        gfx: p,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        life: 500,
        maxLife: 500,
      });
    }
  }

  private gameOver() {
    this.running = false;
    this.spawnBurst(this.player.x, this.player.y, 0x00f5d4);
    this.spawnBurst(this.player.x, this.player.y, 0xf15bb5);
    this.cameras.main.shake(220, 0.012);
    this.cameras.main.flash(160, 241, 91, 181, false);
    if (this.score > this.best) this.best = this.score;
    this.cb.onGameOver(
        this.score,
        this.best,
        this.pickupCount,
        this.combo,
        this.waveIndex + 1,
        Math.floor(this.elapsedMs / 1000),
        this.phaseUses
    );
  }
}
