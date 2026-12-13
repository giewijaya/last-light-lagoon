// Procedural fish portraits. Every species is drawn from its shape, colours and
// pattern, with a swimming tail-beat driven by `t`, so a minnow, a pike, an eel
// and the legendary Last Light read as different animals at a glance — in the
// water, on the catch card, and as silhouettes in the album.

const SHAPES = {
  slim: { len: 1.0, height: 0.34, tail: 0.3, snout: 0.5 },
  deep: { len: 0.92, height: 0.58, tail: 0.34, snout: 0.35 },
  carp: { len: 1.05, height: 0.46, tail: 0.36, snout: 0.4 },
  koi: { len: 1.1, height: 0.44, tail: 0.5, snout: 0.4 },
  pike: { len: 1.45, height: 0.3, tail: 0.3, snout: 0.95 },
  cat: { len: 1.15, height: 0.42, tail: 0.34, snout: 0.3 },
  sturgeon: { len: 1.35, height: 0.4, tail: 0.42, snout: 0.8 },
  eel: { len: 1.7, height: 0.22, tail: 0.2, snout: 0.45 },
  trout: { len: 1.15, height: 0.4, tail: 0.36, snout: 0.55 },
  bass: { len: 1.1, height: 0.55, tail: 0.38, snout: 0.45 },
};

/** Draw one fish centred at (x, y), `size` = body length in px, facing `dir`
 *  (1 right, -1 left). Options: silhouette, alpha, tilt (radians), glow. */
