// TWINPRINT data: 12 bright daylight scenes, 20 forger tricks, 3 difficulties.
// 12 scenes x 20 tricks x 3 difficulties = 720 round combinations, all generated
// from the object tables below. Every object carries the properties a trick can
// bend (color, pattern, number, letter, count, lit, open, hat, hands, shadow),
// so a difference is always a named, visible change with the forger's signature.

export const COLORS = [
  ['red', '#e23b3b'], ['orange', '#f07f13'], ['amber', '#f5b301'], ['green', '#2fa84f'],
  ['teal', '#0e9aa7'], ['blue', '#2470c9'], ['violet', '#7b4fc9'], ['pink', '#ef6aa5'],
  ['brown', '#9a5b33'], ['cream', '#f3e5c3'], ['white', '#ffffff'], ['ink', '#26324a'],
];
export const colorName = (i) => COLORS[((i % COLORS.length) + COLORS.length) % COLORS.length][0];
export const colorHex = (i) => COLORS[((i % COLORS.length) + COLORS.length) % COLORS.length][1];

export function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
export const irange = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

// Object factory: defaults every trick can rely on.
function ob(type, x, y, s, c, extra = {}) {
  return Object.assign({
    type, x, y, s, c, c2: (c + 5) % COLORS.length, pat: 0, n: 0, letter: 'A',
    rot: 0, flip: 1, lit: false, open: false, count: 3, dir: 1, shadow: true,
    thick: false, hat: 0, hands: 0, gone: false, dup: false,
  }, extra);
}

// Scene builders place ~30 objects in three depth rows inside a 596x464 panel.
// Back row: buildings/landmarks. Mid row: stalls, trees, vehicles. Front row:
// crates, pots, people, animals. Seeded jitter makes every seed a new print.
function row(rng, types, y, s, xs, opts = {}) {
  return xs.map((x, i) => {
    const t = types[i % types.length];
    const o = ob(t, x + irange(rng, -8, 8), y + irange(rng, -4, 4),
      s * (0.9 + rng() * 0.25), irange(rng, 0, 8), opts);
    o.pat = irange(rng, 0, 3);
    o.n = irange(rng, 2, 9);
    o.letter = 'ABCDEFGHJKLMNPRSTW'[irange(rng, 0, 17)];
    o.lit = rng() < 0.4;
    o.count = irange(rng, 2, 5);
    o.hat = irange(rng, 0, 3);
    o.hands = irange(rng, 0, 11);
    return o;
  });
}

const BACK = [70, 180, 295, 410, 525];
const MID = [55, 166, 245, 350, 450, 545];
const FRONT = [45, 125, 210, 300, 390, 475, 555];

