// TWINPRINT — the forger is still in the room: he altered the second print.
// Spot-the-difference where every difference is a named trick by a named enemy:
// the NEXT/THEN strip writes his chain in words, the counter and his escape
// timer never leave the screen, and 12 scenes x 20 tricks x 3 difficulties
// make 720 round combinations. Canvas, offline, keyboard + mouse.
import { SCENES, TRICKS, DIFFS, mulberry, pick, irange, objName } from './data.js';
import { drawObject, drawBackdrop } from './paint.js';

const W = 1280, H = 800;
const PANEL = { y: 72, w: 596, h: 464, lx: 24, rx: 660 };
const INK = '#26324a', PAPER = '#fff8ea', RED = '#d92b2b', GREEN = '#1e9e57', AMBER = '#f5b301';
const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const FOOTER = '720 ROUND COMBINATIONS  ·  12 SCENES  ·  20 FORGER TRICKS  ·  3 DIFFICULTIES  ·  7–12 MARKS A PRINT';
const MECH = 'the forger is still in the room — he altered the second print';

const S = {
  screen: 'title', seed: 1, diff: 1, sceneIdx: 0, score: 0, ledger: [],
  round: null, msg: '', msgUntil: 0, wrongMark: null, hintRing: null,
  bonus: { time: 0, double: false, hint: false }, buttons: [], lastTs: 0,
  cleared: new Set(), totalWrong: 0, totalHints: 0, audio: null,
};

// ---------- round generation ----------
function genRound(seed, sceneIdx, diffIdx, forceDiffs = 0) {
  const scene = SCENES[sceneIdx];
  const rng = mulberry(seed * 100003 + sceneIdx * 7717 + diffIdx * 131);
  const objects = scene.build(rng);
  const want = forceDiffs || Math.max(5, Math.min(12,
    7 + Math.floor(sceneIdx / 2) + DIFFS[diffIdx].diffs));
  const order = objects.map((_, i) => i).sort(() => rng() - 0.5);
  const trickOrder = [...TRICKS].sort(() => rng() - 0.5);
  const usedTricks = new Set();
  const diffs = [];
  for (const oi of order) {
    if (diffs.length >= want) break;
    const o = objects[oi];
    const applicable = trickOrder.filter((t) => !t.ok || t.ok.includes(o.type));
    const trick = applicable.find((t) => !usedTricks.has(t.id)) || applicable[0];
    if (!trick) continue;
    usedTricks.add(trick.id);
    diffs.push({ oi, trick, name: objName(o), found: false,
      x: o.x + (trick.id === 'add' ? 26 : 0), y: o.y - 42 * o.s });
  }
  const altered = objects.map((o) => Object.assign({}, o));
  for (const d of diffs) d.trick.apply(altered[d.oi]);
  const time = Math.round((150 - sceneIdx * 5) * DIFFS[diffIdx].time) + S.bonus.time;
  return { scene, objects, altered, diffs, timeLeft: time, timeMax: time,
    wrong: 0, hints: 0, startedAt: 0, elapsed: 0, freeze: 0, done: false };
}

function startCampaign(seed, diffIdx) {
  S.seed = seed; S.diff = diffIdx; S.sceneIdx = 0; S.score = 0;
  S.ledger = []; S.cleared = new Set(); S.totalWrong = 0; S.totalHints = 0;
  S.bonus = { time: 0, double: false, hint: false };
  startScene();
}
function startScene() {
  S.round = genRound(S.seed, S.sceneIdx, S.diff);
  S.screen = 'play';
  setMsg(`Scene ${S.sceneIdx + 1}: ${S.round.scene.name} — ${S.round.scene.sub}. Find ${S.round.diffs.length} marks.`);
}
function setMsg(m) { S.msg = m; S.msgUntil = performance.now() + 4200; }

function finishScene(clearedAll) {
  const r = S.round;
  const found = r.diffs.filter((d) => d.found).length;
  const bonus = clearedAll ? Math.round(r.timeLeft) * 5 : 0;
  S.score += bonus;
  if (clearedAll) S.cleared.add(S.sceneIdx);
  S.ledger.push({ scene: r.scene.name, found, total: r.diffs.length,
    time: Math.round(r.elapsed), wrong: r.wrong, hints: r.hints,
    score: r.sceneScore + bonus, cleared: clearedAll });
  S.totalWrong += r.wrong; S.totalHints += r.hints;
  S.bonus = { time: 0, double: false, hint: false };
  S.screen = S.sceneIdx >= 11 ? 'end' : 'choice';
  S.lastBonus = bonus; S.lastCleared = clearedAll;
}

