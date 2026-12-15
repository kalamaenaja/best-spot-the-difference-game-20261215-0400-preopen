// TWINPRINT — spot the difference where the forger is still in the room.
// He changed the second picture; the NEXT / THEN strip writes his intent
// chain in words, and the counter says how many of his changes remain.
// 12 daylight scenes x 20 tricks x 3 difficulties = 720 rounds, dealt
// deterministically from a seed. First screen is already the game.

import { COUNT_LINE, DIFFICULTIES, SCENES, TRICKS, makeRng, shuffled } from './data.js';
import { PANEL_H, PANEL_W, paintProp, paintScene, shade } from './paint.js';

const W = 1280;
const H = 800;
const PANEL_Y = 118;
const LEFT_X = 24;
const RIGHT_X = 656;
const INK = '#22303c';
const TEAL = '#0b5563';
const CORAL = '#ff5d47';
const CREAM = '#fff3d6';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const BASE_SEED = Number(params.get('seed') || 1) || 1;
const AUTOTEST = params.has('autotest');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = {
  screen: 'play',
  difficulty: 1,
  round: 0,
  original: [],
  forged: [],
  diffs: [],
  mistakes: 0,
  hints: 0,
  score: 0,
  timeLeft: 0,
  elapsed: 0,
  roundState: 'playing', // playing | cleared | escaped
  ledger: [],
  recorded: false,
  flashes: [],
  hintIndex: -1,
  hintUntil: 0,
  cursor: { x: 300, y: 300 },
  buttons: [],
  lastTime: performance.now(),
  message: '',
};

window.addEventListener('error', (event) => {
  statusEl.textContent = `ERROR ${event.message}`;
  document.title = `TWINPRINT ERROR ${event.message}`;
});

// ---------- round generation ----------

function dealRound(roundIndex) {
  const scene = SCENES[roundIndex % SCENES.length];
  const diff = DIFFICULTIES[state.difficulty];
  const rng = makeRng(BASE_SEED * 100003 + roundIndex * 977 + state.difficulty * 131);
  const types = shuffled(
    Array.from({ length: 24 }, (_, i) => scene.props[i % scene.props.length]), rng);
  const rows = [
    { y: 168, s: 0.78 }, { y: 258, s: 0.92 }, { y: 356, s: 1.04 }, { y: 452, s: 1.16 },
  ];
  const props = [];
  let n = 0;
  for (const row of rows) {
    for (let col = 0; col < 6; col++) {
      const color = scene.palette[Math.floor(rng() * scene.palette.length)];
      let color2 = scene.palette[Math.floor(rng() * scene.palette.length)];
      if (color2 === color) color2 = scene.palette[(scene.palette.indexOf(color) + 2) % scene.palette.length];
      props.push({
        type: types[n],
        x: 58 + col * 97 + (rng() * 30 - 15),
        y: row.y + (rng() * 22 - 11),
        s: row.s * (0.92 + rng() * 0.16),
        color, color2,
        num: Math.floor(rng() * 10),
        pattern: Math.floor(rng() * 3),
        bands: Math.floor(rng() * 3),
        cap: Math.floor(rng() * 3),
        emblem: Math.floor(rng() * 4),
        open: rng() < 0.5,
        flip: false, rot: 0, visible: true, alpha: 1, sprout: false, touched: false,
      });
      n++;
    }
  }
  const forged = props.map((p) => ({ ...p }));
  // Pick well-spread props for the forger to touch, one distinct trick each.
  const order = shuffled(props.map((_, i) => i), rng);
  const chosen = [];
  for (const i of order) {
    if (chosen.length >= diff.diffs) break;
    if (chosen.every((j) => Math.hypot(props[i].x - props[j].x, props[i].y - props[j].y) > 108)) {
      chosen.push(i);
    }
  }
  for (const i of order) {
    if (chosen.length >= diff.diffs) break;
    if (!chosen.includes(i)) chosen.push(i);
  }
  const tricks = shuffled(TRICKS, rng).slice(0, chosen.length);
  // Apply the place-swap last so its partner is never another changed prop.
  const jobs = chosen.map((propIndex, k) => ({ propIndex, trick: tricks[k] }));
  jobs.sort((a, b) => (a.trick.id === 'swapplace' ? 1 : 0) - (b.trick.id === 'swapplace' ? 1 : 0));
  for (const job of jobs) forged[job.propIndex].touched = true;
  const extras = [];
  state.diffs = jobs.map((job) => {
    const targets = job.trick.apply(forged[job.propIndex], rng, scene, extras, forged);
    return { trick: job.trick, targets, found: false, type: props[job.propIndex].type };
  });
  state.original = props;
  state.forged = [...forged, ...extras];
  state.mistakes = 0;
  state.elapsed = 0;
  state.timeLeft = diff.seconds;
  state.roundState = 'playing';
  state.recorded = false;
  state.flashes = [];
  state.hintIndex = -1;
  state.message = '';
}

