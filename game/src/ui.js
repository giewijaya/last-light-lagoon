// Shared drawing helpers for the HUD and panels: rounded panels, outlined
// text that stays readable over bright water, bars and rarity stars.

import { FONT, RARITY } from './config.js';

export function panel(ctx, x, y, w, h, fill, stroke) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fillStyle = fill || 'rgba(13,34,48,0.88)';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = stroke || 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color, align, weight, font) {
  ctx.save();
  ctx.font = `${weight || 700} ${size}px ${font || FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color || '#ffffff';
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function outlinedText(ctx, str, x, y, size, color, align, weight, font) {
  ctx.save();
  ctx.font = `${weight || 800} ${size}px ${font || FONT}`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = 'rgba(9,28,40,0.85)';
  ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color || '#ffffff';
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = back || 'rgba(6,24,36,0.72)';
  ctx.fill();
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.max(h - 4, (w - 4) * Math.min(1, frac)), h - 4, (h - 4) / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.stroke();
  ctx.restore();
}

export function stars(ctx, rarity, x, y, size, align) {
  const r = RARITY[rarity];
  const total = 5;
  const w = total * size * 1.12;
  let sx = align === 'center' ? x - w / 2 : x;
  ctx.save();
  ctx.font = `${size}px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (let i = 0; i < total; i += 1) {
    ctx.fillStyle = i < r.stars ? r.color : 'rgba(255,255,255,0.22)';
    ctx.fillText('★', sx + i * size * 1.12, y);
  }
  ctx.restore();
}

export function coinIcon(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  ctx.strokeStyle = '#c98f1b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8a5d07';
  ctx.font = `800 ${r * 1.25}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
  ctx.restore();
}

export function keyCap(ctx, label, x, y) {
  ctx.save();
  ctx.font = `800 17px ${FONT}`;
  const w = ctx.measureText(label).width + 18;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 14, w, 28, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(9,28,40,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#17303f';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 1);
  ctx.restore();
  return w;
}

export function wrapText(ctx, str, x, y, maxWidth, size, color, align, lineHeight) {
  ctx.save();
  ctx.font = `600 ${size}px ${FONT}`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * (lineHeight || size * 1.3), size, color, align, 600));
  ctx.restore();
  return lines.length;
}
