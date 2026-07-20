import Phaser from 'phaser';
import { TOKENS } from '../config/visualTokens.ts';
import { UI } from '../config/uiMetrics.ts';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Show loading text while minimal assets preload
    const cam = this.cameras.main;
    cam.setBackgroundColor(TOKENS.NIGHT_900);

    const loadText = this.add.text(UI.CX, UI.CY - 20, 'DESK DEFENDER', {
      fontSize: '32px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#E4DACB',
      align: 'center',
    }).setOrigin(0.5);

    const subText = this.add.text(UI.CX, UI.CY + 20, 'LOADING...', {
      fontSize: '12px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#666979',
      align: 'center',
    }).setOrigin(0.5);

    // Pulse the sub text
    this.tweens.add({
      targets: subText,
      alpha: 0.2,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    void loadText;
    // The pixel font (Press Start 2P) is requested in style.css and gated
    // in PreloadScene via the CSS Font Loading API before the title paints.
  }

  create() {
    this.scene.start('PreloadScene');
  }
}