export const SCENES = [
  { name: 'Morning Market', sub: 'stalls open, awnings up', sky: ['#8fd4ff', '#e8f7ff'], ground: '#f2c879', band: '#e0a458',
    build: (r) => [...row(r, ['house', 'house', 'clock', 'house', 'house'], 166, 1.15, BACK),
      ...row(r, ['stall', 'tree', 'stall', 'umbrella', 'stall', 'lamp'], 290, 1.0, MID),
      ...row(r, ['crate', 'pot', 'person', 'barrel', 'cat', 'crate', 'person'], 420, 0.95, FRONT)] },
  { name: 'Station Platform', sub: 'the 9:10 is boarding', sky: ['#a5dcff', '#f2fbff'], ground: '#cfd6de', band: '#9fb2c4',
    build: (r) => [...row(r, ['house', 'clock', 'house', 'sign', 'house'], 164, 1.1, BACK),
      ...row(r, ['train', 'lamp', 'bench', 'sign', 'train', 'flag'], 294, 1.05, MID),
      ...row(r, ['crate', 'person', 'bicycle', 'person', 'barrel', 'cat', 'pot'], 422, 0.95, FRONT)] },
  { name: 'Park Picnic', sub: 'kites over the lawn', sky: ['#7fd0ff', '#e6f9e8'], ground: '#8fd96a', band: '#63b84a',
    build: (r) => [...row(r, ['tree', 'pine', 'tree', 'fountain', 'pine'], 170, 1.2, BACK),
      ...row(r, ['umbrella', 'bench', 'kite', 'tree', 'balloon', 'bench'], 294, 1.0, MID),
      ...row(r, ['pot', 'cat', 'person', 'bird', 'crate', 'person', 'balloon'], 422, 0.95, FRONT)] },
  { name: 'Workshop Yard', sub: 'tools out, kettle on', sky: ['#ffd9a0', '#fff3df'], ground: '#e8b07d', band: '#c98a52',
    build: (r) => [...row(r, ['house', 'windmill', 'house', 'house', 'sign'], 166, 1.1, BACK),
      ...row(r, ['stall', 'barrel', 'bicycle', 'tree', 'crate', 'lamp'], 292, 1.0, MID),
      ...row(r, ['barrel', 'person', 'cat', 'crate', 'pot', 'person', 'barrel'], 422, 0.95, FRONT)] },
  { name: 'Food-Stall Row', sub: 'lunch rush, noon sun', sky: ['#8fd4ff', '#fff7e0'], ground: '#f6cf8f', band: '#e2a75e',
    build: (r) => [...row(r, ['house', 'sign', 'house', 'clock', 'house'], 166, 1.1, BACK),
      ...row(r, ['stall', 'stall', 'umbrella', 'stall', 'tree', 'stall'], 292, 1.02, MID),
      ...row(r, ['person', 'crate', 'cat', 'person', 'pot', 'barrel', 'person'], 422, 0.95, FRONT)] },
  { name: 'Daytime Dock', sub: 'boats in, flags up', sky: ['#79cfff', '#e3f6ff'], ground: '#7fd4e8', band: '#c99a5b',
    build: (r) => [...row(r, ['boat', 'house', 'boat', 'flag', 'boat'], 182, 1.15, BACK),
      ...row(r, ['crate', 'lamp', 'barrel', 'stall', 'flag', 'crate'], 308, 1.0, MID),
      ...row(r, ['barrel', 'cat', 'person', 'crate', 'bird', 'person', 'pot'], 424, 0.95, FRONT)] },
  { name: 'Schoolyard', sub: 'recess, chalk and bells', sky: ['#9adfff', '#eefbf0'], ground: '#a8dd7a', band: '#7dbf57',
    build: (r) => [...row(r, ['house', 'clock', 'house', 'flag', 'house'], 166, 1.12, BACK),
      ...row(r, ['tree', 'bench', 'sign', 'tree', 'balloon', 'lamp'], 292, 1.0, MID),
      ...row(r, ['person', 'bicycle', 'cat', 'person', 'pot', 'bird', 'person'], 422, 0.95, FRONT)] },
  { name: 'Farm Gate', sub: 'harvest morning', sky: ['#ffe29a', '#fff8e1'], ground: '#b7dd72', band: '#8fbf4e',
    build: (r) => [...row(r, ['windmill', 'house', 'pine', 'house', 'tree'], 168, 1.15, BACK),
      ...row(r, ['tent', 'crate', 'tree', 'stall', 'barrel', 'flag'], 294, 1.0, MID),
      ...row(r, ['crate', 'cat', 'person', 'pot', 'barrel', 'bird', 'crate'], 422, 0.95, FRONT)] },
  { name: 'Bakery Street', sub: 'first loaves out', sky: ['#ffb98a', '#fff1e2'], ground: '#efc08a', band: '#d69a5c',
    build: (r) => [...row(r, ['house', 'house', 'sign', 'house', 'clock'], 166, 1.12, BACK),
      ...row(r, ['stall', 'lamp', 'tree', 'stall', 'bicycle', 'umbrella'], 292, 1.0, MID),
      ...row(r, ['pot', 'person', 'crate', 'cat', 'person', 'barrel', 'pot'], 422, 0.95, FRONT)] },
  { name: 'Garden Fair', sub: 'prize roses, bright bunting', sky: ['#8fe3ff', '#f0fff2'], ground: '#93dc74', band: '#69bd4f',
    build: (r) => [...row(r, ['tent', 'fountain', 'tent', 'tree', 'tent'], 172, 1.12, BACK),
      ...row(r, ['stall', 'balloon', 'umbrella', 'stall', 'kite', 'tree'], 294, 1.0, MID),
      ...row(r, ['pot', 'person', 'bird', 'pot', 'cat', 'person', 'pot'], 422, 0.95, FRONT)] },
  { name: 'Bus Depot', sub: 'routes on the board', sky: ['#a8d8ff', '#f4faff'], ground: '#d8dde2', band: '#a9b6c2',
    build: (r) => [...row(r, ['house', 'sign', 'clock', 'house', 'house'], 166, 1.1, BACK),
      ...row(r, ['bus', 'lamp', 'bench', 'bus', 'sign', 'tree'], 296, 1.05, MID),
      ...row(r, ['person', 'crate', 'bicycle', 'cat', 'person', 'barrel', 'person'], 422, 0.95, FRONT)] },
  { name: 'Rooftop Garden', sub: 'the forger\u2019s last print', sky: ['#ffc98a', '#fff6e8'], ground: '#e9c493', band: '#cfa06a',
    build: (r) => [...row(r, ['house', 'clock', 'house', 'windmill', 'house'], 166, 1.12, BACK),
      ...row(r, ['tent', 'tree', 'umbrella', 'stall', 'kite', 'flag'], 294, 1.0, MID),
      ...row(r, ['pot', 'cat', 'person', 'balloon', 'pot', 'bird', 'person'], 422, 0.95, FRONT)] },
];

export const DIFFS = [
  { name: 'Casual', diffs: -2, time: 1.35, score: 1 },
  { name: 'Standard', diffs: 0, time: 1.0, score: 1.5 },
  { name: 'Master', diffs: 2, time: 0.75, score: 2.5 },
];

