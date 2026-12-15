// Painting: one bright daylight scene and its props, drawn the same way for
// the original (left) and the forged copy (right). The only differences on
// screen are the ones the forger's tricks made to the prop list.

import { makeRng } from './data.js';

export const PANEL_W = 600;
export const PANEL_H = 520;

export function paintScene(ctx, scene, sceneIndex, props) {
  const rng = makeRng(sceneIndex * 131 + 17);
  // Sky, sun, clouds.
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, scene.sky);
  sky.addColorStop(0.62, '#ffffff');
  sky.addColorStop(0.63, scene.ground);
  sky.addColorStop(1, shade(scene.ground, -18));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.fillStyle = '#ffd60a';
  ctx.strokeStyle = '#e8a100';
  ctx.lineWidth = 4;
  circle(ctx, 528, 62, 34);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 5; i++) cloud(ctx, 50 + rng() * 470, 34 + rng() * 90, 0.7 + rng() * 0.7);
  // Far rooftops along the horizon.
  let x = -10;
  while (x < PANEL_W) {
    const w = 58 + rng() * 66;
    const h = 74 + rng() * 88;
    ctx.fillStyle = scene.far;
    ctx.strokeStyle = 'rgba(34,48,60,0.35)';
    ctx.lineWidth = 2;
    ctx.fillRect(x, 328 - h, w, h);
    ctx.strokeRect(x, 328 - h, w, h);
    ctx.fillStyle = shade(scene.far, -34);
    ctx.beginPath();
    ctx.moveTo(x - 5, 328 - h);
    ctx.lineTo(x + w / 2, 328 - h - 30);
    ctx.lineTo(x + w + 5, 328 - h);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let wy = 328 - h + 16; wy < 310; wy += 30) {
      for (let wx = x + 10; wx < x + w - 14; wx += 26) ctx.fillRect(wx, wy, 13, 16);
    }
    x += w + 6;
  }
  // Ground path stripes.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let i = 0; i < 6; i++) ctx.fillRect(0, 356 + i * 30, PANEL_W, 7);
  // Bunting across the top: the forger works under party flags.
  ctx.strokeStyle = 'rgba(34,48,60,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.quadraticCurveTo(PANEL_W / 2, 62, PANEL_W, 16);
  ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const t = (i + 0.5) / 14;
    const bx = t * PANEL_W;
    const by = 16 + 46 * 2 * t * (1 - t) * 2 - 4;
    ctx.fillStyle = scene.palette[i % scene.palette.length];
    ctx.beginPath();
    ctx.moveTo(bx - 13, by);
    ctx.lineTo(bx + 13, by);
    ctx.lineTo(bx, by + 26);
    ctx.closePath();
    ctx.fill();
  }
  // Props back to front.
  const ordered = [...props].sort((a, b) => a.y - b.y);
  for (const prop of ordered) if (prop.visible) paintProp(ctx, prop);
}

export function paintProp(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot || 0);
  ctx.scale((p.flip ? -1 : 1) * p.s, p.s);
  ctx.globalAlpha = p.alpha ?? 1;
  ctx.lineWidth = p.inkWidth || 3;
  ctx.strokeStyle = p.ink || '#22303c';
  ctx.lineJoin = 'round';
  // Ground shadow.
  ctx.fillStyle = 'rgba(34,48,60,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 30, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  DRAW[p.type](ctx, p);
  if (p.sprout) {
    ctx.strokeStyle = '#2d6a4f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.quadraticCurveTo(2, -48, 0, -58);
    ctx.stroke();
    ctx.fillStyle = '#40916c';
    leaf(ctx, -2, -52, -1);
    leaf(ctx, 2, -58, 1);
  }
  // Numbered evidence tag on every prop: renumbering must show anywhere.
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#22303c';
  ctx.lineWidth = 2.5;
  circle(ctx, 26, 24, 13);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#22303c';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), 26, 25);
  ctx.restore();
}

