// TWINPRINT painters: flat, bright, outlined vector objects. Every painter reads
// the same property set (color, second color, pattern, number, letter, count,
// lit, open, hat, hands, flip, shadow, ink) so any forger trick shows clearly.
import { colorHex } from './data.js';

const INK = '#26324a';
function shape(g, o, fn) {
  g.save();
  g.translate(o.x, o.y);
  if (o.rot) g.rotate(o.rot);
  g.scale(o.flip * o.s, o.s);
  g.lineWidth = (o.thick ? 6.5 : 2.4) / o.s;
  g.strokeStyle = INK;
  g.lineJoin = 'round';
  fn(g, o);
  g.restore();
}
function fill(g, c, path) { g.fillStyle = c; g.beginPath(); path(g); g.fill(); g.stroke(); }
function rect(g, x, y, w, h, c) { fill(g, c, () => g.rect(x, y, w, h)); }
function circ(g, x, y, r, c) { fill(g, c, () => g.arc(x, y, r, 0, Math.PI * 2)); }
function tri(g, x1, y1, x2, y2, x3, y3, c) {
  fill(g, c, () => { g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); });
}
function pattern(g, o, x, y, w, h) {
  if (!o.pat) return;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = 'rgba(255,255,255,0.85)';
  if (o.pat === 1) { for (let i = 0; i < o.count + 3; i++) g.fillRect(x + (w / (o.count + 3)) * i, y, w / (o.count + 3) / 2, h); }
  if (o.pat === 2) { for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + 6 + i * (w - 12) / 4, y + 6 + j * (h - 12) / 2, 3.4, 0, 7); g.fill(); } }
  if (o.pat === 3) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) g.fillRect(x + w / 4 * i, y + h / 3 * j, w / 4, h / 3); }
  g.restore();
}
function text(g, s, x, y, size, c = '#ffffff') {
  g.fillStyle = c; g.font = `900 ${size}px system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.strokeStyle = INK; g.lineWidth = 3; g.strokeText(s, x, y); g.fillText(s, x, y);
}

const PAINT = {
  house(g, o) {
    rect(g, -34, -72, 68, 72, colorHex(o.c2 === 9 ? o.c : 9));
    tri(g, -42, -72, 42, -72, 0, -108, colorHex(o.c));
    pattern(g, o, -34, -72, 68, 72);
    rect(g, -26, -58, 16, 16, o.lit ? '#ffe066' : '#bfe3ff');
    rect(g, 12, -58, 16, 16, o.lit ? '#bfe3ff' : '#ffe066');
    g.save(); if (o.open) { g.translate(-8, 0); g.transform(1, 0, -0.35, 1, 0, 0); }
    rect(g, -9, -34, 18, 34, colorHex(o.c)); g.restore();
    circ(g, 4, -17, 2.4, '#ffe066');
    text(g, String(o.n), 22, -26, 17);
  },
  stall(g, o) {
    rect(g, -36, -34, 72, 34, '#a9713f');
    rect(g, -36, -44, 72, 12, colorHex(o.c2));
    for (let i = 0; i < 4; i++) circ(g, -24 + i * 16, -50, 7, colorHex((o.c + i) % 9));
    rect(g, -40, -86, 6, 44, INK); rect(g, 34, -86, 6, 44, INK);
    fill(g, colorHex(o.c), () => { g.moveTo(-46, -84); g.lineTo(46, -84); g.lineTo(38, -62); g.lineTo(-38, -62); g.closePath(); });
    pattern(g, o, -46, -84, 92, 22);
    if (o.open) rect(g, 14, -34, 20, 34, '#5b3a1e');
    text(g, o.letter + o.n, 0, -16, 16);
  },
  sign(g, o) {
    rect(g, -3, -58, 6, 58, '#7a4a24');
    rect(g, -34, -96, 68, 42, colorHex(o.c));
    pattern(g, o, -34, -96, 68, 42);
    text(g, o.letter, -14, -75, 30);
    text(g, String(o.n), 16, -75, 30, '#ffe066');
  },
  tree(g, o) {
    rect(g, -5, -34, 10, 34, '#7a4a24');
    circ(g, 0, -66, 30, colorHex(o.c === 3 ? 3 : 3));
    circ(g, -24, -48, 20, '#35b85c'); circ(g, 24, -48, 20, '#35b85c');
    for (let i = 0; i < o.count + 2; i++) circ(g, -22 + (i * 37) % 46, -84 + (i * 23) % 40, 4.5, colorHex(o.c));
  },
  pine(g, o) {
    rect(g, -4, -22, 8, 22, '#7a4a24');
    tri(g, -30, -20, 30, -20, 0, -62, '#1e8a4c');
    tri(g, -24, -48, 24, -48, 0, -88, '#27a35a');
    tri(g, -17, -74, 17, -74, 0, -110, colorHex(o.c === 3 ? 4 : o.c));
    circ(g, 0, -112, 5, '#ffe066');
  },
  lamp(g, o) {
    rect(g, -3, -78, 6, 78, INK);
    rect(g, -14, -8, 28, 8, INK);
    circ(g, 0, -88, 13, o.lit ? '#ffe066' : '#eaf6ff');
    tri(g, -16, -98, 16, -98, 0, -114, colorHex(o.c));
  },
  crate(g, o) {
    for (let i = 0; i < o.count; i++) {
      const x = -30 + (i % 3) * 26, y = -24 - Math.floor(i / 3) * 24;
      rect(g, x, y, 24, 24, i % 2 ? '#c98a52' : colorHex(o.c));
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 24, y + 24); g.moveTo(x + 24, y); g.lineTo(x, y + 24); g.stroke();
    }
  },
  barrel(g, o) {
    fill(g, colorHex(o.c), () => { g.moveTo(-16, 0); g.quadraticCurveTo(-22, -26, -15, -50); g.lineTo(15, -50); g.quadraticCurveTo(22, -26, 16, 0); g.closePath(); });
    g.beginPath(); g.moveTo(-19, -14); g.lineTo(19, -14); g.moveTo(-20, -36); g.lineTo(20, -36); g.stroke();
    circ(g, 0, -50, 15, '#e8c493'); g.beginPath(); g.ellipse(0, -50, 15, 5, 0, 0, 7); g.stroke();
  },
  balloon(g, o) {
    for (let i = 0; i < o.count; i++) {
      const x = -24 + i * (48 / Math.max(1, o.count - 1 || 1)), y = -78 - (i % 2) * 16;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(x * 0.4, -40, x, y + 18); g.stroke();
      fill(g, colorHex((o.c + i * 2) % 9), () => g.ellipse(x, y, 15, 19, 0, 0, 7));
      pattern(g, { pat: o.pat, count: o.count }, x - 15, y - 19, 30, 38);
    }
    circ(g, 0, 0, 4, INK);
  },
  clock(g, o) {
    rect(g, -22, -96, 44, 96, colorHex(o.c2 === 9 ? o.c : 9));
    tri(g, -28, -96, 28, -96, 0, -126, colorHex(o.c));
    circ(g, 0, -72, 19, '#ffffff');
    const a = (o.hands / 12) * Math.PI * 2 - Math.PI / 2;
    g.beginPath(); g.moveTo(0, -72); g.lineTo(Math.cos(a) * 13, -72 + Math.sin(a) * 13);
    g.moveTo(0, -72); g.lineTo(Math.cos(a + 2.2) * 9, -72 + Math.sin(a + 2.2) * 9); g.stroke();
    rect(g, -8, -34, 16, 34, colorHex(o.c));
    text(g, String(o.n), 0, -44, 14);
  },
  flag(g, o) {
    rect(g, -2, -96, 5, 96, INK);
    const d = o.dir;
    fill(g, colorHex(o.c), () => { g.moveTo(3, -96); g.quadraticCurveTo(3 + 26 * d, -90, 3 + 44 * d, -82); g.quadraticCurveTo(3 + 26 * d, -76, 3, -68); g.closePath(); });
    circ(g, 3 + 20 * d, -82, 6, '#ffffff');
    circ(g, 0, -100, 5, '#ffe066');
  },
  boat(g, o) {
    fill(g, colorHex(o.c), () => { g.moveTo(-46, -22); g.lineTo(46, -22); g.lineTo(32, 2); g.lineTo(-32, 2); g.closePath(); });
    rect(g, -3, -96, 6, 74, '#7a4a24');
    tri(g, 4, -94, 4, -30, 40, -30, '#ffffff');
    tri(g, -4, -86, -4, -30, -32, -30, colorHex(o.c2));
    pattern(g, o, -46, -22, 92, 24);
    circ(g, -18, -12, 5, '#ffffff'); circ(g, 2, -12, 5, '#ffffff'); circ(g, 22, -12, 5, '#ffffff');
  },
  train(g, o) {
    rect(g, -52, -62, 104, 52, colorHex(o.c));
    pattern(g, o, -52, -62, 104, 52);
    for (let i = 0; i < 4; i++) rect(g, -44 + i * 25, -54, 17, 18, o.lit && i % 2 ? '#ffe066' : '#dff2ff');
    if (o.open) rect(g, 34, -40, 16, 30, '#26324a');
    circ(g, -34, -4, 9, INK); circ(g, 34, -4, 9, INK);
    text(g, String(o.n), 0, -22, 18, '#ffe066');
  },
  bus(g, o) {
    fill(g, colorHex(o.c), () => { g.roundRect(-54, -66, 108, 56, 12); });
    pattern(g, o, -54, -66, 108, 56);
    for (let i = 0; i < 4; i++) rect(g, -46 + i * 24, -58, 17, 18, o.lit && i === 1 ? '#ffe066' : '#dff2ff');
    if (o.open) rect(g, 38, -38, 14, 28, '#26324a');
    circ(g, -34, -6, 10, INK); circ(g, 34, -6, 10, INK);
    text(g, o.letter + o.n, -6, -22, 17, '#ffffff');
  },
  bench(g, o) {
    rect(g, -38, -34, 76, 8, colorHex(o.c));
    rect(g, -38, -52, 76, 8, colorHex(o.c));
    rect(g, -34, -26, 7, 26, INK); rect(g, 27, -26, 7, 26, INK);
    rect(g, -34, -52, 6, 20, INK); rect(g, 28, -52, 6, 20, INK);
  },
  umbrella(g, o) {
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -64); g.stroke();
    fill(g, colorHex(o.c), () => { g.arc(0, -62, 46, Math.PI, 0); g.closePath(); });
    pattern(g, o, -46, -108, 92, 46);
    for (let i = 0; i < o.count + 2; i++) circ(g, -40 + i * (80 / (o.count + 1)), -60, 5, colorHex(o.c2));
    circ(g, 0, -110, 5, '#ffe066');
  },
  kite(g, o) {
    const d = o.dir;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(14 * d, -44, 6 * d, -78); g.stroke();
    tri(g, 6 * d, -112, 6 * d - 26, -84, 6 * d, -56, colorHex(o.c));
    tri(g, 6 * d, -112, 6 * d + 26, -84, 6 * d, -56, colorHex(o.c2));
    pattern(g, o, 6 * d - 26, -112, 52, 56);
    for (let i = 0; i < 3; i++) tri(g, 2 * d, -52 + i * 14, 16 * d, -46 + i * 14, 2 * d, -40 + i * 14, colorHex((o.c + i) % 9));
  },
  cat(g, o) {
    fill(g, colorHex(o.c), () => g.ellipse(0, -16, 24, 15, 0, 0, 7));
    circ(g, 22, -30, 13, colorHex(o.c));
    tri(g, 13, -40, 17, -54, 23, -42, colorHex(o.c));
    tri(g, 24, -42, 31, -54, 33, -40, colorHex(o.c));
    g.beginPath(); g.moveTo(-22, -22); g.quadraticCurveTo(-40, -34, -34, -52); g.stroke();
    circ(g, 26, -32, 2.6, INK); circ(g, 17, -32, 2.6, INK);
    rect(g, -16, -6, 7, 8, colorHex(o.c)); rect(g, 10, -6, 7, 8, colorHex(o.c));
  },
  bird(g, o) {
    for (let i = 0; i < o.count; i++) {
      const x = -30 + i * 26, y = -52 - (i % 2) * 18, d = o.dir;
      fill(g, colorHex((o.c + i) % 9), () => g.ellipse(x, y, 15, 10, 0, 0, 7));
      circ(g, x + 13 * d, y - 7, 7, colorHex((o.c + i) % 9));
      tri(g, x + 19 * d, y - 7, x + 28 * d, y - 4, x + 19 * d, y - 2, '#f5b301');
      tri(g, x - 13 * d, y - 2, x - 26 * d, y - 10, x - 24 * d, y + 4, colorHex(o.c2));
      circ(g, x + 15 * d, y - 8, 2, INK);
    }
  },
  pot(g, o) {
    for (let i = 0; i < o.count; i++) {
      const x = -32 + i * (64 / Math.max(1, o.count - 1 || 1));
      tri(g, x - 11, -22, x + 11, -22, x + 7, 0, '#c65f33');
      tri(g, x - 11, -22, x + 11, -22, x - 7, 0, '#c65f33');
      circ(g, x, -34, 11, '#35b85c');
      for (let j = 0; j < 3; j++) circ(g, x - 7 + j * 7, -40 + (j % 2) * 8, 4.4, colorHex((o.c + j) % 9));
    }
  },
  bicycle(g, o) {
    circ(g, -26, -16, 16, 'rgba(0,0,0,0)'); circ(g, 28, -16, 16, 'rgba(0,0,0,0)');
    g.beginPath(); g.moveTo(-26, -16); g.lineTo(-4, -42); g.lineTo(24, -42); g.lineTo(28, -16);
    g.moveTo(-4, -42); g.lineTo(6, -16); g.lineTo(-26, -16); g.stroke();
    g.strokeStyle = colorHex(o.c); g.lineWidth = 5 / o.s;
    g.beginPath(); g.moveTo(-4, -42); g.lineTo(24, -42); g.lineTo(6, -16); g.closePath(); g.stroke();
    rect(g, -14, -50, 18, 6, INK);
    g.beginPath(); g.moveTo(24, -42); g.lineTo(30, -54); g.lineTo(38, -52); g.stroke();
    rect(g, 30, -44, 20, 14, '#c98a52');
  },
  fountain(g, o) {
    fill(g, '#bfe3ff', () => g.ellipse(0, -8, 48, 14, 0, 0, 7));
    rect(g, -6, -52, 12, 42, '#9fb2c4');
    fill(g, '#bfe3ff', () => g.ellipse(0, -52, 28, 9, 0, 0, 7));
    circ(g, 0, -68, 8, colorHex(o.c));
    g.strokeStyle = '#4db8e8'; g.lineWidth = 3.4 / o.s;
    for (const dx of [-30, -14, 14, 30]) { g.beginPath(); g.moveTo(0, -66); g.quadraticCurveTo(dx, -84, dx * 1.5, -16); g.stroke(); }
  },
  windmill(g, o) {
    tri(g, -24, 0, 24, 0, 12, -84, '#f3e5c3');
    tri(g, -24, 0, -12, -84, 12, -84, '#e8d5ae');
    rect(g, -8, -30, 16, 30, colorHex(o.c));
    for (let i = 0; i < 4; i++) {
      const a = o.hands * 0.5 + i * Math.PI / 2;
      g.save(); g.translate(0, -92); g.rotate(a);
      rect(g, -5, -52, 10, 52, colorHex(o.c2)); g.restore();
    }
    circ(g, 0, -92, 7, INK);
  },
  tent(g, o) {
    tri(g, -48, 0, 48, 0, 0, -78, colorHex(o.c));
    pattern(g, o, -48, -78, 96, 78);
    tri(g, -16, 0, 16, 0, 0, -46, o.open ? '#26324a' : colorHex(o.c2));
    rect(g, -2, -104, 4, 28, INK);
    tri(g, 2, -104, 30, -96, 2, -88, colorHex(o.c2));
  },
  person(g, o) {
    rect(g, -7, -34, 6, 34, '#3a4a6b'); rect(g, 3, -34, 6, 34, '#3a4a6b');
    fill(g, colorHex(o.c), () => g.roundRect(-13, -66, 26, 36, 8));
    g.beginPath(); g.moveTo(-12, -60); g.lineTo(-24, -38); g.moveTo(12, -60); g.lineTo(24, -44); g.stroke();
    circ(g, 0, -78, 12, '#f2c49b');
    const hats = ['#e23b3b', '#f5b301', '#2470c9', '#2fa84f'];
    if (o.hat === 0) { fill(g, hats[0], () => g.arc(0, -82, 13, Math.PI, 0)); rect(g, -17, -84, 34, 5, hats[0]); }
    if (o.hat === 1) { rect(g, -9, -104, 18, 20, hats[1]); rect(g, -16, -86, 32, 5, hats[1]); }
    if (o.hat === 2) { tri(g, -14, -84, 14, -84, 0, -112, hats[2]); }
    if (o.hat === 3) { fill(g, hats[3], () => g.arc(0, -80, 14, Math.PI, 0)); circ(g, 0, -96, 5, '#ffffff'); }
    circ(g, -4, -78, 2, INK); circ(g, 5, -78, 2, INK);
  },
};

export function drawObject(g, o) {
  if (o.gone) return;
  if (o.shadow) {
    g.save();
    g.fillStyle = 'rgba(38,50,74,0.28)';
    g.beginPath(); g.ellipse(o.x + 8 * o.s, o.y + 3, 34 * o.s, 7 * o.s, 0, 0, 7); g.fill();
    g.restore();
  }
  shape(g, o, PAINT[o.type] || PAINT.crate);
  if (o.dup) {
    const t = Object.assign({}, o, { x: o.x + 52 * o.s, dup: false });
    if (t.shadow) {
      g.save(); g.fillStyle = 'rgba(38,50,74,0.28)';
      g.beginPath(); g.ellipse(t.x + 8 * t.s, t.y + 3, 34 * t.s, 7 * t.s, 0, 0, 7); g.fill(); g.restore();
    }
    shape(g, t, PAINT[o.type] || PAINT.crate);
  }
}

// Scene backdrop: sky, sun, clouds, distant rooftops, ground bands. Same for
// both prints (the forger only bends objects), drawn per panel.
export function drawBackdrop(g, scene, w, h, seed) {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, scene.sky[0]); grad.addColorStop(0.62, scene.sky[1]);
  grad.addColorStop(0.63, scene.ground); grad.addColorStop(1, scene.band);
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  circ(g, w - 62, 52, 26, '#ffd93b');
  g.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [cx, cy, s] of [[90, 46, 1], [250, 32, 0.8], [420, 54, 1.1], [520, 30, 0.7]]) {
    g.beginPath();
    g.ellipse(cx, cy, 34 * s, 13 * s, 0, 0, 7);
    g.ellipse(cx + 24 * s, cy + 4, 24 * s, 10 * s, 0, 0, 7);
    g.ellipse(cx - 26 * s, cy + 5, 22 * s, 9 * s, 0, 0, 7);
    g.fill();
  }
  // distant rooftop skyline
  let x = -10;
  const rngState = { a: seed * 7919 + 13 };
  const rnd = () => { rngState.a = (rngState.a * 1103515245 + 12345) & 0x7fffffff; return rngState.a / 0x7fffffff; };
  while (x < w) {
    const bw = 52 + rnd() * 46, bh = 66 + rnd() * 58;
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect(x, h * 0.63 - bh, bw, bh);
    g.fillStyle = 'rgba(38,50,74,0.18)';
    g.beginPath(); g.moveTo(x - 3, h * 0.63 - bh); g.lineTo(x + bw / 2, h * 0.63 - bh - 18); g.lineTo(x + bw + 3, h * 0.63 - bh); g.closePath(); g.fill();
    x += bw + 6;
  }
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(0, h * 0.63, w, 5);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = 'rgba(38,50,74,0.12)';
    g.beginPath(); g.ellipse(40 + i * 66, h - 26 - (i % 3) * 22, 26, 5, 0, 0, 7); g.fill();
  }
}