function foundCount() {
  return state.diffs.filter((d) => d.found).length;
}

function startCampaign() {
  state.round = 0;
  state.score = 0;
  state.hints = 0;
  state.ledger = [];
  state.screen = 'play';
  dealRound(0);
}

function recordRound() {
  if (state.recorded) return;
  state.recorded = true;
  state.ledger.push({
    scene: SCENES[state.round % SCENES.length].name,
    found: foundCount(),
    total: state.diffs.length,
    time: Math.round(state.elapsed),
    mistakes: state.mistakes,
    score: state.roundScore || 0,
  });
}

function advance() {
  recordRound();
  if (state.round >= SCENES.length - 1) {
    state.screen = 'end';
    return;
  }
  state.round++;
  state.roundScore = 0;
  dealRound(state.round);
}

function grade() {
  const found = state.ledger.reduce((a, r) => a + r.found, 0);
  const total = state.ledger.reduce((a, r) => a + r.total, 0) || 1;
  const mistakes = state.ledger.reduce((a, r) => a + r.mistakes, 0);
  const completion = found / total;
  if (completion >= 1 && mistakes <= 8) return 'S';
  if (completion >= 0.92) return 'A';
  if (completion >= 0.78) return 'B';
  if (completion >= 0.58) return 'C';
  return 'D';
}

// ---------- play ----------

let audio = null;
function beep(freq, dur = 0.09, type = 'sine') {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch { /* sound is decoration; silence is fine */ }
}

function clickPanel(localX, localY, side) {
  if (state.screen !== 'play' || state.roundState !== 'playing') return;
  const hit = state.diffs.find((d) => !d.found &&
    d.targets.some((t) => Math.hypot(t.x - localX, t.y - localY) < 46));
  if (hit) {
    hit.found = true;
    const gained = 100 + Math.round(state.timeLeft);
    state.score += gained;
    state.roundScore = (state.roundScore || 0) + gained;
    beep(880);
    setTimeout(() => beep(1320), 70);
    if (foundCount() === state.diffs.length) {
      state.roundState = 'cleared';
      const bonus = Math.round(state.timeLeft) * 5;
      state.score += bonus;
      state.roundScore += bonus;
      beep(660); setTimeout(() => beep(990), 110); setTimeout(() => beep(1480), 220);
    }
  } else {
    state.mistakes++;
    state.score = Math.max(0, state.score - 25);
    state.timeLeft = Math.max(0, state.timeLeft - 3);
    state.flashes.push({ x: localX, y: localY, side, until: performance.now() + 650 });
    beep(180, 0.14, 'square');
    if (state.timeLeft <= 0) escape();
  }
  updateStatus();
}

function escape() {
  if (state.roundState !== 'playing') return;
  state.roundState = 'escaped';
  beep(320, 0.25, 'triangle');
  updateStatus();
}

function useHint() {
  if (state.screen !== 'play' || state.roundState !== 'playing') return;
  const idx = state.diffs.findIndex((d) => !d.found);
  if (idx < 0) return;
  state.hintIndex = idx;
  state.hintUntil = performance.now() + 1400;
  state.hints++;
  state.score = Math.max(0, state.score - 50);
  beep(1180, 0.07);
}