// ---------- actions ----------
function clickPanel(px, py) {
  const r = S.round;
  if (!r || r.done) return 'none';
  let best = null, bestD = 48;
  for (const d of r.diffs) {
    if (d.found) continue;
    const dist = Math.hypot(d.x - px, d.y - py);
    if (dist < bestD) { bestD = dist; best = d; }
  }
  if (best) {
    best.found = true;
    const pts = Math.round(100 * DIFFS[S.diff].score * (S.bonus.double ? 2 : 1));
    S.score += pts; r.sceneScore = (r.sceneScore || 0) + pts;
    r.timeLeft = Math.min(r.timeMax, r.timeLeft + 4);
    setMsg(`Caught: ${best.trick.say(best.name)}  (+${pts} pts, +4s)`);
    beep(880, 0.09); beep(1320, 0.12, 0.07);
    if (r.diffs.every((d) => d.found)) { r.done = true; finishScene(true); }
    return 'found';
  }
  r.wrong++; S.score = Math.max(0, S.score - 25);
  r.timeLeft = Math.max(0, r.timeLeft - 3);
  S.wrongMark = { x: px, y: py, until: performance.now() + 600 };
  setMsg('No mark there — the forger grins. (−25 pts, −3s)');
  beep(180, 0.14);
  return 'wrong';
}
function useHint() {
  const r = S.round;
  const left = r.diffs.filter((d) => !d.found);
  if (!left.length) return;
  if (S.bonus.hint) { S.bonus.hint = false; }
  else if (S.score >= 150) { S.score -= 150; }
  else { setMsg('Hint costs 150 pts — not enough yet.'); return; }
  r.hints++;
  const d = left[Math.floor(Math.random() * left.length)];
  S.hintRing = { x: d.x, y: d.y, until: performance.now() + 2600 };
  setMsg('Magnifier: one mark hides inside the amber ring.');
  beep(660, 0.1);
}
function useFreeze() {
  const r = S.round;
  if (S.score < 100) { setMsg('Freeze costs 100 pts — not enough yet.'); return; }
  S.score -= 100; r.freeze = 10;
  setMsg('Timer frozen 10s — the forger holds his breath.');
  beep(440, 0.12);
}
function beep(freq, dur, delay = 0) {
  try {
    S.audio = S.audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = S.audio.currentTime + delay;
    const osc = S.audio.createOscillator(), gain = S.audio.createGain();
    osc.frequency.value = freq; osc.type = 'triangle';
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(S.audio.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch (e) { /* silent is fine */ }
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function txt(s, x, y, size, color = INK, align = 'left', weight = 800) {
  g.fillStyle = color; g.font = `${weight} ${size}px system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
function banner() {
  g.fillStyle = INK; g.fillRect(0, 0, W, 60);
  txt('TWINPRINT', 24, 31, 34, '#ffd93b', 'left', 900);
  txt(MECH, 246, 32, 18, '#ffffff');
  if (S.screen !== 'title') {
    txt(`SCENE ${Math.min(12, S.sceneIdx + 1)}/12`, 872, 31, 20, '#9fd8ff', 'center');
    txt(`SCORE ${S.score.toLocaleString()}`, 1032, 31, 20, '#ffd93b', 'center');
    const r = S.round;
    if (r && S.screen === 'play') {
      const frac = Math.max(0, r.timeLeft / r.timeMax);
      g.fillStyle = '#3a4a6b'; rr(1128, 16, 128, 28, 8); g.fill();
      g.fillStyle = r.freeze > 0 ? '#4db8e8' : frac < 0.25 ? RED : GREEN;
      if (frac > 0) { rr(1128, 16, Math.max(14, 128 * frac), 28, 8); g.fill(); }
      txt(`${Math.ceil(r.timeLeft)}s`, 1192, 31, 19, '#ffffff', 'center', 900);
    }
  }
}
function footer() {
  g.fillStyle = INK; g.fillRect(0, H - 44, W, 44);
  txt(FOOTER, W / 2, H - 21, 19, '#ffd93b', 'center', 900);
}
function button(id, x, y, w, h, label, sub, fill = '#ffffff', fg = INK) {
  g.fillStyle = fill; rr(x, y, w, h, 12); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  txt(label, x + w / 2, y + (sub ? h / 2 - 11 : h / 2), 21, fg, 'center', 900);
  if (sub) txt(sub, x + w / 2, y + h / 2 + 15, 16, fg === '#ffffff' ? '#ffe9a8' : '#5b6b87', 'center', 700);
  S.buttons.push({ id, x, y, w, h });
}
function drawPanel(x, objects, label, labelColor, seed) {
  g.save();
  rr(x, PANEL.y, PANEL.w, PANEL.h, 14); g.clip();
  g.translate(x, PANEL.y);
  drawBackdrop(g, S.round.scene, PANEL.w, PANEL.h, seed);
  for (const o of objects) drawObject(g, o);
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 4; rr(x, PANEL.y, PANEL.w, PANEL.h, 14); g.stroke();
  g.fillStyle = labelColor; rr(x + 14, PANEL.y + 12, label.length * 13 + 26, 34, 9); g.fill();
  txt(label, x + 27, PANEL.y + 30, 19, '#ffffff', 'left', 900);
}
function markers(x) {
  const r = S.round;
  for (const d of r.diffs) {
    if (!d.found) continue;
    g.strokeStyle = GREEN; g.lineWidth = 5;
    g.beginPath(); g.arc(x + d.x, PANEL.y + d.y, 30, 0, 7); g.stroke();
    g.fillStyle = GREEN; g.beginPath(); g.arc(x + d.x + 24, PANEL.y + d.y - 24, 13, 0, 7); g.fill();
    txt('✓', x + d.x + 24, PANEL.y + d.y - 23, 17, '#ffffff', 'center', 900);
  }
  if (S.hintRing && performance.now() < S.hintRing.until) {
    g.strokeStyle = AMBER; g.lineWidth = 5; g.setLineDash([12, 9]);
    g.beginPath(); g.arc(x + S.hintRing.x, PANEL.y + S.hintRing.y, 74, 0, 7); g.stroke();
    g.setLineDash([]);
  }
  if (S.wrongMark && performance.now() < S.wrongMark.until) {
    const { x: wx, y: wy } = S.wrongMark;
    g.strokeStyle = RED; g.lineWidth = 6;
    g.beginPath();
    g.moveTo(x + wx - 16, PANEL.y + wy - 16); g.lineTo(x + wx + 16, PANEL.y + wy + 16);
    g.moveTo(x + wx + 16, PANEL.y + wy - 16); g.lineTo(x + wx - 16, PANEL.y + wy + 16);
    g.stroke();
  }
}

// ---------- screens ----------
function drawPlay() {
  const r = S.round;
  g.fillStyle = PAPER; g.fillRect(0, 60, W, H - 104);
  drawPanel(PANEL.lx, r.objects, 'ORIGINAL', GREEN, S.seed + S.sceneIdx);
  drawPanel(PANEL.rx, r.altered, "THE FORGER'S COPY", RED, S.seed + S.sceneIdx);
  markers(PANEL.lx); markers(PANEL.rx);
  const found = r.diffs.filter((d) => d.found).length;
  const remain = r.diffs.length - found;
  g.fillStyle = INK; rr(24, 546, 560, 54, 12); g.fill();
  txt(`${found} OF ${r.diffs.length} FOUND · ${remain} REMAIN`, 304, 574, 30, '#ffd93b', 'center', 900);
  button('hint', 600, 546, 196, 54, 'HINT', S.bonus.hint ? 'free (bonus)' : '−150 pts');
  button('freeze', 812, 546, 196, 54, 'FREEZE TIMER', '−100 pts · 10s');
  button('atlas', 1024, 546, 110, 54, 'ATLAS', '');
  button('codex', 1146, 546, 110, 54, 'CODEX', '');
  const left = r.diffs.filter((d) => !d.found);
  g.fillStyle = '#ffe9a8'; rr(24, 610, 1232, 50, 12); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  let chain;
  if (left.length >= 2) chain = `FORGER'S CHAIN — NEXT: ${left[0].trick.say(left[0].name)}  ·  THEN: ${left[1].trick.say(left[1].name)} — catch both before he slips out`;
  else if (left.length === 1) chain = `LAST MARK — ${left[0].trick.say(left[0].name)} — catch it before he slips out`;
  else chain = 'CHAIN BROKEN — every mark caught.';
  let chainSize = 22;
  g.font = `900 ${chainSize}px system-ui, sans-serif`;
  while (g.measureText(chain).width > 1180 && chainSize > 13) {
    chainSize -= 1;
    g.font = `900 ${chainSize}px system-ui, sans-serif`;
  }
  txt(chain, W / 2, 636, chainSize, INK, 'center', 900);
  if (performance.now() < S.msgUntil) txt(S.msg, W / 2, 692, 21, '#5b3a1e', 'center', 800);
  txt(`${r.scene.name} — ${r.scene.sub} · click either print · wrong click −25 pts −3s · found +4s`,
    W / 2, 726, 18, '#5b6b87', 'center', 700);
}

function drawChoice() {
  g.fillStyle = PAPER; g.fillRect(0, 60, W, H - 104);
  const last = S.ledger[S.ledger.length - 1];
  txt(S.lastCleared ? 'PRINT RESTORED — THE FORGER SLIPS TO THE NEXT SCENE' : 'HE SLIPPED OUT — BUT THE TRAIL IS WARM',
    W / 2, 128, 34, INK, 'center', 900);
  txt(`${last.scene}: ${last.found}/${last.total} marks · ${last.time}s · ${last.wrong} wrong · time bonus +${S.lastBonus} · score ${S.score.toLocaleString()}`,
    W / 2, 172, 22, '#5b6b87', 'center', 800);
  txt('Pick one edge for the next scene — the other two are gone:', W / 2, 228, 22, INK, 'center', 800);
  const cards = [
    ['edge-time', '+25 SECONDS', 'more time before he slips out', '#2470c9'],
    ['edge-double', 'DOUBLE POINTS', 'every mark pays ×2 next scene', '#d92b2b'],
    ['edge-hint', 'FREE HINT', 'one magnifier, no 150-pt cost', '#1e9e57'],
  ];
  cards.forEach(([id, label, sub, c], i) => {
    button(id, 90 + i * 390, 280, 340, 170, label, sub, c, '#ffffff');
    txt(['◷', '×2', '◎'][i], 260 + i * 390, 330, 54, '#ffffff', 'center', 900);
  });
  txt(`Next: scene ${S.sceneIdx + 2} of 12 — ${SCENES[S.sceneIdx + 1].name} (${SCENES[S.sceneIdx + 1].sub})`,
    W / 2, 540, 24, INK, 'center', 900);
  txt('The chain grows: one more mark hides in the next print, and his timer runs shorter.',
    W / 2, 584, 20, '#5b6b87', 'center', 700);
}

function drawAtlas() {
  g.fillStyle = PAPER; g.fillRect(0, 60, W, H - 104);
  txt('THE FORGER\u2019S ATLAS — EVERY PRINT HE TOUCHED', W / 2, 102, 32, INK, 'center', 900);
  const nums = [['720', 'ROUND COMBINATIONS'], ['12', 'DAYLIGHT SCENES'], ['20', 'FORGER TRICKS'], ['3', 'DIFFICULTIES']];
  nums.forEach(([n, label], i) => {
    const x = 60 + i * 305;
    g.fillStyle = ['#d92b2b', '#2470c9', '#1e9e57', '#f07f13'][i];
    rr(x, 128, 275, 104, 14); g.fill();
    txt(n, x + 137, 168, 58, '#ffffff', 'center', 900);
    txt(label, x + 137, 214, 17, '#ffe9a8', 'center', 900);
  });
  SCENES.forEach((scene, i) => {
    const x = 40 + (i % 4) * 308, y = 248 + Math.floor(i / 4) * 152;
    g.save(); rr(x, y, 284, 102, 10); g.clip();
    g.translate(x, y - 64); g.scale(284 / PANEL.w, 284 / PANEL.w);
    drawBackdrop(g, scene, PANEL.w, PANEL.h, S.seed + i);
    for (const o of scene.build(mulberry(S.seed * 100003 + i * 7717 + S.diff * 131))) drawObject(g, o);
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 3; rr(x, y, 284, 102, 10); g.stroke();
    const diffs = Math.max(5, Math.min(12, 7 + Math.floor(i / 2) + DIFFS[S.diff].diffs));
    txt(`${i + 1}. ${scene.name}`, x + 4, y + 120, 18, INK, 'left', 900);
    txt(`${diffs} marks${S.cleared.has(i) ? ' · RESTORED ✓' : i === S.sceneIdx ? ' · YOU ARE HERE' : ''}`,
      x + 4, y + 142, 15, S.cleared.has(i) ? GREEN : '#5b6b87', 'left', 800);
  });
  button('back', 1060, 700, 180, 46, 'BACK', '');
}

function drawCodex() {
  g.fillStyle = PAPER; g.fillRect(0, 60, W, H - 104);
  txt('CODEX — THE FORGER\u2019S 20 TRICKS, BEFORE → AFTER', W / 2, 98, 32, INK, 'center', 900);
  const samples = ['stall', 'crate', 'sign', 'cat', 'sign', 'umbrella', 'sign', 'tree',
    'boat', 'tent', 'house', 'flag', 'sign', 'house', 'person', 'balloon', 'clock',
    'house', 'person', 'stall'];
  TRICKS.forEach((trick, i) => {
    const x = 36 + (i % 5) * 248, y = 126 + Math.floor(i / 5) * 138;
    g.fillStyle = '#ffffff'; rr(x, y, 232, 126, 12); g.fill();
    g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    const type = samples[i];
    const base = { type, x: 0, y: 0, s: 0.52, c: i % 9, c2: (i + 5) % 9, pat: 1, n: 4,
      letter: 'B', rot: 0, flip: 1, lit: false, open: false, count: 3, dir: 1,
      shadow: true, thick: false, hat: 0, hands: 2, gone: false, dup: false };
    const before = Object.assign({}, base, { x: x + 56, y: y + 96 });
    const after = Object.assign({}, base, { x: x + 168, y: y + 96 });
    trick.apply(after);
    if (trick.id === 'move') after.x = x + 168;
    drawObject(g, before); drawObject(g, after);
    txt('→', x + 116, y + 62, 26, RED, 'center', 900);
    txt(`${i + 1}. ${trick.name.toUpperCase()}`, x + 116, y + 20, 17, INK, 'center', 900);
  });
  txt('Every mark is one of these 20 — the NEXT/THEN strip names the next two in words.',
    36, 700, 20, '#5b6b87', 'left', 800);
  button('back', 1060, 680, 180, 46, 'BACK', '');
}

function gradeOf() {
  const found = S.ledger.reduce((a, l) => a + l.found, 0);
  const total = S.ledger.reduce((a, l) => a + l.total, 0);
  const frac = total ? found / total : 0;
  const acc = found + S.totalWrong ? found / (found + S.totalWrong) : 1;
  const v = frac * 0.75 + acc * 0.25;
  return v >= 0.92 ? 'S' : v >= 0.82 ? 'A' : v >= 0.7 ? 'B' : v >= 0.55 ? 'C' : 'D';
}
function drawEnd() {
  g.fillStyle = PAPER; g.fillRect(0, 60, W, H - 104);
  const found = S.ledger.reduce((a, l) => a + l.found, 0);
  const total = S.ledger.reduce((a, l) => a + l.total, 0);
  const acc = found + S.totalWrong ? Math.round(100 * found / (found + S.totalWrong)) : 100;
  txt('CASE CLOSED — THE FORGER IS CAUGHT', 470, 112, 36, INK, 'center', 900);
  g.fillStyle = AMBER; g.beginPath(); g.arc(1080, 156, 66, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
  txt('GRADE', 1080, 120, 18, INK, 'center', 900);
  txt(gradeOf(), 1080, 170, 64, INK, 'center', 900);
  txt(`${S.score.toLocaleString()} PTS`, 470, 162, 44, RED, 'center', 900);
  txt(`${found}/${total} marks caught · ${acc}% accuracy · ${S.totalWrong} wrong clicks · ${S.totalHints} hints · ${S.cleared.size}/12 prints restored`,
    490, 204, 20, '#5b6b87', 'center', 800);
  const cols = [['SCENE', 60], ['MARKS', 420], ['TIME', 540], ['WRONG', 650], ['HINTS', 760], ['SCORE', 880], ['VERDICT', 1010]];
  g.fillStyle = INK; rr(40, 238, 1200, 40, 10); g.fill();
  for (const [label, x] of cols) txt(label, x, 259, 18, '#ffd93b', 'left', 900);
  S.ledger.forEach((l, i) => {
    const y = 300 + i * 34;
    if (i % 2 === 0) { g.fillStyle = '#f3e5c3'; g.fillRect(40, y - 16, 1200, 32); }
    txt(`${i + 1}. ${l.scene}`, 60, y, 19, INK, 'left', 800);
    txt(`${l.found}/${l.total}`, 420, y, 19, INK);
    txt(`${l.time}s`, 540, y, 19, INK);
    txt(String(l.wrong), 650, y, 19, INK);
    txt(String(l.hints), 760, y, 19, INK);
    txt(l.score.toLocaleString(), 880, y, 19, INK);
    txt(l.cleared ? 'RESTORED ✓' : 'SLIPPED OUT', 1010, y, 18, l.cleared ? GREEN : RED, 'left', 900);
  });
  button('again', 490, 716 - 24, 300, 48, 'NEW CASE (ENTER)', '');
}

function drawTitle() {
  g.fillStyle = PAPER; g.fillRect(0, 60, W, H - 104);
  txt('TWINPRINT', W / 2, 140, 84, INK, 'center', 900);
  txt('The forger is still in the room — he altered the second print.', W / 2, 196, 27, RED, 'center', 900);
  txt('Two near-identical prints. Click every mark he left before his timer runs out.', W / 2, 234, 21, '#5b6b87', 'center', 700);
  const keep = S.round;
  S.round = genRound(S.seed, 0, S.diff);
  g.save(); g.translate(300, 268); g.scale(0.52, 0.52);
  drawBackdrop(g, S.round.scene, PANEL.w, PANEL.h, S.seed);
  for (const o of S.round.objects) drawObject(g, o);
  g.restore();
  g.save(); g.translate(660, 268); g.scale(0.52, 0.52);
  drawBackdrop(g, S.round.scene, PANEL.w, PANEL.h, S.seed);
  for (const o of S.round.altered) drawObject(g, o);
  g.restore();
  S.round = keep;
  g.strokeStyle = INK; g.lineWidth = 3;
  rr(300, 268, PANEL.w * 0.52, PANEL.h * 0.52, 10); g.stroke();
  rr(660, 268, PANEL.w * 0.52, PANEL.h * 0.52, 10); g.stroke();
  DIFFS.forEach((d, i) => {
    const sel = S.diff === i;
    button('diff' + i, 250 + i * 280, 540, 240, 74,
      `${d.name.toUpperCase()}${sel ? ' ●' : ''}`,
      `${d.diffs > 0 ? '+' : ''}${d.diffs} marks · time ×${d.time} · score ×${d.score}`,
      sel ? INK : '#ffffff', sel ? '#ffd93b' : INK);
  });
  button('start', 440, 636, 400, 64, 'START THE CASE', '12 scenes · Enter', RED, '#ffffff');
  button('atlas', 880, 636, 150, 64, 'ATLAS', '');
  button('codex', 1050, 636, 150, 64, 'CODEX', '');
}

// ---------- loop / input ----------
function frame(ts) {
  const dt = Math.min(0.05, (ts - S.lastTs) / 1000 || 0);
  S.lastTs = ts;
  if (S.screen === 'play' && S.round && !S.round.done) {
    const r = S.round;
    r.elapsed += dt;
    if (r.freeze > 0) r.freeze -= dt;
    else {
      r.timeLeft -= dt;
      if (r.timeLeft <= 0) { r.timeLeft = 0; r.done = true; finishScene(false); }
    }
  }
  S.buttons = [];
  banner();
  ({ title: drawTitle, play: drawPlay, choice: drawChoice, atlas: drawAtlas, codex: drawCodex, end: drawEnd })[S.screen]();
  footer();
  requestAnimationFrame(frame);
}
function toLogical(ev) {
  const rect = canvas.getBoundingClientRect();
  return [(ev.clientX - rect.left) * W / rect.width, (ev.clientY - rect.top) * H / rect.height];
}
canvas.addEventListener('pointerdown', (ev) => {
  const [x, y] = toLogical(ev);
  for (const b of S.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { press(b.id); return; }
  }
  if (S.screen === 'play') {
    if (x >= PANEL.lx && x <= PANEL.lx + PANEL.w && y >= PANEL.y && y <= PANEL.y + PANEL.h)
      clickPanel(x - PANEL.lx, y - PANEL.y);
    else if (x >= PANEL.rx && x <= PANEL.rx + PANEL.w && y >= PANEL.y && y <= PANEL.y + PANEL.h)
      clickPanel(x - PANEL.rx, y - PANEL.y);
  }
});
function press(id) {
  if (id === 'start' || id === 'again') startCampaign(S.seed, S.diff);
  else if (id.startsWith('diff')) S.diff = Number(id.slice(4));
  else if (id === 'hint') useHint();
  else if (id === 'freeze') useFreeze();
  else if (id === 'atlas' || id === 'codex') { S.returnTo = S.screen; S.screen = id; }
  else if (id === 'back') S.screen = S.returnTo === 'play' && S.round ? 'play' : 'title';
  else if (id.startsWith('edge-')) {
    if (id === 'edge-time') S.bonus.time = 25;
    if (id === 'edge-double') S.bonus.double = true;
    if (id === 'edge-hint') S.bonus.hint = true;
    S.sceneIdx++;
    startScene();
  }
}
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'enter' && (S.screen === 'title' || S.screen === 'end')) startCampaign(S.seed, S.diff);
  else if (k === 'h' && S.screen === 'play') useHint();
  else if (k === 'f' && S.screen === 'play') useFreeze();
  else if (k === 'a') press('atlas');
  else if (k === 'c') press('codex');
  else if (k === 'escape') press('back');
  else if (['1', '2', '3'].includes(k) && S.screen === 'title') S.diff = Number(k) - 1;
});

// ---------- autopilot: real rules, simulated hands (shots + playthrough) ----------
function autoScene(findAll = true, findCount = 99) {
  const r = S.round;
  const rng = mulberry(S.seed * 31 + S.sceneIdx * 7 + 5);
  let found = 0;
  for (const d of r.diffs) {
    if (found >= findCount) break;
    r.elapsed += 6 + rng() * 8;
    r.timeLeft -= 6 + rng() * 8;
    if (rng() < 0.16) clickPanel(30 + rng() * 80, 40 + rng() * 60);
    clickPanel(d.x, d.y);
    found++;
    if (S.screen !== 'play') break;
  }
  return found;
}
function stageShot(kind, seed) {
  S.seed = seed; S.diff = 1;
  if (kind === 'cover') {
    // Play scenes 1-4 for real, then stage scene 5 mid-hunt: 4 of 9 found.
    startCampaign(seed, 1);
    for (let i = 0; i < 4; i++) { autoScene(); press(['edge-time', 'edge-double', 'edge-hint', 'edge-time'][i]); }
    S.round = genRound(seed, 4, 1, 9);
    S.round.sceneScore = 0;
    S.screen = 'play';
    autoScene(false, 4);
    S.round.timeLeft = 74;
    S.wrongMark = null; S.hintRing = null;
    setMsg('Caught: ' + S.round.diffs[3].trick.say(S.round.diffs[3].name) + '  (+150 pts, +4s)');
    S.msgUntil = performance.now() + 60000;
  } else if (kind === 'atlas') {
    startCampaign(seed, 1);
    for (let i = 0; i < 5; i++) { autoScene(); if (S.screen === 'choice') press('edge-time'); }
    S.screen = 'atlas';
  } else if (kind === 'codex') {
    startCampaign(seed, 1);
    S.screen = 'codex';
  } else if (kind === 'end') {
    startCampaign(seed, 1);
    for (let i = 0; i < 12; i++) {
      if (i === 6) { S.score += 400; useHint(); }
      autoScene();
      if (S.screen === 'choice') press(['edge-double', 'edge-time', 'edge-hint'][i % 3]);
    }
    S.screen = 'end';
  }
}

const params = new URLSearchParams(location.search);
if (params.get('seed')) S.seed = Number(params.get('seed')) || 1;
if (params.get('shot')) stageShot(params.get('shot'), S.seed);
window.__twinprint = { S, startCampaign, clickPanel, press, autoScene, genRound, stageShot };
requestAnimationFrame(frame);
