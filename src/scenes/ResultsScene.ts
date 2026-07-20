import Phaser from 'phaser';
import { TOKENS } from '../config/visualTokens.ts';
import { UI } from '../config/uiMetrics.ts';
import { drawPixelRect } from '../utils/pixelDraw.ts';
import { Save } from '../systems/SaveManager.ts';
import { Audio } from '../systems/AudioManager.ts';

interface ResultData {
  win: boolean;
  headline?: string;
  score: number;
  grade: string;
  nightId: number;
  mode: string;
  accuracy: number;
  timeLeft: number;
  combo: number;
}

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ResultsScene' });
  }

  create(data: ResultData) {
    const cam = this.cameras.main;
    cam.setBackgroundColor(TOKENS.NIGHT_900);
    cam.fadeIn(400, 0, 0, 0);

    // dimmed location backdrop
    const bgKey = data.mode === 'doomSprint' ? 'bg_rooftop' : `bg_day${data.nightId}`;
    if (this.textures.exists(bgKey)) {
      this.add.image(0, 0, bgKey).setOrigin(0, 0).setAlpha(0.25);
    }
    const dim = this.add.graphics();
    dim.fillStyle(TOKENS.INK_950, 0.72);
    dim.fillRect(0, 0, UI.W, UI.H);

    // persistence
    let isBest = false;
    let bestScore = 0;
    let unlockMsg = '';
    if (data.mode === 'doomSprint') {
      isBest = Save.recordDoom(data.score);
      bestScore = Save.doomBest;
    } else {
      isBest = Save.recordNight(data.nightId, data.score, data.grade, data.win);
      bestScore = Save.nightBest(data.nightId)?.score ?? (data.win ? data.score : 0);
      if (data.win && data.nightId === 7) unlockMsg = 'CAMPAIGN COMPLETE — DOOM SPRINT UNLOCKED!';
    }
    if (isBest && (data.win || data.mode === 'doomSprint')) {
      this.time.delayedCall(700, () => Audio.newBest());
    }

    // main panel
    const panel = this.add.graphics();
    drawPixelRect(panel, UI.CX - 230, 44, 460, 452, {
      fill: TOKENS.NIGHT_800, border: TOKENS.SLATE_700, innerEdge: TOKENS.SLATE_500, shadow: TOKENS.INK_950,
    });

    const label = data.mode === 'doomSprint' ? 'DOOM SPRINT' : `NIGHT ${data.nightId}`;
    const headerColor = data.win ? TOKENS.OLIVE_500 : TOKENS.DANGER_500;
    const header = this.add.graphics();
    header.fillStyle(headerColor, 1);
    header.fillRect(UI.CX - 228, 46, 456, 34);
    this.add.text(UI.CX, 63, label, {
      fontSize: '13px', fontFamily: '"Press Start 2P", monospace', color: '#0C0B14',
    }).setOrigin(0.5);

    // grade badge
    const gradeColors: Record<string, string> = {
      S: '#D8893F', A: '#7F8D4B', B: '#71819D', C: '#B6AFA6', D: '#666979', F: '#B65358',
    };
    const gc = gradeColors[data.grade] ?? '#E4DACB';
    const badge = this.add.graphics();
    badge.fillStyle(TOKENS.NIGHT_900, 1);
    badge.fillRect(UI.CX - 46, 96, 92, 92);
    badge.lineStyle(3, parseInt(gc.replace('#', ''), 16), 1);
    badge.strokeRect(UI.CX - 46, 96, 92, 92);
    const gradeT = this.add.text(UI.CX, 142, data.grade, {
      fontSize: '52px', fontFamily: '"Press Start 2P", monospace', color: gc, stroke: '#0C0B14', strokeThickness: 4,
    }).setOrigin(0.5);

    // headline
    const headline = data.headline ?? (data.win ? 'NIGHT CLEARED!' : 'YOU FELL ASLEEP');
    this.add.text(UI.CX, 208, headline, {
      fontSize: '14px', fontFamily: '"Press Start 2P", monospace', color: data.win ? '#7F8D4B' : '#B65358',
    }).setOrigin(0.5);

    if (isBest && (data.win || data.mode === 'doomSprint')) {
      const nb = this.add.text(UI.CX, 232, '★ NEW BEST! ★', {
        fontSize: '10px', fontFamily: '"Press Start 2P", monospace', color: '#D8893F',
      }).setOrigin(0.5);
      this.tweens.add({ targets: nb, alpha: 0.35, duration: 500, yoyo: true, repeat: -1 });
    }

    // stat rows
    const stats = [
      { label: 'SCORE', value: data.score.toLocaleString() },
      { label: 'BEST', value: bestScore.toLocaleString() },
      { label: 'ACCURACY', value: `${data.accuracy}%` },
      { label: 'TIME LEFT', value: `${data.timeLeft}s` },
      { label: 'BEST COMBO', value: `x${data.combo}` },
    ];
    stats.forEach((s, i) => {
      const row = this.add.graphics();
      row.fillStyle(i % 2 === 0 ? TOKENS.NIGHT_900 : TOKENS.NIGHT_800, 1);
      row.fillRect(UI.CX - 200, 252 + i * 30, 400, 28);
      this.add.text(UI.CX - 190, 266 + i * 30, s.label, {
        fontSize: '9px', fontFamily: '"Press Start 2P", monospace', color: '#666979',
      }).setOrigin(0, 0.5);
      this.add.text(UI.CX + 190, 266 + i * 30, s.value, {
        fontSize: '10px', fontFamily: '"Press Start 2P", monospace', color: '#E4DACB',
      }).setOrigin(1, 0.5);
    });

    if (unlockMsg) {
      this.add.text(UI.CX, 420, unlockMsg, {
        fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#D8893F', align: 'center',
        wordWrap: { width: 420 },
      }).setOrigin(0.5);
    }

    // Strong grades earn a small, fixed carryover without trivialising the
    // next night. This matches the campaign rules and survives retries there.
    const carryover = data.win && data.mode === 'campaign' && (data.grade === 'A' || data.grade === 'S')
      ? 5
      : 0;
    if (carryover > 0 && data.nightId < 7) {
      this.add.text(UI.CX, 438, `+${carryover}s TIME BANKED FOR NEXT NIGHT`, {
        fontSize: '8px', fontFamily: '"Press Start 2P", monospace', color: '#7F8D4B',
      }).setOrigin(0.5);
    }

    // buttons
    const y = 462;
    if (data.win && data.mode === 'campaign' && data.nightId < 7) {
      this.makeBtn(UI.CX, y, 'NEXT NIGHT', '#7F8D4B', () => this.go('PlayScene', { nightId: data.nightId + 1, mode: 'campaign', bonusTime: carryover }));
    } else if (data.win && data.mode === 'campaign' && data.nightId === 7) {
      this.makeBtn(UI.CX, y, 'BACK TO TITLE', '#D8893F', () => this.go('TitleScene'));
    } else {
      const retryData = { nightId: data.nightId, mode: data.mode };
      this.makeBtn(UI.CX - 112, y, 'RETRY', '#D8893F', () => this.go('PlayScene', retryData));
      this.makeBtn(UI.CX + 112, y, 'TITLE', '#666979', () => this.go('TitleScene'));
    }

    // grade reveal
    gradeT.setScale(3).setAlpha(0);
    this.time.delayedCall(300, () => {
      this.tweens.add({ targets: gradeT, scale: 1, alpha: 1, duration: 500, ease: 'Back.Out' });
    });
  }

  private go(scene: string, data?: object) {
    Audio.click();
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
  }

  private makeBtn(x: number, y: number, label: string, color: string, cb: () => void) {
    const w = 200;
    const bg = this.add.graphics();
    const draw = (hover: boolean) => {
      bg.clear();
      bg.fillStyle(hover ? TOKENS.NIGHT_800 : TOKENS.NIGHT_900, 1);
      bg.fillRect(x - w / 2, y - 18, w, 36);
      bg.lineStyle(2, hover ? TOKENS.LAMP_500 : TOKENS.SLATE_700, 1);
      bg.strokeRect(x - w / 2, y - 18, w, 36);
    };
    draw(false);
    const t = this.add.text(x, y, label, {
      fontSize: '10px', fontFamily: '"Press Start 2P", monospace', color,
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    t.on('pointerover', () => { t.setColor('#E4DACB'); draw(true); Audio.hover(); });
    t.on('pointerout', () => { t.setColor(color); draw(false); });
    t.on('pointerup', cb);
  }
}
