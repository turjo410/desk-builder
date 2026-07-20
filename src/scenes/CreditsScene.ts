import Phaser from 'phaser';
import { TOKENS } from '../config/visualTokens.ts';
import { UI } from '../config/uiMetrics.ts';
import { drawPixelRect } from '../utils/pixelDraw.ts';
import { Audio } from '../systems/AudioManager.ts';
import { Save } from '../systems/SaveManager.ts';

export class CreditsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CreditsScene' });
  }

  create() {
    this.cameras.main.setBackgroundColor(TOKENS.NIGHT_900);
    this.cameras.main.fadeIn(400, 0, 0, 0);

    if (this.textures.exists('bg_bedroom')) {
      this.add.image(0, 0, 'bg_bedroom').setOrigin(0, 0).setAlpha(0.2);
    }
    const dim = this.add.graphics();
    dim.fillStyle(TOKENS.INK_950, 0.7);
    dim.fillRect(0, 0, UI.W, UI.H);

    const g = this.add.graphics();
    drawPixelRect(g, UI.CX - 250, 40, 500, 440, {
      fill: TOKENS.NIGHT_800, border: TOKENS.SLATE_700, innerEdge: TOKENS.SLATE_500, shadow: TOKENS.INK_950,
    });
    g.fillStyle(TOKENS.LAMP_500, 1);
    g.fillRect(UI.CX - 248, 42, 496, 34);
    this.add.text(UI.CX, 59, 'CREDITS', {
      fontSize: '14px', fontFamily: '"Press Start 2P", monospace', color: '#0C0B14',
    }).setOrigin(0.5);

    const lines: { text: string; color: string; size: string }[] = [
      { text: 'DESK DEFENDER', color: '#D8893F', size: '12px' },
      { text: 'THE 7-NIGHT LOCK-IN', color: '#B6AFA6', size: '9px' },
      { text: '', color: '#E4DACB', size: '6px' },
      { text: 'DESIGN & CODE', color: '#7F8D4B', size: '9px' },
      { text: 'Phaser 3 + TypeScript + Vite', color: '#B6AFA6', size: '8px' },
      { text: '', color: '#E4DACB', size: '6px' },
      { text: 'ART', color: '#7F8D4B', size: '9px' },
      { text: 'Original pixel-art bedroom & rooftop', color: '#B6AFA6', size: '8px' },
      { text: 'scenes + event sprites', color: '#B6AFA6', size: '8px' },
      { text: '', color: '#E4DACB', size: '6px' },
      { text: 'FONT', color: '#7F8D4B', size: '9px' },
      { text: 'Press Start 2P — CodeMan38 (OFL)', color: '#B6AFA6', size: '8px' },
      { text: '', color: '#E4DACB', size: '6px' },
      { text: 'SOUND', color: '#7F8D4B', size: '9px' },
      { text: 'Web Audio API synthesis', color: '#B6AFA6', size: '8px' },
      { text: '', color: '#E4DACB', size: '6px' },
      { text: '© 2026 DESK DEFENDER', color: '#3B3D4D', size: '7px' },
    ];

    let y = 100;
    for (const line of lines) {
      if (line.text) {
        this.add.text(UI.CX, y, line.text, {
          fontSize: line.size, fontFamily: '"Press Start 2P", monospace', color: line.color,
        }).setOrigin(0.5);
      }
      y += parseInt(line.size) + 10;
    }

    // reset save (two-step confirm)
    let armed = false;
    const reset = this.add.text(UI.CX, 452, 'RESET SAVE DATA', {
      fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#666979',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    reset.on('pointerover', () => reset.setColor('#B65358'));
    reset.on('pointerout', () => { if (!armed) reset.setColor('#666979'); });
    reset.on('pointerup', () => {
      Audio.click();
      if (!armed) {
        armed = true;
        reset.setText('TAP AGAIN TO CONFIRM').setColor('#B65358');
        this.time.delayedCall(2500, () => { armed = false; reset.setText('RESET SAVE DATA').setColor('#666979'); });
      } else {
        Save.resetAll();
        armed = false;
        reset.setText('SAVE CLEARED').setColor('#7F8D4B');
      }
    });

    const replay = this.add.text(UI.CX, UI.H - 46, 'REPLAY INTRO', {
      fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#666979',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    replay.on('pointerover', () => replay.setColor('#B6AFA6'));
    replay.on('pointerout', () => replay.setColor('#666979'));
    replay.on('pointerup', () => { Audio.click(); this.scene.start('IntroScene'); });

    const back = this.add.text(UI.CX, UI.H - 24, '< BACK TO TITLE', {
      fontSize: '9px', fontFamily: '"Press Start 2P", monospace', color: '#666979',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerover', () => back.setColor('#B6AFA6'));
    back.on('pointerout', () => back.setColor('#666979'));
    back.on('pointerup', () => { Audio.click(); this.scene.start('TitleScene'); });
  }
}
