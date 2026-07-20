import Phaser from 'phaser';
import { TOKENS } from '../config/visualTokens.ts';
import { UI } from '../config/uiMetrics.ts';
import { drawPixelRect } from '../utils/pixelDraw.ts';
import { Audio } from '../systems/AudioManager.ts';
import { Save } from '../systems/SaveManager.ts';

const STEPS = [
  {
    title: 'STEP 1: WATCH THE ROOM',
    body: 'Your study progress fills automatically.\nBut distractions will appear!\nEach one drains your progress.',
    icon: 'SCAN',
    color: '#7F8D4B',
  },
  {
    title: 'STEP 2: CLICK TO RESOLVE',
    body: 'When an alert appears, find the\nglowing object in the room.\nClick it before time runs out!',
    icon: 'CLICK',
    color: '#D8893F',
  },
  {
    title: 'STEP 3: LOCK IN!',
    body: 'At 35% you enter LOCK IN mode.\nAt 75% the FINAL PUSH begins.\nHit 100% to clear the night!',
    icon: '100%',
    color: '#B65358',
  },
];

export class HowToPlayScene extends Phaser.Scene {
  private step = 0;

  constructor() { super({ key: 'HowToPlayScene' }); }

  create() {
    this.step = 0;
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.cameras.main.setBackgroundColor(TOKENS.NIGHT_900);
    this.renderStep();
  }

  private renderStep() {
    this.children.removeAll(true);

    if (this.textures.exists('bg_day1')) {
      this.add.image(0, 0, 'bg_day1').setOrigin(0, 0).setAlpha(0.46);
    }
    const bg = this.add.graphics();
    bg.fillStyle(TOKENS.INK_950, 0.72);
    bg.fillRect(0, 0, UI.W, UI.H);

    // Step dots
    for (let i = 0; i < 3; i++) {
      const dotG = this.add.graphics();
      dotG.fillStyle(i === this.step ? TOKENS.LAMP_500 : TOKENS.SLATE_700, 1);
      dotG.fillRect(UI.CX - 12 + i * 14, UI.H - 30, 8, 8);
    }

    const s = STEPS[this.step];

    // Card
    const card = this.add.graphics();
    drawPixelRect(card, UI.CX - 280, 80, 560, 340, {
      fill: TOKENS.NIGHT_800,
      border: TOKENS.SLATE_700,
      innerEdge: TOKENS.SLATE_500,
      shadow: TOKENS.INK_950,
    });

    // Header
    const hc = parseInt(s.color.replace('#', ''), 16);
    card.fillStyle(hc, 1);
    card.fillRect(UI.CX - 278, 82, 556, 44);

    this.add.text(UI.CX, 104, 'HOW TO PLAY', {
      fontSize: '11px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#E4DACB',
    }).setOrigin(0.5);

    // Large pixel-font action glyph (never an OS-dependent emoji).
    this.add.text(UI.CX, 168, s.icon, {
      fontSize: '30px',
      fontFamily: '"Press Start 2P", monospace',
      color: s.color,
      stroke: '#0C0B14',
      strokeThickness: 4,
    }).setOrigin(0.5);

    // Title
    this.add.text(UI.CX, 232, s.title, {
      fontSize: '12px',
      fontFamily: '"Press Start 2P", monospace',
      color: s.color,
    }).setOrigin(0.5);

    // Body
    this.add.text(UI.CX, 278, s.body, {
      fontSize: '9px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#B6AFA6',
      align: 'center',
      lineSpacing: 8,
    }).setOrigin(0.5);

    // Buttons
    if (this.step > 0) {
      const backT = this.add.text(UI.CX - 120, UI.H - 70, '< BACK', {
        fontSize: '10px',
        fontFamily: '"Press Start 2P", monospace',
        color: '#666979',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      backT.on('pointerup', () => { Audio.click(); this.step--; this.renderStep(); });
    }

    const nextLabel = this.step < 2 ? 'NEXT >' : 'PLAY!';
    const nextColor = this.step < 2 ? '#B6AFA6' : '#7F8D4B';
    const nextT = this.add.text(UI.CX + 120, UI.H - 70, nextLabel, {
      fontSize: '10px',
      fontFamily: '"Press Start 2P", monospace',
      color: nextColor,
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    nextT.on('pointerover', () => Audio.hover());
    nextT.on('pointerup', () => {
      Audio.click();
      if (this.step < 2) {
        this.step++;
        this.renderStep();
      } else {
        Save.markTutorialSeen();
        this.cameras.main.fadeOut(400, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('PlayScene', { nightId: 1, mode: 'campaign' });
        });
      }
    });

    const skipT = this.add.text(UI.CX, UI.H - 50, 'SKIP', {
      fontSize: '8px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#3B3D4D',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    skipT.on('pointerup', () => { Audio.click(); this.scene.start('TitleScene'); });

    void bg; void card;
  }
}
