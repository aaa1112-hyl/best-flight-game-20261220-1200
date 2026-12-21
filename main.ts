// Gullwing Post — hand-in program (Node 22+, standard library only).
// Copies this repository's game/ and screenshots/ beside the output
// directory and writes dossier.json there with the vendored make.fun
// library. The grader runs this with /output as the destination; locally,
// point MAKEFUN_OUTPUT_DIR at a scratch folder instead:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps the scorer applies: dossier text budget, at most four screenshots of
// 256 KiB each, and the game tree's file-count / size / path-length limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log('main.ts: game/, screenshots/ and dossier.json written to ' + outDir);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: entry refused, no dossier.json written: ' + err.message);
    console.error('Fix the file named above (size, count or format cap) and run again.');
    process.exit(1);
  }
  throw err;
}
