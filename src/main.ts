import './style.css';
import Phaser from 'phaser';
import { BootScene }      from './scenes/BootScene.ts';
import { PreloadScene }   from './scenes/PreloadScene.ts';
import { IntroScene }     from './scenes/IntroScene.ts';
import { TitleScene }     from './scenes/TitleScene.ts';
import { PlayScene }      from './scenes/PlayScene.ts';
import { ResultsScene }   from './scenes/ResultsScene.ts';
import { HowToPlayScene } from './scenes/HowToPlayScene.ts';
import { CreditsScene }   from './scenes/CreditsScene.ts';
import { Audio }          from './systems/AudioManager.ts';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 960,
  height: 540,
  backgroundColor: '#0C0B14',
  parent: 'app',
  scene: [
    BootScene,
    PreloadScene,
    IntroScene,
    TitleScene,
    PlayScene,
    ResultsScene,
    HowToPlayScene,
    CreditsScene,
  ],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    antialias: false,
    pixelArt: true,
    roundPixels: true,
  },
  input: {
    activePointers: 2,
  },
};

new Phaser.Game(config);

// Unlock the Web Audio context on the very first user gesture (browser autoplay policy).
const unlock = () => {
  Audio.unlock();
  window.removeEventListener('pointerdown', unlock);
  window.removeEventListener('keydown', unlock);
  window.removeEventListener('touchstart', unlock);
};
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);
window.addEventListener('touchstart', unlock);