function leaf(ctx, x, y, dir) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 20 * dir, y - 14, x + 24 * dir, y + 2);
  ctx.quadraticCurveTo(x + 10 * dir, y + 6, x, y);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 42 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 26 * s, y + 6 * s, 28 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 28 * s, y + 6 * s, 30 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt);
  const g = clamp(((n >> 8) & 255) + amt);
  const b = clamp((n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

// Body fill honouring pattern: 0 solid, 1 stripes, 2 dots. The caller has
// already built the body path; this fills, clips the pattern, then strokes.
function patterned(ctx, p, buildPath) {
  ctx.save();
  buildPath();
  ctx.fillStyle = p.color;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = p.color2;
  if (p.pattern === 1) {
    for (let x = -44; x < 44; x += 16) ctx.fillRect(x, -48, 8, 96);
  } else if (p.pattern === 2) {
    for (let y = -36; y < 40; y += 18) {
      for (let x = -36; x < 40; x += 18) { circle(ctx, x + ((y / 18) % 2) * 9, y, 5); ctx.fill(); }
    }
  }
  // Painted bands across the body.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < p.bands; i++) ctx.fillRect(-46, -6 + i * 13, 92, 6);
  ctx.restore();
  buildPath();
  ctx.stroke();
}

function emblem(ctx, p, x, y, r) {
  ctx.fillStyle = p.color2;
  ctx.strokeStyle = p.ink || '#22303c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (p.emblem === 0) { // star
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 ? r * 0.48 : r;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (p.emblem === 1) { // diamond
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y);
    ctx.closePath();
  } else if (p.emblem === 2) { // ring
    ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
  } else { // triangle
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8);
    ctx.closePath();
  }
  ctx.fill(); ctx.stroke();
}

function capTop(ctx, p, w, y) {
  ctx.fillStyle = p.color2;
  ctx.beginPath();
  if (p.cap === 0) { // pointed roof
    ctx.moveTo(-w, y); ctx.lineTo(0, y - 24); ctx.lineTo(w, y); ctx.closePath();
  } else if (p.cap === 1) { // flat slab
    ctx.rect(-w, y - 12, w * 2, 12);
  } else { // dome
    ctx.arc(0, y, w, Math.PI, 0); ctx.closePath();
  }
  ctx.fill(); ctx.stroke();
}

