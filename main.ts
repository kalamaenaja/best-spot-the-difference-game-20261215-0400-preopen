// TWINPRINT entry program (Node 22, standard library only). The game itself is
// the static game/ folder beside this file — plain files a desktop browser
// loads offline, no library, no network. This program hands it in: it copies
// game/ and screenshots/ to /output and writes /output/dossier.json with the
// vendored make.fun library, the summary the judge reads.
//
// TWINPRINT: spot-the-difference where the forger is still in the room and he
// altered the second print. Every difference is one of his 20 named tricks,
// the NEXT/THEN strip writes his chain in words, and 12 daylight scenes x 20
// tricks x 3 difficulties make 720 round combinations, with atlas and codex
// screens and a grade + ledger end screen.
//
// Play it locally:  node serve.ts   then open http://localhost:8080
// Outside the grader:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier bytes; the rest refuse
// an entry the scorer would refuse (over 4 screenshots or one over 256 KiB,
// over 993 game files or 48 MiB of game files, a game path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier written to', join(out, 'dossier.json'));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// When buildDossier refuses, name every file over its cap so a local run shows
// exactly what to shrink before submitting.
function refusalReport(root: string, gameDir: string, caps: DossierCaps, err: unknown): string {
  const lines = [`dossier refused: ${err instanceof Error ? err.message : String(err)}`];
  const shots = join(root, 'screenshots');
  if (existsSync(shots)) {
    const names = readdirSync(shots).filter((n) => /\.(png|jpe?g)$/i.test(n));
    if (names.length > DOSSIER_MAX_IMAGES) lines.push(`screenshots: ${names.length} images, cap ${DOSSIER_MAX_IMAGES}`);
    for (const n of names) {
      const size = lstatSync(join(shots, n)).size;
      if (size > caps.screenshots.max_bytes) lines.push(`screenshots/${n}: ${size} bytes, cap ${caps.screenshots.max_bytes}`);
    }
  }
  let files = 0, bytes = 0;
  const walk = (dir: string, rel: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name), r = rel ? `${rel}/${name}` : name;
      const st = lstatSync(p);
      if (st.isDirectory()) { walk(p, r); continue; }
      files++; bytes += st.size;
      if (Buffer.byteLength(r) > GAME_PATH_MAX_BYTES) lines.push(`game/${r}: path over ${GAME_PATH_MAX_BYTES} bytes`);
      if (r === 'index.html' && st.size > INDEX_HTML_MAX_BYTES) lines.push(`game/index.html: ${st.size} bytes, cap ${INDEX_HTML_MAX_BYTES}`);
      if (/\.(js|mjs|html|css|json|txt|md)$/i.test(name) && st.size > 0) {
        const fd = openSync(p, 'r');
        const buf = Buffer.alloc(Math.min(4, st.size));
        readSync(fd, buf, 0, buf.length, 0);
        closeSync(fd);
        if (buf.includes(0)) lines.push(`game/${r}: binary content in a text file`);
      }
    }
  };
  if (existsSync(join(root, gameDir))) walk(join(root, gameDir), '');
  if (files > caps.game_max_files) lines.push(`game/: ${files} files, cap ${caps.game_max_files}`);
  if (bytes > caps.game_max_bytes) lines.push(`game/: ${bytes} bytes, cap ${caps.game_max_bytes}`);
  lines.push(`dossier cap: ${DOSSIER_MAX_BYTES} bytes`);
  return lines.join('\n');
}