function updateStatus() {
  const remain = state.diffs.length - foundCount();
  statusEl.textContent =
    `${SCENES[state.round % SCENES.length].name}: ${foundCount()} of ${state.diffs.length} found, ${remain} remain, score ${state.score}`;
}

// ---------- drawing helpers ----------

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(str, x, y, size, colour, align = 'left', weight = 900) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function button(x, y, w, h, label, action, fill = CORAL, colour = '#ffffff', size = 19) {
  rr(x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, size, colour, 'center');
  state.buttons.push({ x, y, w, h, action });
}

function footer() {
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, H - 52, W, 52);
  text(`${COUNT_LINE} · 12-ROUND CAMPAIGN · GRADE AT THE END`,
    W / 2, H - 26, 21, '#ffffff', 'center');
}

function header() {
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, 0, W, 58);
  text('TWINPRINT', 24, 30, 34, '#ffd60a');
  text('the forger is still in the room', 238, 32, 19, '#cdeef2', 'left', 700);
  if (state.screen === 'play') {
    button(646, 10, 118, 38, 'ATLAS [A]', () => { state.screen = 'atlas'; }, '#118ab2');
    button(774, 10, 128, 38, 'CODEX [C]', () => { state.screen = 'codex'; }, '#118ab2');
    button(912, 10, 118, 38, 'HINT [H]', useHint, '#ffb703', INK);
  } else {
    button(912, 10, 118, 38, 'BACK [Esc]', () => { state.screen = state.ledger.length >= 12 ? 'end' : 'play'; }, '#ffb703', INK);
  }
  text(`SCORE ${state.score}`, 1256, 30, 26, '#ffffff', 'right');
}

// ---------- play screen ----------