const DRAW = {
  stall(ctx, p) {
    patterned(ctx, p, () => ctx.rect(-34, -6, 68, 36));
    ctx.fillStyle = shade('#8d6e63', 0);
    ctx.fillRect(-30, 30, 8, 12); ctx.fillRect(22, 30, 8, 12);
    capTop(ctx, p, 42, -8);
    emblem(ctx, p, 0, 12, 11);
  },
  crate(ctx, p) {
    patterned(ctx, p, () => ctx.rect(-30, -24, 60, 54));
    ctx.beginPath();
    ctx.moveTo(-30, -24); ctx.lineTo(30, 30);
    ctx.moveTo(30, -24); ctx.lineTo(-30, 30);
    ctx.stroke();
    capTop(ctx, p, 30, -26);
  },
  basket(ctx, p) {
    patterned(ctx, p, () => {
      ctx.moveTo(-32, -10); ctx.lineTo(32, -10); ctx.lineTo(24, 30); ctx.lineTo(-24, 30); ctx.closePath();
    });
    ctx.beginPath();
    ctx.arc(0, -10, 26, Math.PI, 0);
    ctx.stroke();
    for (const dx of [-16, 0, 16]) { circle(ctx, dx, -16, 10); ctx.fillStyle = p.color2; ctx.fill(); ctx.stroke(); }
    emblem(ctx, p, 0, 10, 10);
  },
  sign(ctx, p) {
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(-4, 2, 8, 34);
    patterned(ctx, p, () => roundRect(ctx, -36, -34, 72, 40, 8));
    emblem(ctx, p, -18, -14, 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), 14, -13);
    capTop(ctx, p, 36, -36);
  },
  jar(ctx, p) {
    patterned(ctx, p, () => roundRect(ctx, -24, -22, 48, 52, 12));
    ctx.save();
    if (p.open) { ctx.translate(16, -34); ctx.rotate(0.5); }
    ctx.fillStyle = p.color2;
    roundRect(ctx, -20, -36, 40, 14, 5);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    emblem(ctx, p, 0, 6, 12);
  },
  umbrella(ctx, p) {
    ctx.strokeStyle = p.ink || '#22303c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(0, 34);
    ctx.arc(7, 34, 7, Math.PI, 0, true);
    ctx.stroke();
    if (p.open) {
      patterned(ctx, p, () => { ctx.arc(0, -4, 42, Math.PI, 0); ctx.closePath(); });
    } else {
      patterned(ctx, p, () => {
        ctx.moveTo(0, -46); ctx.lineTo(13, 2); ctx.lineTo(-13, 2); ctx.closePath();
      });
    }
    capTop(ctx, p, 10, p.open ? -44 : -46);
  },
  flag(ctx, p) {
    ctx.strokeStyle = p.ink || '#22303c';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-22, 36); ctx.lineTo(-22, -42); ctx.stroke();
    patterned(ctx, p, () => {
      ctx.moveTo(-22, -42); ctx.lineTo(34, -30); ctx.lineTo(-22, -14); ctx.closePath();
    });
    emblem(ctx, p, -4, -29, 8);
  },
  pot(ctx, p) {
    patterned(ctx, p, () => {
      ctx.moveTo(-26, -2); ctx.lineTo(26, -2); ctx.lineTo(18, 32); ctx.lineTo(-18, 32); ctx.closePath();
    });
    ctx.fillStyle = p.color2;
    ctx.fillRect(-30, -12, 60, 12); ctx.strokeRect(-30, -12, 60, 12);
    ctx.strokeStyle = '#2d6a4f';
    ctx.lineWidth = 4;
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath(); ctx.moveTo(dx, -12); ctx.lineTo(dx * 1.4, -30); ctx.stroke();
      circle(ctx, dx * 1.4, -36, 9);
      ctx.fillStyle = dx === 0 ? p.color : p.color2;
      ctx.fill(); ctx.stroke();
    }
  },
  bench(ctx, p) {
    patterned(ctx, p, () => ctx.rect(-38, -22, 76, 14));
    patterned(ctx, p, () => ctx.rect(-38, 2, 76, 12));
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-32, 14, 8, 22); ctx.fillRect(24, 14, 8, 22);
    ctx.fillRect(-32, -8, 8, 12); ctx.fillRect(24, -8, 8, 12);
    emblem(ctx, p, 0, -15, 8);
  },
  clock(ctx, p) {
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-4, 18, 8, 20);
    patterned(ctx, p, () => circle(ctx, 0, -8, 32));
    ctx.fillStyle = '#ffffff';
    circle(ctx, 0, -8, 24); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 4;
    const hour = (p.num % 12) * (Math.PI / 6) - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(Math.cos(hour) * 15, -8 + Math.sin(hour) * 15);
    ctx.moveTo(0, -8); ctx.lineTo(0, -26);
    ctx.stroke();
    capTop(ctx, p, 30, -38);
  },
  window(ctx, p) {
    patterned(ctx, p, () => ctx.rect(-30, -38, 60, 72));
    ctx.fillStyle = p.open ? '#fff9c4' : '#90caf9';
    ctx.fillRect(-20, -28, 40, 52);
    ctx.strokeRect(-20, -28, 40, 52);
    ctx.beginPath();
    ctx.moveTo(0, -28); ctx.lineTo(0, 24);
    ctx.moveTo(-20, -2); ctx.lineTo(20, -2);
    ctx.stroke();
    if (!p.open) {
      ctx.fillStyle = p.color2;
      ctx.fillRect(-30, -38, 12, 72); ctx.fillRect(18, -38, 12, 72);
      ctx.strokeRect(-30, -38, 12, 72); ctx.strokeRect(18, -38, 12, 72);
    }
    capTop(ctx, p, 36, -40);
  },
  balloon(ctx, p) {
    ctx.strokeStyle = 'rgba(34,48,60,0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(10, 26, 0, 40);
    ctx.stroke();
    patterned(ctx, p, () => ctx.ellipse(0, -18, 27, 32, 0, 0, Math.PI * 2));
    emblem(ctx, p, 0, -18, 11);
  },
  hat(ctx, p) {
    patterned(ctx, p, () => ctx.ellipse(0, 14, 40, 11, 0, 0, Math.PI * 2));
    patterned(ctx, p, () => {
      ctx.moveTo(-24, 12); ctx.quadraticCurveTo(-20, -30, 0, -32);
      ctx.quadraticCurveTo(20, -30, 24, 12); ctx.closePath();
    });
    ctx.fillStyle = p.color2;
    ctx.fillRect(-24, -2, 48, 10);
    emblem(ctx, p, 0, -18, 9);
  },
  tree(ctx, p) {
    ctx.fillStyle = '#795548';
    ctx.fillRect(-6, 6, 12, 30);
    ctx.strokeRect(-6, 6, 12, 30);
    patterned(ctx, p, () => circle(ctx, 0, -22, 34));
    circle(ctx, -26, -2, 22); ctx.fillStyle = p.color; ctx.fill(); ctx.stroke();
    circle(ctx, 26, -2, 22); ctx.fill(); ctx.stroke();
    for (const [dx, dy] of [[-14, -30], [12, -38], [18, -12], [-20, -8]]) {
      circle(ctx, dx, dy, 7);
      ctx.fillStyle = p.color2; ctx.fill(); ctx.stroke();
    }
    emblem(ctx, p, 0, -20, 10);
  },
  kite(ctx, p) {
    ctx.strokeStyle = 'rgba(34,48,60,0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.quadraticCurveTo(-16, 44, -4, 52);
    ctx.stroke();
    patterned(ctx, p, () => {
      ctx.moveTo(0, -44); ctx.lineTo(30, -8); ctx.lineTo(0, 32); ctx.lineTo(-30, -8); ctx.closePath();
    });
    ctx.beginPath();
    ctx.moveTo(0, -44); ctx.lineTo(0, 32);
    ctx.moveTo(-30, -8); ctx.lineTo(30, -8);
    ctx.stroke();
    emblem(ctx, p, 0, -10, 9);
  },
  ball(ctx, p) {
    patterned(ctx, p, () => circle(ctx, 0, 0, 32));
    ctx.beginPath();
    ctx.arc(0, 0, 32, -0.7, 0.7);
    ctx.arc(0, 0, 32, Math.PI - 0.7, Math.PI + 0.7);
    ctx.stroke();
    emblem(ctx, p, 0, 0, 12);
  },
  wheel(ctx, p) {
    ctx.lineWidth = 7;
    ctx.strokeStyle = p.color;
    circle(ctx, 0, 0, 30); ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = p.ink || '#22303c';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + (p.pattern * 0.3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
      ctx.stroke();
    }
    circle(ctx, 0, 0, 9);
    ctx.fillStyle = p.color2; ctx.fill(); ctx.stroke();
    emblem(ctx, p, 0, -30, 8);
  },
  cup(ctx, p) {
    patterned(ctx, p, () => {
      ctx.moveTo(-26, -24); ctx.lineTo(26, -24); ctx.lineTo(19, 30); ctx.lineTo(-19, 30); ctx.closePath();
    });
    ctx.beginPath();
    ctx.arc(30, 0, 13, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = p.open ? '#6f4e37' : p.color2;
    ctx.beginPath();
    ctx.ellipse(0, -24, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    emblem(ctx, p, 0, 4, 11);
  },
  bottle(ctx, p) {
    patterned(ctx, p, () => {
      ctx.moveTo(-9, -38); ctx.lineTo(9, -38); ctx.lineTo(9, -18);
      ctx.quadraticCurveTo(24, -8, 24, 8);
      ctx.lineTo(24, 30); ctx.lineTo(-24, 30); ctx.lineTo(-24, 8);
      ctx.quadraticCurveTo(-24, -8, -9, -18);
      ctx.closePath();
    });
    capTop(ctx, p, 11, -38);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(-24, 2, 48, 18);
    ctx.strokeRect(-24, 2, 48, 18);
    emblem(ctx, p, 0, 11, 9);
  },
  book(ctx, p) {
    patterned(ctx, p, () => roundRect(ctx, -26, -34, 52, 66, 5));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-18, -26, 36, 50);
    ctx.strokeRect(-18, -26, 36, 50);
    ctx.strokeStyle = 'rgba(34,48,60,0.5)';
    ctx.lineWidth = 2.5;
    for (let y = -14; y < 20; y += 10) {
      ctx.beginPath(); ctx.moveTo(-12, y); ctx.lineTo(12, y); ctx.stroke();
    }
    emblem(ctx, p, 0, -20, 8);
    capTop(ctx, p, 26, -36);
  },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
