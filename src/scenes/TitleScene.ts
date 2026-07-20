import Phaser from 'phaser';
import { TOKENS } from '../config/visualTokens.ts';
import { UI } from '../config/uiMetrics.ts';
import { Save } from '../systems/SaveManager.ts';
import { Audio } from '../systems/AudioManager.ts';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super({ key: 'TitleScene' });
  }

  create() {
    const cam = this.cameras.main;
    cam.setBackgroundColor(TOKENS.NIGHT_900);
    cam.fadeIn(500, 0, 0, 0);

    // real bedroom backdrop
    if (this.textures.exists('bg_bedroom')) {
      this.add.image(0, 0, 'bg_bedroom').setOrigin(0, 0);
    }
    // edge vignette + soft darkening for legibility
    const vg = this.add.graphics();
    vg.fillStyle(TOKENS.INK_950, 0.35);
    vg.fillRect(0, 0, UI.W, UI.H);
    const e = 70;
    vg.fillStyle(TOKENS.INK_950, 0.5);
    vg.fillRect(0, 0, UI.W, e);
    vg.fillRect(0, UI.H - e, UI.W, e);

    this.drawTitle();
    this.drawMenu();

    // unlock audio on first interaction, start a soft menu bed
    this.input.once('pointerdown', () => {
      Audio.unlock();
      Audio.startAmbience('bedroom');
      Audio.setMusicPhase('warmup');
      Audio.startMusic();
    });
  }

  private drawTitle() {
    const band = this.add.graphics();
    band.fillStyle(TOKENS.INK_950, 0.6);
    band.fillRect(UI.CX - 320, 36, 640, 122);
    band.fillStyle(TOKENS.LAMP_500, 1);
    band.fillRect(UI.CX - 320, 36, 640, 3);
    band.fillRect(UI.CX - 320, 155, 640, 3);

    this.add.text(UI.CX, 80, 'DESK DEFENDER', {
      fontSize: '38px', fontFamily: '"Press Start 2P", monospace', color: '#E4DACB',
      stroke: '#0C0B14', strokeThickness: 5,
      shadow: { offsetX: 3, offsetY: 3, color: '#0C0B14', blur: 0, fill: true },
    }).setOrigin(0.5);

    this.add.text(UI.CX, 128, 'THE 7-NIGHT LOCK-IN', {
      fontSize: '13px', fontFamily: '"Press Start 2P", monospace', color: '#D8893F',
      stroke: '#0C0B14', strokeThickness: 2,
    }).setOrigin(0.5);
  }

  private drawMenu() {
    const unlocked = Save.highestUnlockedNight;
    const continuing = unlocked > 1 && !Save.campaignComplete;
    const playLabel = continuing ? `CONTINUE — NIGHT ${unlocked}` : 'PLAY CAMPAIGN';

    this.makeButton(UI.CX, 208, 300, playLabel, '#E4DACB', true, () => {
      this.startGame({ nightId: continuing ? unlocked : 1, mode: 'campaign' });
    });

    const doomOn = Save.doomUnlocked;
    this.makeButton(UI.CX, 258, 300, doomOn ? 'DOOM SPRINT' : 'DOOM SPRINT [LOCKED]', doomOn ? '#D8893F' : '#5A5B66', doomOn, () => {
      this.startGame({ nightId: 1, mode: 'doomSprint' });
    });
    if (!doomOn) {
      this.add.text(UI.CX, 282, 'clear the campaign to unlock', {
        fontSize: '7px', fontFamily: '"Press Start 2P", monospace', color: '#5A5B66',
      }).setOrigin(0.5);
    }

    this.makeButton(UI.CX, 316, 300, 'HOW TO PLAY', '#B6AFA6', true, () => {
      Audio.click();
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('HowToPlayScene'));
    });

    // night select
    this.add.text(UI.CX, 366, 'REPLAY NIGHT', {
      fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#666979',
    }).setOrigin(0.5);
    const total = 7;
    const size = 34, gap = 8;
    const rowW = total * size + (total - 1) * gap;
    const startX = UI.CX - rowW / 2;
    for (let n = 1; n <= total; n++) {
      const nx = startX + (n - 1) * (size + gap) + size / 2;
      const ny = 396;
      const isUnlocked = n <= unlocked;
      const box = this.add.graphics();
      const drawBox = (hover: boolean) => {
        box.clear();
        box.fillStyle(hover ? TOKENS.NIGHT_800 : TOKENS.NIGHT_900, isUnlocked ? 1 : 0.6);
        box.fillRect(nx - size / 2, ny - size / 2, size, size);
        box.lineStyle(2, isUnlocked ? (hover ? TOKENS.LAMP_500 : TOKENS.SLATE_700) : TOKENS.SLATE_700, 1);
        box.strokeRect(nx - size / 2, ny - size / 2, size, size);
      };
      drawBox(false);
      const t = this.add.text(nx, ny, isUnlocked ? `${n}` : 'X', {
        fontSize: isUnlocked ? '12px' : '10px', fontFamily: '"Press Start 2P", monospace',
        color: isUnlocked ? '#E4DACB' : '#5A5B66',
      }).setOrigin(0.5);
      const best = Save.nightBest(n);
      if (best) {
        this.add.text(nx, ny + size / 2 + 8, best.grade, {
          fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#7F8D4B',
        }).setOrigin(0.5);
      }
      if (isUnlocked) {
        t.setInteractive({ useHandCursor: true });
        t.on('pointerover', () => { drawBox(true); Audio.hover(); });
        t.on('pointerout', () => drawBox(false));
        t.on('pointerup', () => this.startGame({ nightId: n, mode: 'campaign' }));
      }
    }

    // credits + version
    const cred = this.add.text(UI.CX, 460, 'CREDITS', {
      fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#666979',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    cred.on('pointerover', () => cred.setColor('#B6AFA6'));
    cred.on('pointerout', () => cred.setColor('#666979'));
    cred.on('pointerup', () => { Audio.click(); this.scene.start('CreditsScene'); });

    this.add.text(UI.W - 8, UI.H - 8, 'v1.0', {
      fontSize: '7px', fontFamily: '"Press Start 2P", monospace', color: '#3B3D4D',
    }).setOrigin(1, 1);

    // mute toggle
    const mute = this.add.text(8, UI.H - 8, Audio.muted ? '[M] SOUND: OFF' : '[M] SOUND: ON', {
      fontSize: '7px', fontFamily: '"Press Start 2P", monospace', color: '#666979',
    }).setOrigin(0, 1).setInteractive({ useHandCursor: true });
    mute.on('pointerup', () => { Audio.toggleMute(); mute.setText(Audio.muted ? '[M] SOUND: OFF' : '[M] SOUND: ON'); });
    this.input.keyboard?.on('keydown-M', () => { Audio.toggleMute(); mute.setText(Audio.muted ? '[M] SOUND: OFF' : '[M] SOUND: ON'); });
  }

  private startGame(data: { nightId: number; mode: string }) {
    Audio.unlock();
    Audio.click();
    Audio.stopMusic();
    this.cameras.main.fadeOut(400, 0, 0, 0);
    // Show cinematic intro before Night 1 campaign — every single time
    const showIntro = data.mode === 'campaign' && data.nightId === 1;
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (showIntro) {
        this.scene.start('IntroScene', { fromTitle: true });
      } else {
        this.scene.start('PlayScene', data);
      }
    });
  }

  private makeButton(cx: number, y: number, w: number, label: string, color: string, enabled: boolean, cb: () => void) {
    const bg = this.add.graphics();
    const draw = (hover: boolean, pressed: boolean) => {
      bg.clear();
      const oy = pressed ? 1 : 0;
      bg.fillStyle(TOKENS.INK_950, 1);
      bg.fillRect(cx - w / 2, y - 18 + oy, w, 36);
      bg.fillStyle(hover ? TOKENS.NIGHT_800 : TOKENS.NIGHT_900, 1);
      bg.fillRect(cx - w / 2 + 2, y - 16 + oy, w - 4, 32);
      bg.fillStyle(hover ? TOKENS.LAMP_500 : TOKENS.SLATE_700, 1);
      bg.fillRect(cx - w / 2 + 2, y - 16 + oy, w - 4, 2);
    };
    draw(false, false);
    const t = this.add.text(cx, y, label, {
      fontSize: '12px', fontFamily: '"Press Start 2P", monospace', color,
    }).setOrigin(0.5);
    if (!enabled) return;
    t.setInteractive({ useHandCursor: true });
    t.on('pointerover', () => { t.setColor('#D8893F'); draw(true, false); Audio.hover(); });
    t.on('pointerout', () => { t.setColor(color); draw(false, false); });
    t.on('pointerdown', () => draw(false, true));
    t.on('pointerup', cb);
  }
}