export function drawFish(ctx, sp, x, y, size, dir, t, opts) {
  const o = opts || {};
  const shape = SHAPES[sp.shape] || SHAPES.slim;
  const L = size * shape.len;
  const H = size * shape.height;
  const beat = Math.sin(t * 7 + (o.phase || 0));
  const body = o.silhouette ? 'rgba(10,32,44,0.85)' : sp.body;
  const belly = o.silhouette ? 'rgba(10,32,44,0.85)' : sp.belly;
  const fin = o.silhouette ? 'rgba(10,32,44,0.85)' : sp.fin;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((o.tilt || 0) * dir);
  ctx.scale(dir, 1);
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  if (o.glow && !o.silhouette) { ctx.shadowColor = sp.fin; ctx.shadowBlur = 15; }

  // Tail fin, wagging behind the body.
  const tailX = -L * 0.5;
  const wag = beat * H * 0.34;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(tailX + L * 0.06, 0);
  ctx.quadraticCurveTo(tailX - L * shape.tail * 0.7, -H * 0.62 + wag, tailX - L * shape.tail, -H * 0.78 + wag);
  ctx.quadraticCurveTo(tailX - L * shape.tail * 0.55, wag * 0.6, tailX - L * shape.tail, H * 0.78 + wag);
  ctx.quadraticCurveTo(tailX - L * shape.tail * 0.7, H * 0.62 + wag, tailX + L * 0.06, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.28, -H * 0.42);
  ctx.quadraticCurveTo(-L * 0.02, -H * (sp.shape === 'bass' ? 1.05 : 0.85), L * 0.22, -H * 0.4);
  ctx.quadraticCurveTo(-L * 0.02, -H * 0.55, -L * 0.28, -H * 0.42);
  ctx.fill();

  // Body: a tapered curve, blunt or pointed by snout.
  const noseX = L * 0.5;
  const bend = beat * H * 0.1;
  ctx.beginPath();
  ctx.moveTo(tailX, bend * 0.4);
  ctx.bezierCurveTo(-L * 0.18, -H * 0.62, L * 0.22, -H * 0.58, noseX - shape.snout * L * 0.1, -H * (0.34 - shape.snout * 0.22));
  ctx.quadraticCurveTo(noseX + shape.snout * L * 0.08, 0, noseX - shape.snout * L * 0.1, H * (0.36 - shape.snout * 0.2));
  ctx.bezierCurveTo(L * 0.2, H * 0.6, -L * 0.2, H * 0.6, tailX, bend * 0.4);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, -H * 0.6, 0, H * 0.6);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.fill();

  if (!o.silhouette) {
    ctx.save();
    ctx.clip();
    drawPattern(ctx, sp, L, H, t);
    // Belly sheen.
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.ellipse(L * 0.08, -H * 0.3, L * 0.34, H * 0.2, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pectoral fin, rowing.
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(L * 0.18, H * 0.22);
  ctx.rotate(0.7 + beat * 0.35);
  ctx.beginPath();
  ctx.ellipse(0, H * 0.24, L * 0.07, H * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve and eye.
  if (!o.silhouette) {
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = Math.max(1.4, size * 0.016);
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, H * 0.42, -1.15, 1.15);
    ctx.stroke();
    const eyeX = L * 0.38, eyeY = -H * 0.14, eyeR = Math.max(2.2, H * 0.11);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#17242e';
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.45, eyeY - eyeR * 0.3, eyeR * 0.2, 0, Math.PI * 2); ctx.fill();
    // Mouth.
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(noseX - L * 0.03, H * 0.1, H * 0.14, 0.2, 1.5);
    ctx.stroke();
  }

  if (sp.shape === 'cat' && !o.silhouette) {
    ctx.strokeStyle = fin;
    ctx.lineWidth = Math.max(1.4, size * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, H * 0.12 * s);
      ctx.quadraticCurveTo(L * 0.66, H * 0.3 * s + beat * 2, L * 0.78, H * 0.18 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPattern(ctx, sp, L, H, t) {
  ctx.fillStyle = sp.fin;
  ctx.strokeStyle = sp.fin;
  switch (sp.pattern) {
    case 'stripe':
      ctx.globalAlpha = 0.75;
      ctx.fillRect(-L * 0.5, -H * 0.1, L, H * 0.2);
      break;
    case 'bars':
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 5; i += 1) ctx.fillRect(-L * 0.36 + i * L * 0.17, -H * 0.6, L * 0.07, H * 1.2);
      break;
    case 'spots':
      ctx.globalAlpha = 0.6;
      for (let i = 0; i < 14; i += 1) {
        const px = -L * 0.42 + ((i * 37) % 80) / 80 * L * 0.82;
        const py = -H * 0.38 + ((i * 53) % 70) / 70 * H * 0.7;
        ctx.beginPath(); ctx.arc(px, py, H * 0.09, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'scales':
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(1, H * 0.035);
      for (let r = 0; r < 3; r += 1) {
        for (let i = 0; i < 7; i += 1) {
          ctx.beginPath();
          ctx.arc(-L * 0.38 + i * L * 0.13 + (r % 2) * L * 0.06, -H * 0.3 + r * H * 0.3, H * 0.17, 0.15, Math.PI - 0.15);
          ctx.stroke();
        }
      }
      break;
    case 'patches':
      ctx.globalAlpha = 0.9;
      for (const [px, py, r] of [[-0.3, -0.15, 0.24], [0.02, 0.12, 0.3], [0.3, -0.2, 0.2], [-0.08, -0.34, 0.16]]) {
        ctx.beginPath();
        ctx.ellipse(px * L, py * H, r * H * 1.25, r * H, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'crescent':
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#f7e8b0';
      ctx.beginPath(); ctx.arc(-L * 0.02, -H * 0.05, H * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = sp.body;
      ctx.beginPath(); ctx.arc(L * 0.05, -H * 0.14, H * 0.26, 0, Math.PI * 2); ctx.fill();
      break;
    case 'plates':
      ctx.globalAlpha = 0.8;
      for (let i = 0; i < 6; i += 1) {
        const px = -L * 0.4 + i * L * 0.15;
        ctx.beginPath();
        ctx.moveTo(px, -H * 0.44); ctx.lineTo(px + L * 0.06, -H * 0.2); ctx.lineTo(px - L * 0.03, -H * 0.16);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillRect(-L * 0.5, -H * 0.05, L, H * 0.09);
      break;
    case 'glowline':
      ctx.globalAlpha = 0.65 + Math.sin(t * 4) * 0.3;
      ctx.fillStyle = '#9be7ff';
      ctx.fillRect(-L * 0.5, -H * 0.07, L, H * 0.14);
      break;
    case 'rainbow': {
      const bands = ['#e86a92', '#ffb35c', '#7fd08c', '#5cc8e6'];
      ctx.globalAlpha = 0.42;
      bands.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(-L * 0.5, -H * 0.4 + i * H * 0.23, L, H * 0.11);
      });
      break;
    }
    case 'crown':
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      const cx = L * 0.3, cy = -H * 0.52, w = L * 0.13, h = H * 0.3;
      ctx.moveTo(cx - w, cy);
      ctx.lineTo(cx - w, cy - h * 0.7); ctx.lineTo(cx - w * 0.45, cy - h * 0.3);
      ctx.lineTo(cx, cy - h); ctx.lineTo(cx + w * 0.45, cy - h * 0.3);
      ctx.lineTo(cx + w, cy - h * 0.7); ctx.lineTo(cx + w, cy);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = sp.fin;
      ctx.fillRect(-L * 0.5, -H * 0.06, L * 0.85, H * 0.13);
      break;
    case 'sunburst':
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.arc(L * 0.05, 0, H * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e4572e';
      ctx.lineWidth = Math.max(2, H * 0.07);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + t * 0.6;
        ctx.beginPath();
        ctx.moveTo(L * 0.05 + Math.cos(a) * H * 0.36, Math.sin(a) * H * 0.36);
        ctx.lineTo(L * 0.05 + Math.cos(a) * H * 0.55, Math.sin(a) * H * 0.55);
        ctx.stroke();
      }
      break;
    default:
      break;
  }
  ctx.globalAlpha = 1;
}
