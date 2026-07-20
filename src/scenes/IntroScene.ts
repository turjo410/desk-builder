import Phaser from 'phaser';
import { TOKENS } from '../config/visualTokens.ts';
import { UI } from '../config/uiMetrics.ts';
import { Save } from '../systems/SaveManager.ts';
import { Audio } from '../systems/AudioManager.ts';

// Cinematic opening. Plays a drop-in video if game/public/assets/video/intro.mp4
// is a real video file, otherwise a self-contained animated text sequence.
// Always skippable with any input.
export class IntroScene extends Phaser.Scene {
  private done = false;
  private fromTitle = false;

  constructor() {
    super({ key: 'IntroScene' });
  }

  init(data: { fromTitle?: boolean }) {
    this.fromTitle = data?.fromTitle === true;
  }

  create() {
    this.done = false;
    this.cameras.main.fadeIn(400, 0, 0, 0);

    // shared backdrop so there is never a blank frame while we probe for a video
    if (this.textures.exists('bg_bedroom')) {
      this.add.image(0, 0, 'bg_bedroom').setOrigin(0, 0).setAlpha(0.55).setDepth(0);
    }
    const dim = this.add.graphics().setDepth(1);
    dim.fillStyle(TOKENS.INK_950, 0.55);
    dim.fillRect(0, 0, UI.W, UI.H);

    this.input.on('pointerdown', () => this.finish());
    this.input.keyboard?.once('keydown', () => this.finish());
    this.addSkip();

    this.probeVideo();
  }

  private addSkip() {
    const skip = this.add.text(UI.W - 12, UI.H - 12, 'SKIP  ▶', {
      fontSize: '9px', fontFamily: '"Press Start 2P", monospace', color: '#B6AFA6',
    }).setOrigin(1, 1).setDepth(50).setInteractive({ useHandCursor: true });
    skip.on('pointerover', () => skip.setColor('#E4DACB'));
    skip.on('pointerup', () => this.finish());
  }

  // Only treat the intro video as present if the server returns an actual video
  // content-type (dev servers serve index.html for missing files, so a 200 alone
  // is not enough).
  private probeVideo() {
    const url = 'assets/video/intro.mp4';
    fetch(url, { method: 'HEAD' })
      .then((r) => {
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (r.ok && ct.startsWith('video')) this.loadAndPlayVideo(url);
        else this.playText();
      })
      .catch(() => this.playText());
  }

  private loadAndPlayVideo(url: string) {
    if (this.done) return;
    this.load.video('introVid', url);
    this.load.once('loaderror', () => { if (!this.done) this.playText(); });
    this.load.once('complete', () => {
      if (this.done) return;
      if (this.cache.video.exists('introVid')) this.playVideo();
      else this.playText();
    });
    this.load.start();
  }

  private playVideo() {
    try {
      const vid = this.add.video(UI.CX, UI.CY, 'introVid').setDepth(5);
      vid.setMute(true);
      vid.on('play', () => {
        const w = vid.width, h = vid.height;
        if (w && h) vid.setScale(Math.max(UI.W / w, UI.H / h));
      });
      // Text captions overlaid on the video
      const captions = [
        { at: 0.5,  text: 'Your exam is in 7 days.' },
        { at: 2.5,  text: "You haven't studied.\nAt all." },
        { at: 4.5,  text: 'Seven nights. One desk.\nEndless distractions.' },
        { at: 6.2,  text: 'Time to LOCK IN.' },
      ];
      captions.forEach(cap => {
        this.time.delayedCall(cap.at * 1000, () => {
          if (this.done) return;
          const t = this.add.text(UI.CX, UI.H - 90, cap.text, {
            fontSize: '16px', fontFamily: '"Press Start 2P", monospace',
            color: '#E4DACB', stroke: '#0C0B14', strokeThickness: 5,
            align: 'center', lineSpacing: 8,
            backgroundColor: '#0C0B1488', padding: { x: 12, y: 8 },
          }).setOrigin(0.5).setAlpha(0).setDepth(10);
          this.tweens.add({
            targets: t, alpha: 1, duration: 300,
            onComplete: () => this.tweens.add({ targets: t, alpha: 0, delay: 1400, duration: 300, onComplete: () => t.destroy() }),
          });
        });
      });
      vid.once('complete', () => this.finish());
      vid.play(false);
      this.time.delayedCall(10000, () => this.finish());
      Audio.whoosh();
    } catch {
      this.playText();
    }
  }

  private playText() {
    if (this.done) return;
    Audio.whoosh();
    const beats: { text: string; color: string; size: string; hold: number }[] = [
      { text: 'Your exam is in 7 days.', color: '#E4DACB', size: '20px', hold: 1500 },
      { text: "You haven't studied.\nAt all.", color: '#B6AFA6', size: '18px', hold: 1600 },
      { text: 'Seven nights. One desk.\nEndless distractions.', color: '#71819D', size: '17px', hold: 1800 },
      { text: 'Time to LOCK IN.', color: '#D8893F', size: '26px', hold: 1700 },
    ];
    this.showBeat(beats, 0);
  }

  private showBeat(beats: { text: string; color: string; size: string; hold: number }[], i: number) {
    if (this.done) return;
    if (i >= beats.length) {
      this.time.delayedCall(200, () => this.finish());
      return;
    }
    const b = beats[i];
    Audio.telegraph();
    const t = this.add.text(UI.CX, UI.CY, b.text, {
      fontSize: b.size, fontFamily: '"Press Start 2P", monospace', color: b.color,
      align: 'center', lineSpacing: 10, stroke: '#0C0B14', strokeThickness: 4,
    }).setOrigin(0.5).setAlpha(0).setScale(0.9).setDepth(6);

    this.tweens.add({
      targets: t, alpha: 1, scale: 1, duration: 350, ease: 'Quad.Out',
      onComplete: () => {
        this.tweens.add({
          targets: t, alpha: 0, delay: b.hold, duration: 300,
          onComplete: () => { t.destroy(); this.showBeat(beats, i + 1); },
        });
      },
    });
  }

  private finish() {
    if (this.done) return;
    this.done = true;
    Save.markIntroSeen();
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (this.fromTitle) {
        // Go straight into Night 1 — no need to return to title
        this.scene.start('PlayScene', { nightId: 1, mode: 'campaign' });
      } else {
        this.scene.start('TitleScene');
      }
    });
  }
}
