import Phaser from 'phaser';
import { TOKENS } from '../config/visualTokens.ts';
import { UI } from '../config/uiMetrics.ts';
import { Save } from '../systems/SaveManager.ts';

// All sprite keys follow the pattern  d{N}_{name}  e.g. d1_phone_idle
// Backgrounds: bg_day1 … bg_day7
// Legacy flat keys (mosquito, cat, crow, etc.) kept for Doom Sprint rooftop

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload() {
    this.cameras.main.setBackgroundColor(TOKENS.INK_950);

    this.add.text(UI.CX, UI.CY - 40, 'DESK DEFENDER', {
      fontSize: '30px', fontFamily: '"Press Start 2P", monospace',
      color: '#E4DACB', stroke: '#0C0B14', strokeThickness: 4,
    }).setOrigin(0.5);
    this.add.text(UI.CX, UI.CY - 4, 'THE 7-NIGHT LOCK-IN', {
      fontSize: '10px', fontFamily: '"Press Start 2P", monospace', color: '#D8893F',
    }).setOrigin(0.5);

    const barX = UI.CX - 200, barY = UI.CY + 50;
    const frame = this.add.graphics();
    frame.fillStyle(TOKENS.INK_950, 1);  frame.fillRect(barX - 3, barY - 3, 406, 22);
    frame.fillStyle(TOKENS.NIGHT_800, 1); frame.fillRect(barX, barY, 400, 16);
    const bar = this.add.graphics();
    const pct = this.add.text(UI.CX, barY + 34, '0%', {
      fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#666979',
    }).setOrigin(0.5);
    this.load.on('progress', (v: number) => {
      bar.clear();
      bar.fillStyle(TOKENS.OLIVE_500, 1);
      bar.fillRect(barX + 2, barY + 2, Math.floor(396 * v), 12);
      bar.fillStyle(0xffffff, 0.12);
      for (let i = 0; i < 396 * v; i += 8) bar.fillRect(barX + 2 + i, barY + 2, 4, 2);
      pct.setText(`${Math.round(v * 100)}%`);
    });
    void frame;

    // ── backgrounds ──────────────────────────────────────────────────────────
    this.load.setPath('assets/images/backgrounds');
    // Days 3-7 use the refreshed scene art (watch party / bus / jungle /
    // starship / exam hall). Day 5 is back in rotation now that clean art exists.
    for (const d of [1, 2, 3, 4, 5, 6, 7]) this.load.image(`bg_day${d}`, `day${d}.png`);
    // legacy keys for rooftop (Doom Sprint)
    this.load.image('bg_bedroom', 'day1.png');
    this.load.image('bg_rooftop', 'day2.png');

    // ── per-day sprites ───────────────────────────────────────────────────────
    const daySprites: Record<number, string[]> = {
      1: ['phone_idle','phone_glow','phone_buzz',
          'door_closed','door_ajar','door_open',
          'mosquito_a','mosquito_b','mosquito_splat',
          'router_ok','router_bad',
          'window_closed','window_open',
          'charger_loose','charger_plugged','battery_low',
          'cat_in','cat_out',
          'mug_steam','mug_fog','mug_empty',
          'boost_headphones','boost_coffee','boost_timer'],
      2: ['phone_idle','phone_glow','phone_buzz',
          'hatch_closed','hatch_ajar','hatch_open',
          'crow_a','crow_b','crow_flap',
          'router_ok','router_bad',
          'shirt_hung','shirt_blown',
          'textbook_closed','textbook_open',
          'drone_a','drone_b',
          'mug_steam','mug_fog','mug_empty',
          'boost_headphones','boost_coffee','boost_timer'],
      3: ['phone_idle','phone_glow','phone_buzz',
          'door_closed','door_ajar','door_open',
          'fly_a','fly_b','fly_splat',
          'router_ok','router_bad',
          'window_closed','window_open',
          'charger_loose','charger_plugged','battery_low',
          'cat_in','cat_out',
          'mug_steam','mug_fog','mug_empty',
          'boost_headphones','boost_coffee','boost_timer'],
      4: ['phone_idle','phone_glow','phone_buzz',
          'fridge_closed','fridge_ajar','fridge_open',
          'moth_a','moth_b','moth_splat',
          'router_ok','router_bad',
          'window_closed','window_open',
          'charger_loose','charger_plugged','battery_low',
          'cat_in','cat_out',
          'mug_steam','mug_fog','mug_empty',
          'boost_headphones','boost_coffee','boost_timer'],
      5: ['phone_idle','phone_glow','phone_buzz',
          'door_closed','door_ajar','door_open',
          'mosquito_a','mosquito_b','mosquito_splat',
          'router_ok','router_bad',
          'window_closed','window_open',
          'charger_loose','charger_plugged','battery_low',
          'dog_in','dog_out',
          'mug_steam','mug_fog','mug_empty',
          'boost_headphones','boost_coffee','boost_timer'],
      6: ['phone_idle','phone_glow','phone_buzz',
          'door_closed','door_ajar','door_open',
          'wasp_a','wasp_b',
          'router_ok','router_bad',
          'window_closed','window_open',
          'charger_loose','charger_plugged','battery_low',
          'pigeon_in','pigeon_out',
          'mug_steam','mug_fog','mug_empty',
          'boost_headphones','boost_coffee','boost_timer'],
      7: ['phone_idle','phone_glow','phone_buzz',
          'door_closed','door_ajar','door_open',
          'mosquito_a','mosquito_b','mosquito_splat',
          'router_ok','router_bad',
          'window_closed','window_open',
          'charger_loose','charger_plugged','battery_low',
          'cat_in','cat_out',
          'mug_steam','mug_fog','mug_empty',
          'boost_headphones','boost_coffee','boost_timer'],
    };
    for (const [day, names] of Object.entries(daySprites)) {
      this.load.setPath(`assets/images/sprites/day${day}`);
      for (const name of names) {
        const key = `d${day}_${name}`;
        this.load.image(key, `${name}.png`);
      }
    }

    // ── approved clean standalone sprites ──────────────────────────────────
    // These are rebuilt directly from the user-supplied resized source files.
    // Fixed room objects use background anchors and therefore need no overlay.
    this.load.setPath('assets/images/sprites/clean/day1');
    this.load.image('d1_clean_mosquito', 'mosquito.png');

    this.load.setPath('assets/images/sprites/clean/day2');
    for (const name of ['crow', 'drone', 'fly', 'phone', 'shirt', 'textbook']) {
      this.load.image(`d2_clean_${name}`, `${name}.png`);
    }

    // ── legacy flat keys (Doom Sprint uses old sprite paths) ──────────────────
    this.load.setPath('assets/images/sprites');
    for (const n of ['mosquito','cat','crow','drone','fly','phone_rooftop','shirt','textbook'])
      this.load.image(n, `${n}.png`);
  }

  create() {
    const start = () => this.scene.start(Save.introSeen ? 'TitleScene' : 'IntroScene');
    const fonts = (document as unknown as { fonts?: FontFaceSet }).fonts;
    if (fonts?.load) {
      Promise.race([
        Promise.all([fonts.load('10px "Press Start 2P"'), fonts.load('24px "Press Start 2P"')]).then(() => undefined),
        new Promise<void>((r) => window.setTimeout(r, 2500)),
      ]).then(start);
    } else {
      start();
    }
  }
}