// The 20 forger tricks. `ok` = object types the trick can bend; `apply` mutates
// a copy for the right-hand print; `say` writes the intent in words.
const ANY = null;
export const TRICKS = [
  { id: 'recolor', name: 'Recolor', ok: ANY, apply: (o) => { o.c = (o.c + 3) % 9; },
    say: (n) => `he recolored the ${n}` },
  { id: 'move', name: 'Shift', ok: ANY, apply: (o) => { o.x += 26; o.y -= 6; },
    say: (n) => `he shifted the ${n}` },
  { id: 'remove', name: 'Vanish', ok: ANY, apply: (o) => { o.gone = true; },
    say: (n) => `he made the ${n} vanish` },
  { id: 'add', name: 'Twin', ok: ANY, apply: (o) => { o.dup = true; },
    say: (n) => `he printed a twin of the ${n}` },
  { id: 'rotate', name: 'Tilt', ok: ANY, apply: (o) => { o.rot = 0.42; },
    say: (n) => `he tilted the ${n}` },
  { id: 'pattern', name: 'Pattern swap', ok: ['stall', 'umbrella', 'tent', 'balloon', 'house', 'kite'],
    apply: (o) => { o.pat = (o.pat + 1) % 4; }, say: (n) => `he swapped the pattern on the ${n}` },
  { id: 'number', name: 'Number change', ok: ['sign', 'house', 'train', 'bus', 'stall', 'clock'],
    apply: (o) => { o.n = (o.n % 9) + 1; }, say: (n) => `he changed the number on the ${n}` },
  { id: 'resize', name: 'Grow', ok: ANY, apply: (o) => { o.s *= 1.38; },
    say: (n) => `he grew the ${n}` },
  { id: 'flip', name: 'Mirror', ok: ['boat', 'bus', 'train', 'cat', 'bird', 'bicycle', 'person', 'flag'],
    apply: (o) => { o.flip = -o.flip; }, say: (n) => `he mirrored the ${n}` },
  { id: 'stripes', name: 'Extra stripe', ok: ['stall', 'umbrella', 'tent', 'balloon'],
    apply: (o) => { o.count += 2; }, say: (n) => `he added stripes to the ${n}` },
  { id: 'lit', name: 'Window light', ok: ['house', 'train', 'bus', 'stall'],
    apply: (o) => { o.lit = !o.lit; }, say: (n) => `he ${'flipped a window light'} in the ${n}` },
  { id: 'flagdir', name: 'Turn around', ok: ['flag', 'kite', 'boat', 'bird'],
    apply: (o) => { o.dir = -o.dir; }, say: (n) => `he turned the ${n} around` },
  { id: 'letter', name: 'Letter change', ok: ['sign', 'stall', 'house', 'bus'],
    apply: (o) => { o.letter = o.letter === 'K' ? 'R' : 'K'; },
    say: (n) => `he changed a letter on the ${n}` },
  { id: 'door', name: 'Door ajar', ok: ['house', 'stall', 'bus', 'train'],
    apply: (o) => { o.open = !o.open; }, say: (n) => `he left the ${n} door ajar` },
  { id: 'hat', name: 'Hat swap', ok: ['person'],
    apply: (o) => { o.hat = (o.hat + 1) % 4; }, say: (n) => `he swapped the hat on the ${n}` },
  { id: 'count', name: 'One more', ok: ['balloon', 'pot', 'bird', 'crate', 'barrel'],
    apply: (o) => { o.count += 1; }, say: (n) => `he added one more to the ${n}` },
  { id: 'hands', name: 'Clock hands', ok: ['clock'],
    apply: (o) => { o.hands = (o.hands + 5) % 12; }, say: (n) => `he moved the hands of the ${n}` },
  { id: 'swapcolors', name: 'Color swap', ok: ['house', 'stall', 'umbrella', 'tent', 'bus', 'train', 'boat'],
    apply: (o) => { const t = o.c; o.c = o.c2; o.c2 = t; },
    say: (n) => `he swapped two colors on the ${n}` },
  { id: 'shadow', name: 'Stolen shadow', ok: ANY, apply: (o) => { o.shadow = false; },
    say: (n) => `he stole the shadow of the ${n}` },
  { id: 'outline', name: 'Heavy ink', ok: ANY, apply: (o) => { o.thick = true; },
    say: (n) => `he inked the ${n} thicker` },
];

export const TYPE_NAMES = {
  house: 'house', stall: 'market stall', sign: 'sign', tree: 'tree', pine: 'pine',
  lamp: 'lamp post', crate: 'crate stack', barrel: 'barrel', balloon: 'balloons',
  clock: 'clock tower', flag: 'flag', boat: 'boat', train: 'train car', bench: 'bench',
  umbrella: 'umbrella', kite: 'kite', cat: 'cat', bird: 'birds', pot: 'flower pots',
  bicycle: 'bicycle', fountain: 'fountain', windmill: 'windmill', tent: 'tent',
  bus: 'bus', person: 'passer-by',
};
export const objName = (o) => `${colorName(o.c)} ${TYPE_NAMES[o.type] || o.type}`;
