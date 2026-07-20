import Phaser from 'phaser';
import { TOKENS } from '../config/visualTokens.ts';
import { UI } from '../config/uiMetrics.ts';
import { NIGHTS } from '../config/nightDefinitions.ts';
import { LOCATIONS, DOOM_EVENTS, CAMPAIGN_LOCATIONS } from '../config/locations.ts';
import type { LocationDef, EventPlacement, AccentName } from '../config/locations.ts';
import type { FocusPhase, NightDef } from '../types/game.ts';
import { drawProgressBar } from '../utils/pixelDraw.ts';
import { SeededRandom, makeSeed } from '../utils/seededRandom.ts';
import { Audio } from '../systems/AudioManager.ts';

interface ActiveEvent {
  id: string;
  place: EventPlacement;
  state: 'telegraph' | 'grace' | 'draining' | 'resolving';
  telegraphStart: number;
  activeAt: number;
  graceEndAt: number;
  deadlineAt: number;
  hitZone: Phaser.GameObjects.Zone;
  highlight: Phaser.GameObjects.Graphics;
  art?: Phaser.GameObjects.Graphics;
  sprite?: Phaser.GameObjects.Image;
  spriteState: 'telegraph' | 'active' | 'resolve';
  spriteBaseScale: number;
  alertCard: Phaser.GameObjects.Container;
  baseX: number;
  baseY: number;
  moveT: number;
}

interface BoostOpportunity {
  type: string;
  zone: Phaser.GameObjects.Zone;
  cont: Phaser.GameObjects.Container;
  bornAt: number;
}

const ACCENT: Record<AccentName, number> = {
  olive: TOKENS.OLIVE_500,
  lamp: TOKENS.LAMP_500,
  danger: TOKENS.DANGER_500,
  steel: TOKENS.STEEL_500,
};
export class PlayScene extends Phaser.Scene {
  // core state
  private progress = 0;
  private timeLeft = 60;
  private clock = 0; // ms, only advances while running (pause/tab-safe)
  private phase: FocusPhase = 'warmup';
  private started = false;
  private paused = false;
  private gameOver = false;

  private nightId = 1;
  private mode = 'campaign';
  private location!: LocationDef;
  private night!: NightDef;

  private score = 0;
  private combo = 0;
  private comboMult = 1.0;
  private resolves = 0;
  private misses = 0;
  private perfectFocus = true;
  private bonusTime = 0;
  private maxCombo = 0;

  // boosters
  private boostSpawned = false;
  private boostTimer = 0;
  private boostOpp: BoostOpportunity | null = null;
  private activeBoost: { type: string; until: number } | null = null;
  private boostChip!: Phaser.GameObjects.Container;
  private boostChipIcon!: Phaser.GameObjects.Graphics;
  private boostChipBar!: Phaser.GameObjects.Graphics;
  private boostChipLabel!: Phaser.GameObjects.Text;
  private comboMeterG!: Phaser.GameObjects.Graphics;

  private spawnTimer = 0;
  private lastSpawnId = '';
  private repeatCount = 0;
  private cooldowns = new Map<string, number>();
  private activeEvents: ActiveEvent[] = [];
  private rng!: SeededRandom;

