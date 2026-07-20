import Phaser from 'phaser';
import { TOKENS } from '../config/visualTokens.ts';

interface RectOptions {
  fill:       number;
  border:     number;
  innerEdge?: number;
  shadow?:    number;
}

/**
 * Draw a pixel-art panel with 2-pixel outer border, 1-pixel inner highlight,
 * flat fill, and optional 2×3 hard shadow. No border-radius.
 */
export function drawPixelRect(
  g: Phaser.GameObjects.Graphics,
  x: number, y: number,
  w: number, h: number,
  opts: RectOptions,
) {
  const { fill, border, innerEdge, shadow } = opts;

  // Shadow (2×3 offset)
  if (shadow !== undefined) {
    g.fillStyle(shadow, 1);
    g.fillRect(x + 2, y + 3, w, h);
  }

  // Outer 2px border
  g.fillStyle(border, 1);
  g.fillRect(x, y, w, h);

  // Inner fill
  g.fillStyle(fill, 1);
  g.fillRect(x + 2, y + 2, w - 4, h - 4);

  // 1px inner edge highlight (top-left)
  if (innerEdge !== undefined) {
    g.fillStyle(innerEdge, 1);
    g.fillRect(x + 2, y + 2, w - 4, 1); // top
    g.fillRect(x + 2, y + 2, 1, h - 4); // left
  }
}

/**
 * Draw a pixel-art button. Pressed state shifts content 1px down.
 */
export function drawPixelBtn(
  g: Phaser.GameObjects.Graphics,
  x: number, y: number,
  w: number, h: number,
  hovered: boolean,
  pressed: boolean,
) {
  const fill   = hovered ? TOKENS.NIGHT_800 : TOKENS.NIGHT_900;
  const border = pressed ? TOKENS.LAMP_500  : hovered ? TOKENS.SLATE_500 : TOKENS.SLATE_700;
  const inner  = pressed ? undefined : TOKENS.SLATE_500;
  const shadow = pressed ? undefined : TOKENS.INK_950;

  drawPixelRect(g, x, y + (pressed ? 1 : 0), w, h, {
    fill, border, innerEdge: inner, shadow,
  });
}

/**
 * Draw a progress bar with stepped pixel texture
 */
export function drawProgressBar(
  g: Phaser.GameObjects.Graphics,
  x: number, y: number,
  totalW: number, h: number,
  percent: number,    // 0–1
  fillColor: number,
  bgColor: number,
) {
  // Background
  g.fillStyle(bgColor, 1);
  g.fillRect(x, y, totalW, h);

  // Fill
  const fw = Math.round((totalW - 4) * Math.max(0, Math.min(1, percent)));
  g.fillStyle(fillColor, 1);
  g.fillRect(x + 2, y + 2, fw, h - 4);

  // Stepped highlight
  g.fillStyle(0xFFFFFF, 0.1);
  for (let i = 0; i < fw; i += 8) {
    g.fillRect(x + 2 + i, y + 2, 4, 2);
  }

  // Border
  g.lineStyle(2, TOKENS.INK_950, 1);
  g.strokeRect(x, y, totalW, h);
}
