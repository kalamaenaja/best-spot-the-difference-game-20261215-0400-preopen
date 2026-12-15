// TWINPRINT content tables: 12 bright daylight scenes, 20 forger tricks,
// 3 difficulties. 12 x 20 x 3 = 720 possible rounds, every one generated
// from these tables plus a seed. No night, no lanterns, no harbour gloom:
// the forger works at noon, in public, where everyone can see him.

export const COUNT_LINE = '12 SCENES × 20 FORGER TRICKS × 3 DIFFICULTIES = 720 ROUNDS';

export const DIFFICULTIES = [
  { id: 0, name: 'APPRENTICE', diffs: 7, seconds: 110, blurb: '7 changes · 110s' },
  { id: 1, name: 'DETECTIVE', diffs: 9, seconds: 95, blurb: '9 changes · 95s' },
  { id: 2, name: 'MASTER EYE', diffs: 12, seconds: 85, blurb: '12 changes · 85s' },
];

// Each scene: a daylight place, its sky/ground bands, a palette the props
// are painted from, and the prop types that belong there.
export const SCENES = [
  { name: 'Morning Market', sky: '#aee7ff', far: '#ffd9a0', ground: '#f7c873',
    palette: ['#ff5d47', '#ffb703', '#2ec4b6', '#4361ee', '#ef476f', '#06d6a0'],
    props: ['stall', 'crate', 'basket', 'sign', 'jar', 'umbrella', 'flag', 'pot'] },
  { name: 'Bus Station', sky: '#bde0fe', far: '#ffc8dd', ground: '#d8d3c3',
    palette: ['#4361ee', '#ffbe0b', '#fb5607', '#3a86ff', '#8338ec', '#06d6a0'],
    props: ['sign', 'bench', 'clock', 'window', 'flag', 'balloon', 'crate', 'hat'] },
  { name: 'Botanical Park', sky: '#caffbf', far: '#9bf6ff', ground: '#8ac926',
    palette: ['#ff595e', '#ffca3a', '#6a4c93', '#1982c4', '#8ac926', '#ff9770'],
    props: ['tree', 'pot', 'bench', 'kite', 'ball', 'flag', 'basket', 'umbrella'] },
  { name: 'Bicycle Workshop', sky: '#fdffb6', far: '#ffc6ff', ground: '#e0c9a6',
    palette: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#073b4c', '#ff9770'],
    props: ['wheel', 'sign', 'crate', 'jar', 'clock', 'window', 'ball', 'hat'] },
  { name: 'Warung Kitchen', sky: '#ffe5d9', far: '#ffd7ba', ground: '#f4a261',
    palette: ['#e63946', '#f1fa8c', '#2a9d8f', '#e76f51', '#457b9d', '#ffb703'],
    props: ['cup', 'jar', 'pot', 'sign', 'basket', 'window', 'stall', 'bottle'] },
  { name: 'Sunny Pier', sky: '#a0e7e5', far: '#fbe8a6', ground: '#f4d35e',
    palette: ['#ee6c4d', '#3d5a80', '#98c1d9', '#e0fbfc', '#f2cc8f', '#81b29a'],
    props: ['umbrella', 'flag', 'crate', 'ball', 'sign', 'kite', 'basket', 'balloon'] },
  { name: 'Schoolyard', sky: '#bdb2ff', far: '#ffc6ff', ground: '#a7c957',
    palette: ['#ff006e', '#fb5607', '#ffbe0b', '#3a86ff', '#8338ec', '#06d6a0'],
    props: ['ball', 'flag', 'tree', 'bench', 'window', 'clock', 'kite', 'book'] },
  { name: 'Bakery Counter', sky: '#fff1d6', far: '#ffd6a5', ground: '#e8b478',
    palette: ['#bc4749', '#f2cc8f', '#6a994e', '#386641', '#dda15e', '#606c38'],
    props: ['jar', 'cup', 'basket', 'sign', 'stall', 'bottle', 'pot', 'book'] },
  { name: 'Train Platform', sky: '#caf0f8', far: '#ade8f4', ground: '#cfd8dc',
    palette: ['#0077b6', '#00b4d8', '#ffb703', '#fb8500', '#023047', '#8ecae6'],
    props: ['clock', 'sign', 'bench', 'window', 'crate', 'flag', 'hat', 'balloon'] },
  { name: 'Garden Nursery', sky: '#d8f3dc', far: '#b7e4c7', ground: '#95d5b2',
    palette: ['#d00000', '#ffba08', '#3f88c5', '#032b43', '#136f63', '#f4d35e'],
    props: ['pot', 'tree', 'basket', 'jar', 'sign', 'umbrella', 'bottle', 'flag'] },
  { name: 'Toy Stall', sky: '#ffc8dd', far: '#ffafcc', ground: '#bde0fe',
    palette: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff9770'],
    props: ['ball', 'kite', 'balloon', 'book', 'crate', 'hat', 'flag', 'stall'] },
  { name: 'Beach Boardwalk', sky: '#90e0ef', far: '#caf0f8', ground: '#ffe5a8',
    palette: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ff9770', '#073b4c'],
    props: ['umbrella', 'ball', 'kite', 'basket', 'sign', 'flag', 'balloon', 'bench'] },
];