  // UI
  private progressBarG!: Phaser.GameObjects.Graphics;
  private timerText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private phaseText!: Phaser.GameObjects.Text;
  private alertContainer!: Phaser.GameObjects.Container;
  private pauseOverlay!: Phaser.GameObjects.Container;
  private vignette!: Phaser.GameObjects.Graphics;
  private muteText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'PlayScene' });
  }

  init(data: { nightId?: number; mode?: string; bonusTime?: number }) {
    this.nightId = data.nightId ?? 1;
    this.mode = data.mode ?? 'campaign';
    this.bonusTime = data.bonusTime ?? 0;

    if (this.mode === 'doomSprint') {
      this.location = LOCATIONS.rooftop;
      this.night = {
        id: 0, title: 'Doom Sprint',
        baseTimeSeconds: 90,
        focusRateByPhase: { warmup: 1.5, lockin: 1.15, finalpush: 1.0 },
        drainRate: 0.85,
        availableEvents: DOOM_EVENTS,
        maxConcurrency: 3, spawnIntervalMs: 3200,
      };
    } else {
      // Pick the matching campaign location (falls back to night1/bedroom if out of range)
      this.location = CAMPAIGN_LOCATIONS[Math.min(this.nightId, CAMPAIGN_LOCATIONS.length) - 1] ?? CAMPAIGN_LOCATIONS[0];
      this.night = NIGHTS[Math.min(this.nightId, NIGHTS.length) - 1];
    }

    this.progress = 0;
    this.timeLeft = this.night.baseTimeSeconds + (this.mode === 'doomSprint' ? 0 : this.bonusTime);
    this.clock = 0;
    this.phase = 'warmup';
    this.started = false;
    this.paused = false;
    this.gameOver = false;
    this.score = 0;
    this.combo = 0;
    this.comboMult = 1.0;
    this.resolves = 0;
    this.misses = 0;
    this.perfectFocus = true;
    this.maxCombo = 0;
    this.boostSpawned = false;
    this.boostTimer = 0;
    this.boostOpp = null;
    this.activeBoost = null;
    this.spawnTimer = 0;
    this.lastSpawnId = '';
    this.repeatCount = 0;
    this.cooldowns.clear();
    this.activeEvents = [];

    const seed = makeSeed(`${this.location.key}-${this.nightId}-${this.mode}-${Date.now()}`);
    this.rng = new SeededRandom(seed);
  }

  private validateLocationConfig() {
    const issues = new Set<string>();
    if (!this.textures.exists(this.location.background)) {
      issues.add(`missing background texture: ${this.location.background}`);
    }

    for (const id of this.getEventPool()) {
      const place = this.location.events[id];
      if (!place) {
        issues.add(`event pool references missing placement: ${id}`);
        continue;
      }
      if (place.id !== id) issues.add(`event key/id mismatch: ${id} != ${place.id}`);
      for (const state of ['telegraph', 'active', 'resolve'] as const) {
        const key = this.spriteKeyForState(id, place, state);
        if (!key) issues.add(`missing ${state} sprite mapping for ${id}`);
        else if (!this.textures.exists(key)) issues.add(`missing ${state} texture for ${id}: ${key}`);
      }
    }

    if (issues.size > 0) {
      console.warn(`[Desk Defender] ${this.location.key} configuration issues:\n${[...issues].join('\n')}`);
    }
  }

  create() {
    const cam = this.cameras.main;
    cam.setBackgroundColor(TOKENS.INK_950);
    cam.fadeIn(400, 0, 0, 0);

    this.validateLocationConfig();
    this.buildBackground();
    this.buildHUD();
    this.alertContainer = this.add.container(0, 0).setDepth(20);
    this.buildPauseOverlay();
    this.buildIntro();

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.keyboard?.on('keydown-ESC', this.togglePause, this);
    this.input.keyboard?.on('keydown-P', this.togglePause, this);
    this.input.keyboard?.on('keydown-M', this.toggleMute, this);
    const numKeys = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT'];
    numKeys.forEach((k, i) => this.input.keyboard?.on('keydown-' + k, () => this.resolveByIndex(i)));

    document.addEventListener('visibilitychange', this.onVisibility);

    // Robust teardown (fixes the old destroy() listener leak).
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.onShutdown, this);

    this.refreshHUD();
  }

  private onVisibility = () => {
    if (document.hidden && this.started && !this.paused && !this.gameOver) this.togglePause();
  };

  private onShutdown() {
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.tweens.timeScale = 1;
    this.time.timeScale = 1;
    Audio.stopMusic();
    Audio.stopAmbience();
  }

  update(_time: number, delta: number) {
    if (!this.started || this.paused || this.gameOver) return;
    const dt = delta / 1000;
    this.clock += delta;

    // Timer
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      if (this.mode === 'doomSprint') this.triggerDoomEnd();
      else this.triggerFail();
      return;
    }

    // Cooldowns
    this.cooldowns.forEach((t, id) => {
      const rem = t - delta;
      if (rem <= 0) this.cooldowns.delete(id);
      else this.cooldowns.set(id, rem);
    });

    // Advance event state boundaries before integrating progress, so a frame
    // crossing from grace into drain cannot receive a full productive delta.
    this.updateEvents();

    const distracted = this.activeEvents.some((event) => event.state === 'draining');
    const recognizing = this.activeEvents.some((event) => event.state === 'grace');
    const shielded = this.activeBoost?.type === 'headphones';
    if (distracted) {
      this.perfectFocus = false;
      if (!shielded) this.progress -= this.night.drainRate * dt;
    } else if (!recognizing) {
      // Grace is a neutral recognition window: no gain and no drain.
      this.progress += this.night.focusRateByPhase[this.phase] * dt;
    }
    this.progress = Phaser.Math.Clamp(this.progress, 0, 100);

    this.updatePhase();

    // Preserve overshoot so a slow frame cannot progressively delay the entire
    // spawn schedule. One attempt per frame avoids burst-spawning after a stall.
    this.spawnTimer += delta;
    const spawnInterval = this.getSpawnInterval();
    if (this.spawnTimer >= spawnInterval) {
      this.spawnTimer -= spawnInterval;
      this.trySpawn();
    }

    this.updateBoost(delta);

    if (this.progress >= 100) {
      this.triggerWin();
      return;
    }

    this.refreshHUD();
  }

  // ── difficulty helpers ──────────────────────────────────────────────────────
  private timeFraction(): number {
    return Phaser.Math.Clamp(1 - this.timeLeft / this.night.baseTimeSeconds, 0, 1);
  }

  private getConcurrency(): number {
    if (this.mode === 'doomSprint') return 1 + Math.floor(this.timeFraction() * 2.99);

    const caps: Record<number, Record<FocusPhase, number>> = {
      1: { warmup: 1, lockin: 1, finalpush: 1 },
      2: { warmup: 1, lockin: 2, finalpush: 2 },
      3: { warmup: 1, lockin: 2, finalpush: 2 },
      4: { warmup: 1, lockin: 2, finalpush: 2 },
      5: { warmup: 2, lockin: 2, finalpush: 3 },
      6: { warmup: 2, lockin: 3, finalpush: 3 },
      7: { warmup: 2, lockin: 3, finalpush: 3 },
    };
    return caps[this.nightId]?.[this.phase] ?? this.night.maxConcurrency;
  }

  private getSpawnInterval(): number {
    if (this.mode === 'doomSprint') return 3400 - this.timeFraction() * 1700;
    return this.night.spawnIntervalMs;
  }

  private getEventPool(): string[] {
    // Campaign locations own their themed event IDs. Using the old generic
    // night pool made hatch/crow/fly/fridge/dog/wasp/pigeon unreachable.
    return this.mode === 'doomSprint'
      ? this.night.availableEvents
      : Object.keys(this.location.events);
  }

  private placementBounds(place: EventPlacement): Phaser.Geom.Rectangle {
    const padding = 14;
    const moving = place.move && place.move !== 'none';
    const rx = moving ? (place.moveRx ?? 0) : 0;
    const ry = moving ? (place.moveRy ?? 0) : 0;
    return new Phaser.Geom.Rectangle(
      place.x - place.w / 2 - rx - padding,
      place.y - place.h / 2 - ry - padding,
      place.w + (rx + padding) * 2,
      place.h + (ry + padding) * 2,
    );
  }

  private canSpawnAlongside(place: EventPlacement): boolean {
    const current = this.activeEvents;
    const candidateMoves = Boolean(place.move && place.move !== 'none');

    // High-motion combinations are deliberately reserved for the final nights.
    if (this.mode !== 'doomSprint' && this.nightId < 6 && candidateMoves &&
        current.some((event) => event.place.move && event.place.move !== 'none')) {
      return false;
    }

    const candidateBounds = this.placementBounds(place);
    return current.every((event) =>
      !Phaser.Geom.Intersects.RectangleToRectangle(candidateBounds, this.placementBounds(event.place)),
    );
  }

  // ── background ──────────────────────────────────────────────────────────────
  private buildBackground() {
    this.add.image(0, 0, this.location.background).setOrigin(0, 0).setDepth(0);

    // top scrim for HUD legibility
    const scrim = this.add.graphics().setDepth(1);
    scrim.fillStyle(TOKENS.INK_950, 0.55);
    scrim.fillRect(0, 0, UI.W, 46);
    scrim.fillStyle(TOKENS.INK_950, 0.28);
    scrim.fillRect(0, 46, UI.W, 18);

    // final-push vignette (hidden until phase)
    this.vignette = this.add.graphics().setDepth(15);
    this.vignette.setAlpha(0);
    const edge = 90;
    this.vignette.fillStyle(this.location.vignette, 0.5);
    this.vignette.fillRect(0, 0, UI.W, edge);
    this.vignette.fillRect(0, UI.H - edge, UI.W, edge);
    this.vignette.fillRect(0, 0, edge, UI.H);
    this.vignette.fillRect(UI.W - edge, 0, edge, UI.H);
  }

  // ── HUD ─────────────────────────────────────────────────────────────────────
  private buildHUD() {
    const label = this.mode === 'doomSprint' ? 'DOOM SPRINT' : `NIGHT ${this.nightId}`;
    this.add.text(10, 8, label, {
      fontSize: '10px', fontFamily: '"Press Start 2P", monospace', color: '#B6AFA6',
    }).setDepth(21);

    this.phaseText = this.add.text(10, 26, 'KICK-OFF', {
      fontSize: '9px', fontFamily: '"Press Start 2P", monospace', color: '#7F8D4B',
    }).setDepth(21);

    this.progressBarG = this.add.graphics().setDepth(21);

    this.scoreText = this.add.text(UI.W - 10, 8, 'SCORE 0', {
      fontSize: '11px', fontFamily: '"Press Start 2P", monospace', color: '#B6AFA6',
    }).setOrigin(1, 0).setDepth(21);

    this.comboText = this.add.text(UI.W - 10, 26, '', {
      fontSize: '10px', fontFamily: '"Press Start 2P", monospace', color: '#D8893F',
    }).setOrigin(1, 0).setDepth(21);

    this.timerText = this.add.text(UI.CX, 44, '60', {
      fontSize: '22px', fontFamily: '"Press Start 2P", monospace', color: '#E4DACB',
      stroke: '#0C0B14', strokeThickness: 4,
    }).setOrigin(0.5, 0).setDepth(21);

    // pause + mute
    const pauseBtn = this.add.text(UI.W - 10, UI.H - 8, '[P] PAUSE', {
      fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#B6AFA6',
    }).setOrigin(1, 1).setDepth(21).setInteractive({ useHandCursor: true });
    pauseBtn.on('pointerup', this.togglePause, this);

    this.muteText = this.add.text(10, UI.H - 8, this.muteLabel(), {
      fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#666979',
    }).setOrigin(0, 1).setDepth(21).setInteractive({ useHandCursor: true });
    this.muteText.on('pointerup', this.toggleMute, this);

    // combo meter (under the score, top-right)
    this.comboMeterG = this.add.graphics().setDepth(21);

    // active-boost HUD chip (hidden until a boost is active)
    this.boostChipIcon = this.add.graphics();
    this.boostChipBar = this.add.graphics();
    this.boostChipLabel = this.add.text(40, 15, '', {
      fontSize: '11px', fontFamily: '"Press Start 2P", monospace', color: '#E4DACB',
    }).setOrigin(0, 0.5);
    const chipBg = this.add.graphics();
    chipBg.fillStyle(TOKENS.INK_950, 0.90);
    chipBg.fillRect(0, 0, 200, 30);
    chipBg.fillStyle(TOKENS.LAMP_500, 1);
    chipBg.fillRect(0, 0, 200, 3);
    this.boostChip = this.add.container(UI.CX - 100, 72, [chipBg, this.boostChipIcon, this.boostChipBar, this.boostChipLabel])
      .setDepth(22)
      .setVisible(false);
  }

  private muteLabel() {
    return Audio.muted ? '[M] SOUND: OFF' : '[M] SOUND: ON';
  }

  private toggleMute() {
    Audio.toggleMute();
    this.muteText.setText(this.muteLabel());
  }

  private refreshHUD() {
    let fill: number = TOKENS.OLIVE_500;
    if (this.phase === 'lockin') fill = TOKENS.LAMP_500;
    if (this.phase === 'finalpush') fill = TOKENS.DANGER_500;

    this.progressBarG.clear();
    drawProgressBar(this.progressBarG, UI.CX - 150, 8, 300, 26, this.progress / 100, fill, TOKENS.NIGHT_800);

    const tc = this.timeLeft <= 10 ? '#B65358' : this.timeLeft <= 25 ? '#D8893F' : '#E4DACB';
    this.timerText.setColor(tc).setText(Math.ceil(this.timeLeft).toString());
    this.scoreText.setText(`SCORE ${this.score}`);
    this.comboText.setText(this.combo >= 2 ? `x${this.combo}  ${this.comboMult.toFixed(1)}x` : '');

    // combo meter (segmented, top-right under combo text)
    this.comboMeterG.clear();
    const segs = 10;
    const filled = Math.min(this.combo, segs);
    const segW = 9, segH = 5, gap = 2;
    const totalW = segs * segW + (segs - 1) * gap;
    const mx = UI.W - 10 - totalW;
    const my = 42;
    for (let i = 0; i < segs; i++) {
      const on = i < filled;
      const c = on ? (this.combo >= 10 ? TOKENS.DANGER_500 : this.combo >= 5 ? TOKENS.LAMP_500 : TOKENS.OLIVE_500) : TOKENS.NIGHT_800;
      this.comboMeterG.fillStyle(c, on ? 1 : 0.45);
      this.comboMeterG.fillRect(mx + i * (segW + gap), my, segW, segH);
    }
  }

  private updatePhase() {
    const prev = this.phase;
    if (this.progress < 35) this.phase = 'warmup';
    else if (this.progress < 75) this.phase = 'lockin';
    else this.phase = 'finalpush';

    if (this.phase !== prev) this.onPhaseChange(this.phase);

    const labels = { warmup: 'KICK-OFF', lockin: 'LOCK IN!', finalpush: 'FINAL PUSH' };
    const colors = { warmup: '#7F8D4B', lockin: '#D8893F', finalpush: '#B65358' };
    this.phaseText.setText(labels[this.phase]).setColor(colors[this.phase]);
  }

  private onPhaseChange(to: FocusPhase) {
    Audio.setMusicPhase(to);

    if (to === 'warmup') {
      // KICK-OFF fires when the round actually starts (dismissIntro calls this too)
      return;
    }

    Audio.phaseSting(to);
    this.tweens.add({
      targets: this.vignette,
      alpha: to === 'finalpush' ? 1 : 0.4,
      duration: 500,
    });
    this.phaseBanner(
      to === 'lockin' ? 'LOCK IN!' : 'FINAL PUSH!',
      to === 'lockin' ? '#D8893F' : '#B65358',
    );
  }

  /** Shared animated banner — used for KICK-OFF, LOCK IN!, FINAL PUSH! */
  private phaseBanner(text: string, color: string) {
    const hexColor = parseInt(color.replace('#', ''), 16);

    const flash = this.add.graphics().setDepth(39);
    flash.fillStyle(hexColor, 0.14);
    flash.fillRect(0, 0, UI.W, UI.H);
    this.tweens.add({ targets: flash, alpha: 0, duration: 450, onComplete: () => flash.destroy() });

    const banner = this.add.text(UI.CX, UI.CY - 16, text, {
      fontSize: '46px', fontFamily: '"Press Start 2P", monospace',
      color, stroke: '#0C0B14', strokeThickness: 7,
    }).setOrigin(0.5).setAlpha(0).setScale(1.5).setDepth(40);

    this.tweens.add({
      targets: banner,
      alpha: 1, scale: 1,
      duration: 300, ease: 'Back.Out',
      onComplete: () => this.tweens.add({
        targets: banner, alpha: 0, delay: 900, duration: 320,
        onComplete: () => banner.destroy(),
      }),
    });
  }

  // ── spawn director ────────────────────────────────────────────────────────
  private trySpawn() {
    const concurrent = this.activeEvents.length;
    if (concurrent >= this.getConcurrency()) return;

    const available = this.getEventPool().filter((id) => {
      const place = this.location.events[id];
      if (!place) return false;
      if (this.mode !== 'doomSprint' && place.introNight > this.nightId) return false;
      if (this.cooldowns.has(id)) return false;
      if (this.activeEvents.some((event) => event.id === id)) return false;
      if (id === this.lastSpawnId && this.repeatCount >= 2) return false;
      if (!this.canSpawnAlongside(place)) return false;
      return true;
    });
    if (available.length === 0) return;

    const pick = this.rng.shuffle(available)[0];
    if (pick === this.lastSpawnId) this.repeatCount++;
    else {
      this.lastSpawnId = pick;
      this.repeatCount = 1;
    }
    this.spawnEvent(pick);
  }

  private spawnEvent(id: string) {
    const place = this.location.events[id];
    const initialKey = this.spriteKeyForState(id, place, 'telegraph');
    const hasSprite = Boolean(initialKey && this.textures.exists(initialKey));

    // Missing or invalid texture keys fall back to procedural art instead of
    // leaving only an unexplained highlight box.
    const art = hasSprite ? undefined : this.add.graphics().setDepth(4);
    const highlight = this.add.graphics().setDepth(5);
    const hitZone = this.add.zone(place.x, place.y, place.w, place.h);

    let sprite: Phaser.GameObjects.Image | undefined;
    const spriteBaseScale = place.spriteScale ?? 1;
    if (hasSprite && initialKey) {
      sprite = this.add.image(place.x, place.y + (place.spriteYOffset ?? 0), initialKey)
        .setDepth(6)
        .setBlendMode(Phaser.BlendModes.NORMAL)
        .setScale(spriteBaseScale * 0.92)
        .setAlpha(0);
      this.tweens.add({
        targets: sprite,
        scaleX: spriteBaseScale,
        scaleY: spriteBaseScale,
        alpha: 1,
        duration: 180,
        ease: 'Back.Out',
      });
    }

    const alertCard = this.buildAlertCard(place);
    const activeAt = this.clock + place.telegraphMs;
    const graceEndAt = activeAt + place.graceMs;
    const moveT = this.rng.next() * Math.PI * 2;

    const ev: ActiveEvent = {
      id, place, state: 'telegraph',
      telegraphStart: this.clock,
      activeAt,
      graceEndAt,
      deadlineAt: graceEndAt + place.escalationMs,
      hitZone, highlight, art, sprite, spriteState: 'telegraph', spriteBaseScale,
      alertCard, baseX: place.x, baseY: place.y, moveT,
    };

    this.activeEvents.push(ev);
    this.alertContainer.add(alertCard);
    const cueX = place.move === 'roam'
      ? place.x + (place.moveRx ?? 120) * Math.cos(moveT)
      : place.move === 'hover'
        ? place.x + (place.moveRx ?? 40) * Math.sin(moveT * 0.7)
        : place.x;
    const pan = Phaser.Math.Clamp((cueX / UI.W) * 2 - 1, -0.65, 0.65);
    Audio.telegraph(id, pan);
  }

  // ── per-frame event updates ─────────────────────────────────────────────────
  private updateEvents() {
    for (const ev of [...this.activeEvents]) {
      if (ev.state === 'telegraph' && this.clock >= ev.activeAt) {
        ev.state = 'grace';
        ev.hitZone.setInteractive({ useHandCursor: true });
        this.swapSprite(ev, 'active');
      }
      if (ev.state === 'grace' && this.clock >= ev.graceEndAt) {
        ev.state = 'draining';
      }

      if (ev.sprite) this.updateSpriteMotion(ev);

      // Only draw procedural art if no real sprite is covering this event
      if (ev.art && !ev.sprite) this.drawEventArt(ev);
      this.drawHighlight(ev);

      if (ev.state === 'grace' || ev.state === 'draining') {
        this.updateAlertDeadline(ev);
        if (this.clock >= ev.deadlineAt) this.missEvent(ev);
      }
    }
  }

  private movedPos(ev: ActiveEvent): { x: number; y: number } {
    const p = ev.place;
    if (p.move === 'roam') {
      return {
        x: ev.baseX + (p.moveRx ?? 120) * Math.cos(ev.moveT),
        y: ev.baseY + (p.moveRy ?? 60) * Math.sin(ev.moveT * 1.3),
      };
    }
    if (p.move === 'hover') {
      return {
        x: ev.baseX + (p.moveRx ?? 40) * Math.sin(ev.moveT * 0.7),
        y: ev.baseY + (p.moveRy ?? 20) * Math.sin(ev.moveT * 1.6),
      };
    }
    return { x: ev.baseX, y: ev.baseY };
  }

  private updateSpriteMotion(ev: ActiveEvent) {
    const sprite = ev.sprite;
    if (!sprite) return;

    const active = ev.state === 'grace' || ev.state === 'draining';
    const baseScale = ev.spriteBaseScale;
    const yOffset = ev.place.spriteYOffset ?? 0;
    let x = ev.baseX;
    let y = ev.baseY + yOffset;
    let angle = 0;
    let scaleX = baseScale;
    let scaleY = baseScale;

    if (ev.place.move && ev.state === 'resolving') {
      // Freeze terminal art exactly where the player clicked it.
      x = sprite.x;
      y = sprite.y;
      angle = sprite.angle;
    } else if (ev.place.move) {
      ev.moveT += 0.045;
      const moved = this.movedPos(ev);
      x = moved.x;
      y = moved.y + yOffset;
      angle = Math.sin(ev.moveT * 2.1) * 2;
      scaleY *= 1 + Math.sin(ev.moveT * 6) * 0.06;
      ev.hitZone.setPosition(moved.x, moved.y);
    } else {
      ev.hitZone.setPosition(ev.baseX, ev.baseY);
      if (active) {
        switch (ev.id) {
          case 'phone':
            x += Math.sin(this.clock / 38) * 3;
            angle = Math.sin(this.clock / 42) * 2.5;
            break;
          case 'door':
          case 'hatch':
          case 'fridge':
            angle = Math.sin(this.clock / 240) * 0.7;
            break;
          case 'router': {
            const pulse = 1 + (0.5 + 0.5 * Math.sin(this.clock / 110)) * 0.018;
            scaleX *= pulse;
            scaleY *= pulse;
            break;
          }
          case 'window':
            x += Math.sin(this.clock / 260) * 2;
            break;
          case 'charger': {
            const pulse = 1 + (0.5 + 0.5 * Math.sin(this.clock / 130)) * 0.025;
            scaleX *= pulse;
            scaleY *= pulse;
            break;
          }
          case 'cat':
          case 'dog':
          case 'pigeon':
            y += Math.sin(this.clock / 210) * 2;
            break;
          case 'sleepiness':
            y += Math.sin(this.clock / 300) * 1.5;
            break;
          case 'shirt':
            x += Math.sin(this.clock / 170) * 3;
            angle = Math.sin(this.clock / 180) * 2;
            break;
          case 'textbook':
            angle = Math.sin(this.clock / 190) * 1.2;
            break;
        }
      }
    }

    sprite.setPosition(Math.round(x), Math.round(y));
    sprite.setAngle(angle);
    sprite.setScale(scaleX, scaleY);
  }

  private eventPos(ev: ActiveEvent): { x: number; y: number } {
    if (ev.place.move) {
      return { x: ev.hitZone.x, y: ev.hitZone.y };
    }
    return { x: ev.place.x, y: ev.place.y };
  }

  private drawHighlight(ev: ActiveEvent) {
    const g = ev.highlight;
    g.clear();
    const acc = ACCENT[ev.place.accent];
    const { x, y } = this.eventPos(ev);
    const w = ev.place.w;
    const h = ev.place.h;
    const ellipse = ev.place.highlight === 'ellipse';
    const pulse = 0.5 + 0.5 * Math.sin(this.clock / 170);

    if (ev.state === 'telegraph') {
      const prog = Phaser.Math.Clamp((this.clock - ev.telegraphStart) / ev.place.telegraphMs, 0, 1);
      const k = 1.7 - 0.7 * prog;
      g.lineStyle(2, acc, 0.25 + 0.5 * (1 - prog));
      if (ellipse) g.strokeEllipse(x, y, w * k, h * k);
      else g.strokeRect(x - (w * k) / 2, y - (h * k) / 2, w * k, h * k);
      return;
    }

    // active: soft glow + ring + chevron
    g.fillStyle(acc, 0.1 + 0.07 * pulse);
    if (ellipse) g.fillEllipse(x, y, w * 1.12, h * 1.12);
    else g.fillRect(x - w / 2, y - h / 2, w, h);

    g.lineStyle(3, acc, 0.55 + 0.35 * pulse);
    if (ellipse) {
      g.strokeEllipse(x, y, w, h);
    } else {
      g.strokeRect(x - w / 2, y - h / 2, w, h);
      const t = 8;
      g.lineStyle(3, acc, 0.9);
      const l = x - w / 2, r = x + w / 2, tp = y - h / 2, bt = y + h / 2;
      g.lineBetween(l, tp, l + t, tp); g.lineBetween(l, tp, l, tp + t);
      g.lineBetween(r, tp, r - t, tp); g.lineBetween(r, tp, r, tp + t);
      g.lineBetween(l, bt, l + t, bt); g.lineBetween(l, bt, l, bt - t);
      g.lineBetween(r, bt, r - t, bt); g.lineBetween(r, bt, r, bt - t);
    }

    // bobbing chevron above target
    const by = y - h / 2 - 12 - 4 * pulse;
    g.fillStyle(acc, 0.95);
    g.fillTriangle(x - 8, by - 8, x + 8, by - 8, x, by + 2);
  }

  private updateAlertDeadline(ev: ActiveEvent) {
    const total = ev.place.graceMs + ev.place.escalationMs;
    const frac = Phaser.Math.Clamp(1 - (this.clock - ev.activeAt) / total, 0, 1);
    const bar = ev.alertCard.getByName('deadlineBar') as Phaser.GameObjects.Graphics | null;
    if (!bar) return;
    const w = 224;
    bar.clear();
    const c = frac > 0.5 ? TOKENS.OLIVE_500 : frac > 0.25 ? TOKENS.LAMP_500 : TOKENS.DANGER_500;
    bar.fillStyle(c, 1);
    bar.fillRect(2, 34, Math.round((w - 4) * frac), 3);

    if (frac < 0.22 && !ev.alertCard.getData('pulsing')) {
      ev.alertCard.setData('pulsing', true);
      this.tweens.add({ targets: ev.alertCard, alpha: { from: 1, to: 0.55 }, duration: 200, yoyo: true, repeat: -1 });
    }
  }

  // ── alert cards ─────────────────────────────────────────────────────────────
  private buildAlertCard(place: EventPlacement): Phaser.GameObjects.Container {
    const idx = this.activeEvents.length;
    const w = 224, h = 40;
    const x = 8, y = 62 + idx * 46;
    const c = this.add.container(x, y);

    const bg = this.add.graphics();
    bg.fillStyle(TOKENS.INK_950, 1); bg.fillRect(0, 0, w, h);
    bg.fillStyle(TOKENS.NIGHT_800, 1); bg.fillRect(2, 2, w - 4, h - 4);
    bg.fillStyle(ACCENT[place.accent], 1); bg.fillRect(2, 2, 4, h - 4);

    const bar = this.add.graphics().setName('deadlineBar');
    bar.fillStyle(ACCENT[place.accent], 1);
    bar.fillRect(2, 34, w - 4, 3);

    const icon = this.add.text(14, 17, place.icon, { fontSize: '15px' }).setOrigin(0, 0.5);
    const txt = this.add.text(38, 17, place.shortText, {
      fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#E4DACB',
      wordWrap: { width: w - 46 },
    }).setOrigin(0, 0.5);

    c.add([bg, bar, icon, txt]);
    c.setX(-w - 8);
    this.tweens.add({ targets: c, x, duration: 240, ease: 'Back.Out' });
    return c;
  }

  private relayoutCards() {
    this.activeEvents.forEach((e, i) => {
      this.tweens.add({ targets: e.alertCard, y: 62 + i * 46, duration: 200, ease: 'Quad.Out' });
    });
  }

  // ── resolution ─────────────────────────────────────────────────────────────
  private resolveEvent(ev: ActiveEvent) {
    if (ev.state === 'telegraph' || ev.state === 'resolving' || this.paused || this.gameOver) return;
    ev.state = 'resolving';
    ev.hitZone.disableInteractive();

    const place = ev.place;
    const elapsed = Math.max(0, this.clock - ev.activeAt);
    const responseWindow = place.graceMs + place.escalationMs;
    const reactionFrac = Phaser.Math.Clamp(1 - elapsed / responseWindow, 0, 1);
    const reactionBonus = Math.round(250 * reactionFrac);
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboMult = Math.min(2.0, 1.0 + (this.combo - 1) * 0.1);
    let total = Math.round((100 * place.scoreWeight + reactionBonus) * this.comboMult);
    const doubled = this.activeBoost?.type === 'coffee';
    if (doubled) total *= 2;
    this.score += total;
    this.resolves++;

    const pos = this.eventPos(ev);
    this.spawnFloatingScore(pos.x, pos.y - 4, `+${total}${doubled ? ' x2' : ''}`, reactionBonus > 150 ? '#D8893F' : '#7F8D4B');
    this.spawnParticles(pos.x, pos.y, ACCENT[place.accent]);

    const praise = reactionFrac > 0.8 ? 'PERFECT!' : reactionFrac > 0.5 ? 'GREAT!' : 'NICE!';
    const praiseColor = reactionFrac > 0.8 ? '#D8893F' : reactionFrac > 0.5 ? '#7F8D4B' : '#71819D';
    this.spawnFloatingScore(pos.x, pos.y - 26, praise, praiseColor);
    if (this.combo >= 2) this.comboPopup(pos.x, pos.y - 48);
    this.pulseScore();
    if (this.combo === 5 || this.combo === 10) this.milestoneBanner(this.combo);

    const swatty = ['mosquito', 'fly', 'wasp', 'moth'].includes(ev.id);
    if (swatty) Audio.swat();
    else Audio.resolve(reactionFrac, this.combo);

    // Keep the successful state on screen long enough to read. This also lets
    // the crossfade complete before removeEvent tears down its tweens.
    this.swapSprite(ev, 'resolve');
    this.cameras.main.flash(50, 255, 255, 255, false);
    this.cameras.main.shake(70, 0.003);
    this.time.delayedCall(ev.sprite ? 280 : 160, () => {
      if (!this.activeEvents.includes(ev)) return;
      this.removeEvent(ev, true);
      this.cooldowns.set(ev.id, place.cooldownMs);
    });
  }

  private missEvent(ev: ActiveEvent) {
    if (ev.state === 'resolving') return;
    ev.state = 'resolving';
    this.combo = 0;
    this.comboMult = 1.0;
    this.misses++;
    const pos = this.eventPos(ev);
    this.spawnFloatingScore(pos.x, pos.y, 'MISS!', '#B65358');
    this.cameras.main.shake(120, 0.005);
    Audio.miss();
    this.removeEvent(ev, false);
    this.cooldowns.set(ev.id, ev.place.cooldownMs * 0.5);
  }

  private removeEvent(ev: ActiveEvent, resolved: boolean) {
    this.activeEvents = this.activeEvents.filter((e) => e !== ev);

    this.tweens.killTweensOf(ev.alertCard); // stop any urgency pulse before slide-out
    this.tweens.add({ targets: ev.alertCard, x: -240, alpha: 0, duration: 200, ease: 'Back.In', onComplete: () => ev.alertCard.destroy() });

    if (ev.sprite) {
      const s = ev.sprite;
      this.tweens.killTweensOf(s);
      this.tweens.add({
        targets: s,
        scaleX: resolved ? s.scaleX * 1.3 : s.scaleX * 0.6,
        scaleY: resolved ? s.scaleY * 1.3 : s.scaleY * 0.6,
        alpha: 0, angle: resolved ? 0 : 40,
        duration: 220, ease: 'Quad.Out', onComplete: () => s.destroy(),
      });
    }

    this.tweens.add({ targets: ev.highlight, alpha: 0, duration: 150, onComplete: () => ev.highlight.destroy() });
    if (ev.art) {
      const a = ev.art;
      this.tweens.add({ targets: a, alpha: 0, duration: 150, onComplete: () => a.destroy() });
    }
    ev.hitZone.destroy();
    this.relayoutCards();
  }

  private onPointerDown(pointer: Phaser.Input.Pointer) {
    if (!this.started) {
      this.dismissIntro();
      return;
    }
    if (this.paused || this.gameOver) return;

    // grab a booster if clicked (never counts as a miss)
    if (this.boostOpp) {
      const z = this.boostOpp.zone;
      if (Math.abs(pointer.x - z.x) < z.width / 2 + 12 && Math.abs(pointer.y - z.y) < z.height / 2 + 12) {
        this.grabBoost(this.boostOpp.type);
        return;
      }
    }

    // Use one state-aware hit path for both the visual zone and its 12px touch
    // tolerance. This avoids dead rings and telegraph clicks suppressing misses.
    const target = [...this.activeEvents].reverse().find((event) => {
      if (event.state !== 'grace' && event.state !== 'draining') return false;
      const zone = event.hitZone;
      return Math.abs(pointer.x - zone.x) < zone.width / 2 + 12 &&
             Math.abs(pointer.y - zone.y) < zone.height / 2 + 12;
    });
    if (target) {
      this.resolveEvent(target);
      return;
    }

    if (this.activeEvents.some((event) =>
      event.state === 'grace' || event.state === 'draining')) {
      this.combo = 0;
      this.comboMult = 1.0;
      this.spawnFloatingScore(pointer.x, pointer.y, 'MISS', '#666979');
      Audio.miss();
    }
  }

  private resolveByIndex(i: number) {
    if (!this.started || this.paused || this.gameOver) return;
    const actionable = this.activeEvents.filter((event) =>
      event.state === 'grace' || event.state === 'draining');
    if (actionable[i]) this.resolveEvent(actionable[i]);
  }

  // ── fx ───────────────────────────────────────────────────────────────────────
  private spawnFloatingScore(x: number, y: number, text: string, color: string) {
    const t = this.add.text(Math.round(x), Math.round(y - 18), text, {
      fontSize: '12px', fontFamily: '"Press Start 2P", monospace', color, stroke: '#0C0B14', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: t, y: y - 58, alpha: 0, duration: 850, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  }

  private spawnParticles(x: number, y: number, color: number) {
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const dist = 22 + this.rng.next() * 30;
      const sz = 3 + Math.floor(this.rng.next() * 3);
      const p = this.add.graphics().setDepth(29);
      p.fillStyle(color, 1);
      p.fillRect(Math.round(x) - sz / 2, Math.round(y) - sz / 2, sz, sz);
      this.tweens.add({
        targets: p, x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, alpha: 0,
        duration: 320 + this.rng.next() * 220, ease: 'Cubic.Out', onComplete: () => p.destroy(),
      });
    }
  }

  private spriteKeyForState(
    id: string,
    place: EventPlacement,
    state: 'telegraph' | 'active' | 'resolve',
  ): string | undefined {
    if (state === 'telegraph' && place.spriteTelegraph) return place.spriteTelegraph;

    const closesOnResolve = ['door', 'hatch', 'fridge'].includes(id);
    const returnsToIdle = ['phone', 'router', 'window', 'shirt', 'textbook', 'drone'].includes(id);
    const isPest = ['mosquito', 'fly', 'wasp', 'moth'].includes(id);

    if (state === 'telegraph') {
      if (id === 'phone' || closesOnResolve) return place.spriteActive ?? place.spriteIdle;
      return place.spriteIdle ?? place.spriteActive;
    }
    if (state === 'active') {
      // Legacy sheets name the third phone/door frame as "resolve", although
      // visually it is the loudest/open state. Interpret it semantically here.
      if (id === 'phone' || closesOnResolve) {
        return place.spriteResolve ?? place.spriteActive ?? place.spriteIdle;
      }
      return place.spriteActive ?? place.spriteIdle;
    }
    if (returnsToIdle || closesOnResolve) return place.spriteIdle;
    if (isPest && !place.spriteResolve) return undefined;
    return place.spriteResolve ?? place.spriteIdle ?? place.spriteActive;
  }

  // ── animated in-place object art ───────────────────────────────────────────
  private swapSprite(ev: ActiveEvent, to: 'telegraph' | 'active' | 'resolve') {
    if (!ev.sprite || ev.spriteState === to) return;
    const key = this.spriteKeyForState(ev.id, ev.place, to);
    if (!key || !this.textures.exists(key)) {
      ev.spriteState = to;
      if (!ev.art) ev.art = this.add.graphics().setDepth(4);
      const unsupported = ev.sprite;
      ev.sprite = undefined;
      if (unsupported) {
        this.tweens.killTweensOf(unsupported);
        this.tweens.add({
          targets: unsupported,
          alpha: 0,
          duration: 100,
          onComplete: () => unsupported.destroy(),
        });
      }
      return;
    }

    const outgoing = ev.sprite;
    ev.spriteState = to;
    if (outgoing.texture.key === key) return;

    // Crossfade two independently authored states on the same scene anchor.
    // The v3 asset pipeline will normalize their transparent canvases; this
    // transition also prevents the hard one-frame jump in current assets.
    const incoming = this.add.image(outgoing.x, outgoing.y, key)
      .setOrigin(outgoing.originX, outgoing.originY)
      .setDepth(outgoing.depth)
      .setBlendMode(Phaser.BlendModes.NORMAL)
      .setScale(ev.spriteBaseScale)
      .setAngle(outgoing.angle)
      .setAlpha(0);

    ev.sprite = incoming;
    this.tweens.killTweensOf(outgoing);
    this.tweens.add({
      targets: outgoing,
      alpha: 0,
      duration: 110,
      ease: 'Quad.Out',
      onComplete: () => outgoing.destroy(),
    });
    this.tweens.add({
      targets: incoming,
      alpha: 1,
      duration: 140,
      ease: 'Quad.Out',
    });
  }

  private drawEventArt(ev: ActiveEvent) {
    const g = ev.art!;
    g.clear();
    const x = ev.hitZone.x;
    const y = ev.hitZone.y;
    const c = this.clock;
    const active = ev.state === 'grace' || ev.state === 'draining';

    switch (ev.id) {
      case 'phone': {
        const shake = active ? Math.round(Math.sin(c / 45) * 3) : Math.round(Math.sin(c / 90) * 1);
        const px = x + shake;
        const glow = 0.5 + 0.5 * Math.sin(c / 120);
        g.fillStyle(0x9fd8ff, 0.3 + 0.4 * glow);
        g.fillRect(px - 14, y - 9, 28, 18);
        g.fillStyle(0xffffff, 0.5 * glow);
        g.fillRect(px - 10, y - 6, 20, 3);
        g.lineStyle(2, 0xe4dacb, 0.5);
        g.lineBetween(px - 24, y - 2, px - 19, y - 4);
        g.lineBetween(px + 19, y - 2, px + 24, y - 4);
        break;
      }
      case 'door': {
        const open = active
          ? Phaser.Math.Clamp((c - ev.activeAt) / 500, 0.15, 1)
          : Phaser.Math.Clamp((c - ev.telegraphStart) / ev.place.telegraphMs, 0, 1) * 0.4;
        const flick = 0.14 + 0.1 * Math.sin(c / 150);
        g.fillStyle(0xd8893f, (0.14 + flick) * open);
        g.fillTriangle(898, 64, 898, 372, 898 - (60 * open + 40), 372);
        g.fillStyle(0xf0c070, 0.3 * open);
        g.fillRect(890, 64, 10, 308);
        g.fillStyle(0x140f16, 0.55 * open);
        g.fillRect(898, 50, 10 * open, 300);
        break;
      }
      case 'router': {
        g.fillStyle(TOKENS.DANGER_500, 0.1 + 0.1 * Math.sin(c / 120));
        g.fillEllipse(x, y, 92, 46);
        const blink = Math.floor(c / 200) % 3;
        for (let i = 0; i < 3; i++) {
          g.fillStyle(TOKENS.DANGER_500, i === blink ? 1 : 0.3);
          g.fillRect(x - 20 + i * 14, y + 4, 8, 6);
        }
        break;
      }
      case 'window': {
        const sway = Math.sin(c / 300) * 8;
        g.fillStyle(0xb0c0d8, 0.1);
        for (let i = 0; i < 5; i++) {
          const cx = x - 110 + i * 55 + sway * (i % 2 ? 1 : -1);
          g.fillRect(cx, y - 68, 6, 136);
        }
        for (let i = 0; i < 3; i++) {
          const t = c / 1000 + i * 0.7;
          const lx = x - 80 + ((t * 46) % 200);
          const ly = y - 40 + Math.sin(t * 2) * 18 + ((t * 22) % 80);
          g.fillStyle(0x6a8a4a, 0.7);
          g.fillRect(Math.round(lx), Math.round(ly), 4, 3);
        }
        break;
      }
      case 'charger': {
        const p = 0.5 + 0.5 * Math.sin(c / 140);
        g.lineStyle(2, TOKENS.DANGER_500, 0.6 + 0.4 * p);
        g.strokeRect(x - 16, y - 10, 30, 20);
        g.fillStyle(TOKENS.DANGER_500, 0.6 + 0.4 * p);
        g.fillRect(x + 14, y - 4, 3, 8);
        g.fillRect(x - 13, y - 7, 8, 14);
        if (Math.floor(c / 160) % 2 === 0) {
          g.fillStyle(0xf0c070, 0.9);
          g.fillRect(x - 2, y + 14, 3, 3);
          g.fillRect(x + 4, y + 18, 2, 2);
        }
        break;
      }
      case 'sleepiness': {
        for (let i = 0; i < 3; i++) {
          const t = c / 600 + i * 0.8;
          const fx = x + Math.sin(t) * 10;
          const fy = y - 10 - ((t * 14) % 40);
          g.fillStyle(0x6a8a6a, 0.32);
          g.fillEllipse(fx, fy, 26 - i * 4, 16 - i * 2);
        }
        const v = 0.1 + 0.06 * Math.sin(c / 500);
        g.fillStyle(TOKENS.INK_950, v);
        g.fillRect(0, 0, UI.W, 58);
        g.fillRect(0, UI.H - 58, UI.W, 58);
        break;
      }
      default: {
        // Universal readable fallback for an unavailable family/state texture.
        const accent = ACCENT[ev.place.accent];
        const pulse = 0.5 + 0.5 * Math.sin(c / 140);
        g.fillStyle(TOKENS.INK_950, 0.9);
        g.fillRoundedRect(x - 25, y - 25, 50, 50, 6);
        g.lineStyle(3, accent, 0.65 + pulse * 0.3);
        g.strokeRoundedRect(x - 23, y - 23, 46, 46, 5);
        if (ev.state === 'resolving') {
          g.lineStyle(4, TOKENS.OLIVE_500, 1);
          g.lineBetween(x - 12, y, x - 3, y + 9);
          g.lineBetween(x - 3, y + 9, x + 14, y - 10);
        } else {
          g.fillStyle(accent, 1);
          g.fillRect(x - 3, y - 14, 6, 20);
          g.fillRect(x - 3, y + 11, 6, 6);
        }
        break;
      }
    }
  }

  // ── combo / juice ─────────────────────────────────────────────────────────────
  private comboPopup(x: number, y: number) {
    const col = this.combo >= 10 ? '#B65358' : this.combo >= 5 ? '#D8893F' : '#7F8D4B';
    const t = this.add.text(Math.round(x), Math.round(y), `COMBO x${this.combo}`, {
      fontSize: '18px', fontFamily: '"Press Start 2P", monospace', color: col, stroke: '#0C0B14', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(31).setScale(0.55);
    this.tweens.add({
      targets: t, scale: 1.1, duration: 140, ease: 'Back.Out',
      onComplete: () => this.tweens.add({ targets: t, scale: 1, y: y - 24, alpha: 0, delay: 250, duration: 400, onComplete: () => t.destroy() }),
    });
  }

  private pulseScore() {
    this.tweens.killTweensOf(this.scoreText);
    this.scoreText.setScale(1);
    this.tweens.add({ targets: this.scoreText, scale: 1.25, duration: 90, yoyo: true, ease: 'Quad.Out' });
  }

  private milestoneBanner(n: number) {
    Audio.comboMilestone(n);
    const txt = n >= 10 ? 'UNSTOPPABLE!' : 'ON FIRE!';
    const b = this.add.text(UI.CX, UI.CY - 70, txt, {
      fontSize: '30px', fontFamily: '"Press Start 2P", monospace', color: '#D8893F', stroke: '#0C0B14', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(41).setAlpha(0);
    this.tweens.add({
      targets: b, alpha: 1, scaleX: { from: 1.5, to: 1 }, scaleY: { from: 1.5, to: 1 }, duration: 250, ease: 'Back.Out',
      onComplete: () => this.tweens.add({ targets: b, alpha: 0, delay: 600, duration: 300, onComplete: () => b.destroy() }),
    });
  }

  // ── boosters ───────────────────────────────────────────────────────────────────
  private updateBoost(delta: number) {
    if (this.activeBoost && this.clock >= this.activeBoost.until) {
      this.activeBoost = null;
      this.boostChip.setVisible(false);
    }
    if (this.activeBoost) {
      const remain = (this.activeBoost.until - this.clock) / 1000;
      this.boostChipBar.clear();
      this.boostChipBar.fillStyle(TOKENS.OLIVE_500, 1);
      this.boostChipBar.fillRect(40, 22, Math.round(148 * Phaser.Math.Clamp(remain / 6, 0, 1)), 4);
    }
    if (this.boostOpp && this.clock - this.boostOpp.bornAt > 4500) this.clearBoostOpp();
    this.maybeSpawnBoost(delta);
  }

  private maybeSpawnBoost(delta: number) {
    if (this.boostOpp || this.activeBoost) return;
    if (this.mode === 'doomSprint') {
      this.boostTimer += delta;
      if (this.boostTimer >= 16000) {
        this.boostTimer = 0;
        this.spawnBoost();
      }
    } else {
      if (this.boostSpawned || this.nightId < 2) return;
      if (this.timeFraction() >= 0.4) {
        this.boostSpawned = true;
        this.spawnBoost();
      }
    }
  }

  private spawnBoost() {
    const types = ['coffee', 'headphones', 'clock'];
    const type = types[this.rng.nextInt(0, types.length - 1)];
    const sx = this.location.key === 'rooftop' ? 340 : 255;
    const sy = this.location.key === 'rooftop' ? 250 : 255;

    const iconG = this.add.graphics();
    this.drawBoostIcon(iconG, type, 0, 0, 2.0);
    const label = this.add.text(0, 42, 'GRAB!', {
      fontSize: '13px', fontFamily: '"Press Start 2P", monospace', color: '#7F8D4B', stroke: '#0C0B14', strokeThickness: 3,
    }).setOrigin(0.5);
    const cont = this.add.container(sx, sy, [iconG, label]).setDepth(8);
    this.tweens.add({ targets: cont, scale: { from: 0.92, to: 1.12 }, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // interactive only for the hand cursor; the actual grab is handled in
    // onPointerDown so it can't race with miss-click detection.
    const zone = this.add.zone(sx, sy, 64, 64).setInteractive({ useHandCursor: true });

    this.boostOpp = { type, zone, cont, bornAt: this.clock };
  }

  private grabBoost(type: string) {
    if (!this.boostOpp) return;
    const sx = this.boostOpp.cont.x;
    const sy = this.boostOpp.cont.y;
    this.clearBoostOpp();
    Audio.boost();
    this.spawnParticles(sx, sy, TOKENS.OLIVE_500);

    if (type === 'clock') {
      this.timeLeft += 6;
      this.boostBanner('+6 SECONDS', '#71819D');
      return;
    }
    this.activeBoost = { type, until: this.clock + 6000 };
    this.boostChip.setVisible(true);
    this.boostChipIcon.clear();
    this.drawBoostIcon(this.boostChipIcon, type, 18, 15, 0.75);
    this.boostChipBar.clear();
    this.boostChipLabel.setText(type === 'coffee' ? 'SCORE  x2' : 'FOCUS SHIELD');
    this.boostBanner(type === 'coffee' ? 'COFFEE!  SCORE x2' : 'HEADPHONES!  SHIELD', type === 'coffee' ? '#D8893F' : '#7F8D4B');
  }

  private clearBoostOpp() {
    if (!this.boostOpp) return;
    const opp = this.boostOpp;
    this.boostOpp = null;
    this.tweens.killTweensOf(opp.cont);
    this.tweens.add({ targets: opp.cont, alpha: 0, duration: 200, onComplete: () => opp.cont.destroy() });
    opp.zone.destroy();
  }

  private boostBanner(text: string, color: string) {
    const b = this.add.text(UI.CX, 130, text, {
      fontSize: '20px', fontFamily: '"Press Start 2P", monospace', color, stroke: '#0C0B14', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(41).setAlpha(0);
    this.tweens.add({
      targets: b, alpha: 1, y: 112, duration: 200,
      onComplete: () => this.tweens.add({ targets: b, alpha: 0, delay: 850, duration: 300, onComplete: () => b.destroy() }),
    });
  }

  private drawBoostIcon(g: Phaser.GameObjects.Graphics, type: string, cx: number, cy: number, s = 1) {
    const S = (n: number) => n * s;
    if (type === 'coffee') {
      g.fillStyle(TOKENS.PAPER_100, 1);
      g.fillRect(cx - S(12), cy - S(8), S(24), S(20));
      g.fillStyle(0x6a4a3a, 1);
      g.fillRect(cx - S(9), cy - S(5), S(18), S(6));
      g.lineStyle(S(3), TOKENS.PAPER_100, 1);
      g.strokeCircle(cx + S(15), cy + S(2), S(6));
      g.fillStyle(TOKENS.PAPER_300, 0.6);
      g.fillRect(cx - S(6), cy - S(16), S(3), S(6));
      g.fillRect(cx + S(3), cy - S(16), S(3), S(6));
    } else if (type === 'headphones') {
      g.lineStyle(S(4), TOKENS.STEEL_500, 1);
      g.beginPath();
      g.arc(cx, cy - S(2), S(14), Math.PI, 0, false);
      g.strokePath();
      g.fillStyle(TOKENS.NIGHT_800, 1);
      g.fillRect(cx - S(19), cy - S(2), S(8), S(16));
      g.fillRect(cx + S(11), cy - S(2), S(8), S(16));
      g.lineStyle(S(2), TOKENS.STEEL_500, 1);
      g.strokeRect(cx - S(19), cy - S(2), S(8), S(16));
      g.strokeRect(cx + S(11), cy - S(2), S(8), S(16));
    } else {
      g.fillStyle(TOKENS.NIGHT_800, 1);
      g.fillCircle(cx, cy, S(14));
      g.lineStyle(S(2), TOKENS.LAMP_500, 1);
      g.strokeCircle(cx, cy, S(14));
      g.lineBetween(cx, cy, cx, cy - S(9));
      g.lineBetween(cx, cy, cx + S(6), cy);
    }
  }

  // ── intro / onboarding ────────────────────────────────────────────────────────
  private buildIntro() {
    const c = this.add.container(0, 0).setDepth(90);
    const dim = this.add.graphics();
    dim.fillStyle(TOKENS.INK_950, 0.72);
    dim.fillRect(0, 0, UI.W, UI.H);

    const title = this.mode === 'doomSprint' ? 'DOOM SPRINT' : `NIGHT ${this.nightId}`;
    const subtitle = this.mode === 'doomSprint' ? 'Rooftop — 90 seconds' : this.night.title;

    const titleT = this.add.text(UI.CX, 150, title, {
      fontSize: '34px', fontFamily: '"Press Start 2P", monospace', color: '#E4DACB', stroke: '#0C0B14', strokeThickness: 4,
    }).setOrigin(0.5);
    const subT = this.add.text(UI.CX, 196, subtitle.toUpperCase(), {
      fontSize: '13px', fontFamily: '"Press Start 2P", monospace', color: '#D8893F',
    }).setOrigin(0.5);

    const objective = this.mode === 'doomSprint'
      ? 'Score as high as you can.\nReach 100% focus for a huge bonus!'
      : 'Fill your focus to 100%\nbefore the timer runs out.';
    const objT = this.add.text(UI.CX, 250, objective, {
      fontSize: '9px', fontFamily: '"Press Start 2P", monospace', color: '#B6AFA6', align: 'center', lineSpacing: 8,
    }).setOrigin(0.5);

    c.add([dim, titleT, subT, objT]);

    // "new tonight" teaching card
    if (this.mode !== 'doomSprint') {
      const newOnes = Object.values(this.location.events).filter((p) => p.introNight === this.nightId);
      if (newOnes.length) {
        const names = newOnes.map((p) => `${p.icon} ${p.displayName}`).join('    ');
        const nt = this.add.text(UI.CX, 306, `NEW TONIGHT:  ${names}`, {
          fontSize: '9px', fontFamily: '"Press Start 2P", monospace', color: '#7F8D4B', align: 'center',
        }).setOrigin(0.5);
        c.add(nt);
      }
    }

    const startT = this.add.text(UI.CX, 380, '▶  CLICK / TAP TO START', {
      fontSize: '12px', fontFamily: '"Press Start 2P", monospace', color: '#E4DACB',
    }).setOrigin(0.5);
    c.add(startT);
    this.tweens.add({ targets: startT, alpha: 0.3, duration: 650, yoyo: true, repeat: -1 });

    this.pauseOverlay.setData('introContainer', c);
  }

  private dismissIntro() {
    if (this.started) return;
    const c = this.pauseOverlay.getData('introContainer') as Phaser.GameObjects.Container | undefined;
    if (c) {
      this.tweens.add({ targets: c, alpha: 0, duration: 250, onComplete: () => c.destroy() });
    }
    this.started = true;
    Audio.unlock();
    Audio.startAmbience(this.location.key === 'rooftop' ? 'rooftop' : 'bedroom');
    Audio.setMusicPhase('warmup');
    Audio.startMusic();
    // Show KICK-OFF banner right as play begins
    this.time.delayedCall(280, () => this.phaseBanner('KICK-OFF!', '#7F8D4B'));
    this.refreshHUD();
  }

  // ── pause ──────────────────────────────────────────────────────────────────
  private buildPauseOverlay() {
    const g = this.add.graphics();
    g.fillStyle(TOKENS.INK_950, 0.86);
    g.fillRect(0, 0, UI.W, UI.H);
    g.fillStyle(TOKENS.NIGHT_800, 1);
    g.fillRect(UI.CX - 160, UI.CY - 104, 320, 208);
    g.fillStyle(TOKENS.SLATE_700, 1);
    g.fillRect(UI.CX - 160, UI.CY - 104, 320, 4);

    const title = this.add.text(UI.CX, UI.CY - 74, 'PAUSED', {
      fontSize: '20px', fontFamily: '"Press Start 2P", monospace', color: '#E4DACB',
    }).setOrigin(0.5);

    const mk = (dy: number, label: string, color: string, cb: () => void) => {
      const t = this.add.text(UI.CX, UI.CY + dy, label, {
        fontSize: '11px', fontFamily: '"Press Start 2P", monospace', color,
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      t.on('pointerover', () => t.setColor('#E4DACB'));
      t.on('pointerout', () => t.setColor(color));
      t.on('pointerup', () => { Audio.click(); cb(); });
      return t;
    };

    const resume = mk(-28, 'RESUME', '#7F8D4B', () => this.togglePause());
    const retry = mk(4, 'RETRY', '#B6AFA6', () => this.scene.restart({ nightId: this.nightId, mode: this.mode }));
    const quit = mk(36, 'QUIT TO TITLE', '#B65358', () => { Audio.stopAll(); this.scene.start('TitleScene'); });
    let muteRow: Phaser.GameObjects.Text;
    muteRow = mk(68, this.muteLabel(), '#666979', () => { this.toggleMute(); muteRow.setText(this.muteLabel()); });

    this.pauseOverlay = this.add.container(0, 0, [g, title, resume, retry, quit, muteRow]);
    this.pauseOverlay.setVisible(false).setDepth(100);
  }

  private togglePause() {
    if (!this.started || this.gameOver) return;
    this.paused = !this.paused;
    this.pauseOverlay.setVisible(this.paused);
    this.tweens.timeScale = this.paused ? 0 : 1;
    this.time.timeScale = this.paused ? 0 : 1;
    if (this.paused) Audio.click();
  }

  // ── end states ───────────────────────────────────────────────────────────────
  private computeGrade(): { grade: string; accuracy: number } {
    const attempts = this.resolves + this.misses;
    const accuracy = attempts > 0 ? this.resolves / attempts : 1;
    const ceiling = Math.max(1, attempts) * 350 * 2.0 + 1000 + this.night.baseTimeSeconds * 100 + 300 + 500;
    const norm = Phaser.Math.Clamp((this.score / ceiling) * 100, 0, 100);
    const grade = norm >= 95 ? 'S' : norm >= 85 ? 'A' : norm >= 70 ? 'B' : norm >= 55 ? 'C' : 'D';
    return { grade, accuracy };
  }

  private triggerWin() {
    if (this.gameOver) return;
    this.gameOver = true;
    for (const ev of [...this.activeEvents]) this.removeEvent(ev, true);

    const { grade, accuracy } = this.computeGrade();
    const timeBonus = Math.floor(this.timeLeft) * 100;
    this.score += 1000 + timeBonus + (accuracy >= 1 ? 300 : 0) + (this.perfectFocus ? 500 : 0);
    if (this.mode === 'doomSprint') this.score += 3000; // big clear bonus

    Audio.stopMusic();
    Audio.win();
    this.gotoResults({
      win: true, headline: this.mode === 'doomSprint' ? 'ROOFTOP CLEARED!' : 'NIGHT CLEARED!',
      score: this.score, grade, accuracy: Math.round(accuracy * 100), timeLeft: Math.floor(this.timeLeft), combo: this.maxCombo,
    });
  }

  private triggerFail() {
    if (this.gameOver) return;
    this.gameOver = true;
    for (const ev of [...this.activeEvents]) this.removeEvent(ev, false);

    Audio.stopMusic();
    Audio.lose();

    const slump = this.add.graphics().setDepth(95);
    slump.fillStyle(TOKENS.INK_950, 0.55);
    slump.fillRect(0, 0, UI.W, UI.H);
    this.add.text(UI.CX, UI.CY - 30, 'YOU FELL ASLEEP', {
      fontSize: '22px', fontFamily: '"Press Start 2P", monospace', color: '#B65358', stroke: '#0C0B14', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(96);
    this.add.text(UI.CX, UI.CY + 14, 'zzzZZZ...', {
      fontSize: '16px', fontFamily: '"Press Start 2P", monospace', color: '#666979',
    }).setOrigin(0.5).setDepth(96);

    const { accuracy } = this.computeGrade();
    this.time.delayedCall(1900, () => this.gotoResults({
      win: false, headline: 'YOU FELL ASLEEP', score: this.score, grade: 'F',
      accuracy: Math.round(accuracy * 100), timeLeft: 0, combo: this.maxCombo,
    }));
  }

  private triggerDoomEnd() {
    if (this.gameOver) return;
    this.gameOver = true;
    for (const ev of [...this.activeEvents]) this.removeEvent(ev, false);

    Audio.stopMusic();
    const { grade, accuracy } = this.computeGrade();
    const reached = this.progress >= 100;
    if (reached) Audio.win(); else Audio.lose();

    this.gotoResults({
      win: reached, headline: "TIME'S UP!", score: this.score, grade: reached ? grade : 'C',
      accuracy: Math.round(accuracy * 100), timeLeft: 0, combo: this.maxCombo,
    });
  }

  private gotoResults(data: { win: boolean; headline: string; score: number; grade: string; accuracy: number; timeLeft: number; combo: number }) {
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      Audio.stopAmbience();
      this.scene.start('ResultsScene', { ...data, nightId: this.nightId, mode: this.mode });
    });
  }
}