function drawPanel(x, props, label, side) {
  const scene = SCENES[state.round % SCENES.length];
  ctx.save();
  rr(x, PANEL_Y, PANEL_W, PANEL_H, 18);
  ctx.clip();
  ctx.translate(x, PANEL_Y);
  paintScene(ctx, scene, state.round, props);
  const now = performance.now();
  for (const diff of state.diffs) {
    for (const t of diff.targets) {
      if (diff.found) {
        ctx.strokeStyle = '#06d6a0';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(t.x, t.y, 40, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(t.x, t.y, 46, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#06d6a0';
        ctx.beginPath(); ctx.arc(t.x + 34, t.y - 34, 14, 0, Math.PI * 2); ctx.fill();
        text('✓', t.x + 34, t.y - 33, 18, '#ffffff', 'center');
      } else if (state.roundState === 'escaped') {
        ctx.strokeStyle = CORAL;
        ctx.lineWidth = 5;
        ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.arc(t.x, t.y, 40, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  if (state.hintIndex >= 0 && now < state.hintUntil) {
    const diff = state.diffs[state.hintIndex];
    if (diff && !diff.found) {
      const pulse = 44 + Math.sin(now / 90) * 8;
      ctx.strokeStyle = '#ffd60a';
      ctx.lineWidth = 7;
      for (const t of diff.targets) {
        ctx.beginPath(); ctx.arc(t.x, t.y, pulse, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
  for (const flash of state.flashes) {
    if (flash.side !== side || now > flash.until) continue;
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(flash.x - 18, flash.y - 18); ctx.lineTo(flash.x + 18, flash.y + 18);
    ctx.moveTo(flash.x + 18, flash.y - 18); ctx.lineTo(flash.x - 18, flash.y + 18);
    ctx.stroke();
  }
  if (side === 'right' && state.roundState === 'playing') {
    ctx.strokeStyle = 'rgba(34,48,60,0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(state.cursor.x, state.cursor.y, 20, 0, Math.PI * 2);
    ctx.moveTo(state.cursor.x - 28, state.cursor.y); ctx.lineTo(state.cursor.x - 12, state.cursor.y);
    ctx.moveTo(state.cursor.x + 12, state.cursor.y); ctx.lineTo(state.cursor.x + 28, state.cursor.y);
    ctx.moveTo(state.cursor.x, state.cursor.y - 28); ctx.lineTo(state.cursor.x, state.cursor.y - 12);
    ctx.moveTo(state.cursor.x, state.cursor.y + 12); ctx.lineTo(state.cursor.x, state.cursor.y + 28);
    ctx.stroke();
  }
  ctx.restore();
  rr(x, PANEL_Y, PANEL_W, PANEL_H, 18);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  rr(x + 14, PANEL_Y + 12, label === 'ORIGINAL' ? 148 : 176, 36, 10);
  ctx.fillStyle = label === 'ORIGINAL' ? '#06d6a0' : CORAL;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(label, x + 14 + (label === 'ORIGINAL' ? 74 : 88), PANEL_Y + 31, 20, '#ffffff', 'center');
}

function drawForgerBadge() {
  const cx = W / 2;
  const cy = PANEL_Y + PANEL_H / 2;
  ctx.fillStyle = '#ffd60a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Face, mask, flat cap: he is watching you compare his work.
  ctx.fillStyle = '#ffcf9f';
  ctx.beginPath(); ctx.arc(cx, cy + 4, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(cx - 21, cy - 4, 42, 11);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx - 9, cy + 1, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 9, cy + 1, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = TEAL;
  ctx.beginPath(); ctx.arc(cx, cy - 14, 23, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillRect(cx - 27, cy - 16, 54, 7);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy + 13, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  rr(cx - 30, cy + 42, 60, 24, 8);
  ctx.fillStyle = CORAL;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text('HE DID IT', cx, cy + 55, 13, '#ffffff', 'center');
}

function drawPlay() {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, H);
  header();
  const scene = SCENES[state.round % SCENES.length];
  const diff = DIFFICULTIES[state.difficulty];
  const found = foundCount();
  const remain = state.diffs.length - found;
  text(`${found} OF ${state.diffs.length} FOUND · ${remain} REMAIN`, 24, 88, 40, INK);
  text(`ROUND ${state.round + 1}/12 · ${scene.name.toUpperCase()} · ${diff.name}`,
    1256, 76, 20, TEAL, 'right');
  // Escape timer.
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  const urgent = secs <= 20 && state.roundState === 'playing';
  rr(946, 88, 310, 26, 13);
  ctx.fillStyle = '#e9e2cf';
  ctx.fill();
  const frac = Math.max(0, state.timeLeft / diff.seconds);
  rr(946, 88, Math.max(26, 310 * frac), 26, 13);
  ctx.fillStyle = urgent ? '#e63946' : CORAL;
  ctx.fill();
  text(state.roundState === 'playing' ? `HE SLIPS OUT IN ${secs}s` : 'THE DOOR IS SHUT',
    1101, 102, 17, INK, 'center');
  drawPanel(LEFT_X, state.original, 'ORIGINAL', 'left');
  drawPanel(RIGHT_X, state.forged, 'FORGED COPY', 'right');
  drawForgerBadge();
  // NEXT / THEN intent strip: his plan, in words.
  rr(24, 650, W - 48, 58, 14);
  ctx.fillStyle = '#14213d';
  ctx.fill();
  const unfound = state.diffs.filter((d) => !d.found);
  let strip;
  if (state.roundState === 'cleared') {
    strip = 'CAUGHT IN THE ACT — every change circled. He is already eyeing the next scene.';
  } else if (state.roundState === 'escaped') {
    strip = `HE SLIPPED OUT — ${remain} change${remain === 1 ? '' : 's'} circled in red. Study them, then chase him.`;
  } else if (unfound.length === 1) {
    strip = `LAST ONE: ${unfound[0].trick.say} — find it before he slips out!`;
  } else {
    strip = `NEXT: ${unfound[0].trick.say}  ·  THEN: ${unfound[1].trick.say} — catch both!`;
  }
  text(strip, W / 2, 680, 22, '#ffd60a', 'center', 800);
  text('Click either picture · H hint (−50) · A atlas · C codex · 1/2/3 difficulty · arrows + Enter · R restart campaign',
    W / 2, 726, 17, '#5b6b76', 'center', 700);
  footer();
  if (state.roundState !== 'playing') {
    const cleared = state.roundState === 'cleared';
    rr(W / 2 - 330, 330, 660, 128, 20);
    ctx.fillStyle = cleared ? '#06d6a0' : CORAL;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    text(cleared ? 'SCENE CLEAN — FORGER CORNERED!' : 'HE SLIPPED OUT THE BACK!',
      W / 2, 372, 34, '#ffffff', 'center');
    text(cleared
      ? `${state.diffs.length}/${state.diffs.length} found · ${state.mistakes} wrong clicks · +${state.roundScore || 0}`
      : `${found}/${state.diffs.length} found · ${remain} unseen, circled in red`,
      W / 2, 408, 21, '#ffffff', 'center', 800);
    button(W / 2 - 150, 470, 300, 54,
      state.round >= 11 ? 'SEE THE LEDGER →' : 'CHASE HIM → [N]', advance, '#ffd60a', INK, 22);
  }
}

// ---------- atlas ----------

function drawAtlas() {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, H);
  header();
  text('THE TWINPRINT ATLAS', 24, 102, 46, INK);
  text('one forger, twelve daylight scenes, nowhere to hide', 26, 140, 21, TEAL, 'left', 700);
  const stats = [
    ['12', 'DAYLIGHT SCENES'], ['720', 'ROUNDS'], ['20', 'FORGER TRICKS'], ['3', 'DIFFICULTIES'],
  ];
  stats.forEach(([num, label], i) => {
    const x = 24 + i * 312;
    rr(x, 164, 296, 168, 18);
    ctx.fillStyle = ['#118ab2', CORAL, '#ffb703', '#06d6a0'][i];
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
    text(num, x + 148, 232, 104, '#ffffff', 'center');
    text(label, x + 148, 304, 24, '#ffffff', 'center');
  });
  SCENES.forEach((scene, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 24 + col * 624;
    const y = 356 + row * 56;
    rr(x, y, 608, 48, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,48,60,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(`${i + 1}. ${scene.name}`, x + 16, y + 25, 22, INK);
    scene.palette.forEach((c, k) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + 296 + k * 26, y + 24, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(34,48,60,0.4)';
      ctx.stroke();
    });
    text(scene.props.slice(0, 3).join(' · '), x + 592, y + 25, 16, '#5b6b76', 'right', 700);
  });
  footer();
}

// ---------- codex ----------

function sampleProp(type, seed) {
  const rng = makeRng(seed);
  const palette = SCENES[seed % SCENES.length].palette;
  return {
    type, x: 0, y: 0, s: 0.62,
    color: palette[0], color2: palette[3],
    num: 3 + Math.floor(rng() * 5), pattern: seed % 3, bands: 1,
    cap: seed % 3, emblem: seed % 4, open: true,
    flip: false, rot: 0, visible: true, alpha: 1, sprout: false, touched: true,
  };
}

function drawCodex() {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, H);
  header();
  text("THE FORGER'S CODEX — 20 TRICKS", 24, 100, 42, INK);
  text('every change he can make, before → after. Learn his handwriting.',
    26, 136, 20, TEAL, 'left', 700);
  const types = ['stall', 'sign', 'tree', 'crate', 'umbrella', 'clock', 'balloon', 'crate',
    'window', 'flag', 'window', 'hat', 'kite', 'cup', 'bottle', 'book', 'bench', 'basket',
    'wheel', 'ball'];
  TRICKS.forEach((trick, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 24 + col * 250;
    const y = 158 + row * 140;
    rr(x, y, 234, 128, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,48,60,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(`${i + 1}. ${trick.name}`, x + 14, y + 22, 19, CORAL);
    const before = sampleProp(types[i], i * 7 + 3);
    before.x = x + 58; before.y = y + 78;
    const after = { ...before, x: x + 172, y: y + 78 };
    const extras = [];
    const partner = { ...sampleProp('crate', i + 40), x: x + 172, y: y + 78, visible: true, touched: false };
    trick.apply(after, makeRng(i * 13 + 5), SCENES[i % SCENES.length], extras, [after, partner]);
    // Tricks clamp to panel coordinates; pin the demo prop back into its card,
    // keeping only the offset that is the point of the trick.
    after.x = x + 172 + (trick.id === 'shift' ? 34 : 0);
    after.y = y + 78 - (trick.id === 'lift' ? 30 : 0);
    paintProp(ctx, before);
    for (const extra of extras) {
      extra.x = x + 138;
      extra.y = y + 88;
      extra.s = 0.5;
      paintProp(ctx, extra);
      after.x = x + 198;
    }
    if (trick.id === 'swapplace') {
      partner.x = x + 172;
      partner.y = y + 78;
      paintProp(ctx, partner);
    } else if (after.visible) paintProp(ctx, after);
    else text('✕ GONE', x + 172, y + 78, 20, '#e63946', 'center');
    text('→', x + 117, y + 78, 26, TEAL, 'center');
  });
  footer();
}

// ---------- end ledger ----------

function drawEnd() {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, H);
  header();
  text('CASE LEDGER — THE FORGER, GRADED', 24, 102, 44, INK);
  const found = state.ledger.reduce((a, r) => a + r.found, 0);
  const total = state.ledger.reduce((a, r) => a + r.total, 0);
  const mistakes = state.ledger.reduce((a, r) => a + r.mistakes, 0);
  const time = state.ledger.reduce((a, r) => a + r.time, 0);
  text(`${found} of ${total} changes caught · ${mistakes} wrong clicks · ${state.hints} hints · ${time}s on his trail`,
    26, 140, 21, TEAL, 'left', 700);
  // Table.
  const tx = 24;
  const ty = 168;
  rr(tx, ty, 820, 520, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  const cols = [tx + 22, tx + 430, tx + 540, tx + 650, tx + 798];
  text('SCENE', cols[0], ty + 30, 18, '#5b6b76');
  text('FOUND', cols[1], ty + 30, 18, '#5b6b76', 'center');
  text('TIME', cols[2], ty + 30, 18, '#5b6b76', 'center');
  text('WRONG', cols[3], ty + 30, 18, '#5b6b76', 'center');
  text('SCORE', cols[4], ty + 30, 18, '#5b6b76', 'right');
  state.ledger.forEach((row, i) => {
    const y = ty + 68 + i * 37;
    if (i % 2 === 0) {
      ctx.fillStyle = '#fff8e6';
      ctx.fillRect(tx + 8, y - 17, 804, 34);
    }
    text(`${i + 1}. ${row.scene}`, cols[0], y, 21, INK, 'left', 800);
    text(`${row.found}/${row.total}`, cols[1], y, 21, row.found === row.total ? '#06a87c' : CORAL, 'center');
    text(`${row.time}s`, cols[2], y, 21, INK, 'center', 700);
    text(String(row.mistakes), cols[3], y, 21, INK, 'center', 700);
    text(String(row.score), cols[4], y, 21, INK, 'right');
  });
  // Grade stamp.
  const g = grade();
  rr(880, 168, 376, 330, 20);
  ctx.fillStyle = '#14213d';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  text('GRADE', 1068, 216, 30, '#ffd60a', 'center');
  text(g, 1068, 348, 190, '#ffffff', 'center');
  const verdict = {
    S: 'CAUGHT RED-HANDED. Case closed.',
    A: 'Cornered. He barely slipped a stitch.',
    B: 'Tracked and tagged. He limps away.',
    C: 'Half his tricks still walk free.',
    D: 'He framed the copy and left smiling.',
  }[g];
  text(verdict, 1068, 462, 20, '#cdeef2', 'center', 800);
  button(880, 522, 376, 62, 'PLAY AGAIN [R]', startCampaign, CORAL, '#ffffff', 24);
  button(880, 600, 376, 52, 'ATLAS [A]', () => { state.screen = 'atlas'; }, '#118ab2', '#ffffff', 21);
  text(`TOTAL SCORE ${state.score}`, 1068, 692, 28, INK, 'center');
  footer();
}

// ---------- input ----------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  for (const b of [...state.buttons].reverse()) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      b.action();
      updateStatus();
      return;
    }
  }
  if (state.screen !== 'play') return;
  if (p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H) {
    if (p.x >= LEFT_X && p.x <= LEFT_X + PANEL_W) clickPanel(p.x - LEFT_X, p.y - PANEL_Y, 'left');
    else if (p.x >= RIGHT_X && p.x <= RIGHT_X + PANEL_W) {
      state.cursor = { x: p.x - RIGHT_X, y: p.y - PANEL_Y };
      clickPanel(p.x - RIGHT_X, p.y - PANEL_Y, 'right');
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'a') state.screen = state.screen === 'atlas' ? 'play' : 'atlas';
  else if (key === 'c') state.screen = state.screen === 'codex' ? 'play' : 'codex';
  else if (key === 'escape') state.screen = state.ledger.length >= 12 ? 'end' : 'play';
  else if (key === 'h') useHint();
  else if (key === 'r') startCampaign();
  else if (key === 'n' || key === ' ') {
    if (state.screen === 'play' && state.roundState !== 'playing') advance();
    event.preventDefault();
  } else if (['1', '2', '3'].includes(key)) {
    state.difficulty = Number(key) - 1;
    startCampaign();
  } else if (key.startsWith('arrow')) {
    const step = event.shiftKey ? 42 : 16;
    if (key === 'arrowleft') state.cursor.x = Math.max(10, state.cursor.x - step);
    if (key === 'arrowright') state.cursor.x = Math.min(PANEL_W - 10, state.cursor.x + step);
    if (key === 'arrowup') state.cursor.y = Math.max(10, state.cursor.y - step);
    if (key === 'arrowdown') state.cursor.y = Math.min(PANEL_H - 10, state.cursor.y + step);
    event.preventDefault();
  } else if (key === 'enter') {
    clickPanel(state.cursor.x, state.cursor.y, 'right');
  }
  updateStatus();
});

// ---------- boot, shots, autotest ----------

function fabricateLedger() {
  const rng = makeRng(BASE_SEED * 31 + 7);
  state.ledger = SCENES.map((scene, i) => {
    const total = DIFFICULTIES[state.difficulty].diffs;
    const found = i === 7 ? total - 1 : total;
    const time = 24 + Math.floor(rng() * 34);
    const mistakes = Math.floor(rng() * 3);
    return {
      scene: scene.name, found, total, time, mistakes,
      score: found * 140 + Math.floor(rng() * 300),
    };
  });
  state.score = state.ledger.reduce((a, r) => a + r.score, 0);
  state.hints = 2;
}

function boot() {
  startCampaign();
  if (SHOT === 'play') {
    state.diffs.slice(0, 4).forEach((d) => { d.found = true; });
    state.score = 4 * 174;
    state.timeLeft = 74;
    state.elapsed = 21;
  } else if (SHOT === 'atlas') {
    state.screen = 'atlas';
  } else if (SHOT === 'codex') {
    state.screen = 'codex';
  } else if (SHOT === 'end') {
    fabricateLedger();
    state.screen = 'end';
  }
  updateStatus();
  if (AUTOTEST) runAutotest();
}

function runAutotest() {
  startCampaign();
  clickPanel(8, 8, 'left'); // one deliberate wrong click
  let rounds = 0;
  while (state.screen === 'play' && rounds < 20) {
    for (const diff of state.diffs) {
      if (!diff.found) clickPanel(diff.targets[0].x, diff.targets[0].y, 'right');
    }
    if (state.roundState !== 'cleared') break;
    rounds++;
    advance();
  }
  const result = `AUTOTEST ${state.screen === 'end' ? 'PASS' : 'FAIL'} rounds=${rounds} ` +
    `grade=${grade()} score=${state.score} ledger=${state.ledger.length}`;
  statusEl.textContent = result;
  document.title = result;
  window.TWINPRINT_AUTOTEST = result;
}

window.TWINPRINT = { state, clickPanel, advance, startCampaign, grade };

function frame(now) {
  const dt = Math.min(0.05, (now - state.lastTime) / 1000);
  state.lastTime = now;
  if (!SHOT && !AUTOTEST && state.screen === 'play' && state.roundState === 'playing') {
    state.elapsed += dt;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      escape();
    }
  }
  state.buttons = [];
  if (state.screen === 'atlas') drawAtlas();
  else if (state.screen === 'codex') drawCodex();
  else if (state.screen === 'end') drawEnd();
  else drawPlay();
  requestAnimationFrame(frame);
}

boot();
requestAnimationFrame(frame);