// The 20 tricks. `say` is the forger's intent in words, used by the
// NEXT / THEN strip and the codex. `apply` mutates the forged copy of one
// prop and returns the click targets (panel-local points) for the change.
export const TRICKS = [
  { id: 'recolor', name: 'REPAINT', say: 'he repaints one thing a loud new colour',
    apply(p, rng, scene) { p.color = farColour(p.color, scene.palette, rng); return [at(p)]; } },
  { id: 'vanish', name: 'POCKETED', say: 'he pockets one thing entirely',
    apply(p) { const t = at(p); p.visible = false; return [t]; } },
  { id: 'twin', name: 'TWINNED', say: 'he sneaks in a twin of one thing',
    apply(p, rng, scene, extras) {
      const twin = { ...p, x: clamp(p.x + (rng() < 0.5 ? -64 : 64), 40, 560), y: clamp(p.y + 26, 60, 480) };
      extras.push(twin); return [at(twin)];
    } },
  { id: 'shift', name: 'NUDGED', say: 'he nudges one thing sideways',
    apply(p, rng) { p.x = clamp(p.x + (rng() < 0.5 ? -46 : 46), 36, 564); return [at(p)]; } },
  { id: 'tilt', name: 'TILTED', say: 'he leaves one thing crooked',
    apply(p) { p.rot = 0.42; return [at(p)]; } },
  { id: 'grow', name: 'SWOLLEN', say: 'he inflates one thing',
    apply(p) { p.s *= 1.55; return [at(p)]; } },
  { id: 'shrink', name: 'SHRUNK', say: 'he shrinks one thing',
    apply(p) { p.s *= 0.55; return [at(p)]; } },
  { id: 'renumber', name: 'RENUMBERED', say: 'he rewrites one number',
    apply(p, rng) { p.num = (p.num + 3 + Math.floor(rng() * 5)) % 10; return [at(p)]; } },
  { id: 'restripe', name: 'RESTRIPED', say: 'he re-stripes one thing',
    apply(p) { p.pattern = (p.pattern + 1) % 3; return [at(p)]; } },
  { id: 'flip', name: 'MIRRORED', say: 'he mirrors one thing',
    apply(p) { p.flip = !p.flip; p.rot = p.rot === 0 ? 0.18 : -p.rot; return [at(p)]; } },
  { id: 'shutter', name: 'SHUTTERED', say: 'he shuts one thing that stood open',
    apply(p) { p.open = !p.open; return [at(p)]; } },
  { id: 'emblem', name: 'REBADGED', say: 'he swaps one badge for another',
    apply(p) { p.emblem = (p.emblem + 1) % 4; return [at(p)]; } },
  { id: 'band', name: 'BANDED', say: 'he paints an extra band on one thing',
    apply(p) { p.bands = (p.bands + 2) % 4; return [at(p)]; } },
  { id: 'swapcol', name: 'SWAP-PAINTED', say: 'he swaps the two colours of one thing',
    apply(p) { const c = p.color; p.color = p.color2; p.color2 = c; return [at(p)]; } },
  { id: 'lift', name: 'LIFTED', say: 'he lifts one thing off the ground',
    apply(p) { p.y = clamp(p.y - 44, 52, 484); return [at(p)]; } },
  { id: 'cap', name: 'RECAPPED', say: 'he changes the cap on one thing',
    apply(p) { p.cap = (p.cap + 1) % 3; return [at(p)]; } },
  { id: 'fade', name: 'FADED', say: 'he fades one thing to a ghost',
    apply(p) { p.alpha = 0.32; return [at(p)]; } },
  { id: 'ink', name: 'RE-INKED', say: 'he re-inks one outline in red',
    apply(p) { p.ink = '#e63946'; p.inkWidth = 7; return [at(p)]; } },
  { id: 'sprout', name: 'SPROUTED', say: 'he plants a sprout on one thing',
    apply(p) { p.sprout = true; return [{ x: p.x, y: p.y - 34 * p.s }]; } },
  { id: 'swapplace', name: 'SWAPPED', say: 'he swaps two things places',
    apply(p, rng, scene, extras, all) {
      const other = all.find((q) => q !== p && !q.touched && q.visible && Math.abs(q.x - p.x) > 150);
      if (!other) { p.x = clamp(p.x + 52, 36, 564); return [at(p)]; }
      const x = p.x, y = p.y; p.x = other.x; p.y = other.y; other.x = x; other.y = y;
      return [at(p), at(other)];
    } },
];

function at(p) { return { x: p.x, y: p.y }; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function farColour(current, palette, rng) {
  const options = palette.filter((c) => c !== current);
  return options[Math.floor(rng() * options.length)];
}

// Deterministic RNG so a seed always deals the same round.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
