// Cinder Atlas — a make.fun best-roguelike-deckbuilder entry (Node 22,
// standard library only). The game itself is this directory's game/
// folder: plain static files a desktop browser plays offline
// (game/index.html plus its ES modules, no library, no network).
// This program hands it in: it copies game/ and screenshots/ beside
// this file into /output and writes /output/dossier.json, the summary
// the judge reads, with the vendored make.fun library.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier text; the rest
// refuse an entry the scorer would refuse (over 4 screenshots or one
// over 256 KiB, over 993 entries in game/, 48 MiB of game files, or a
// game/ path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(
    [
      `dossier refused: ${err.message}`,
      `caps: text_max_bytes=${caps.text_max_bytes} screenshots.max=${caps.screenshots.max} screenshots.max_bytes=${caps.screenshots.max_bytes}`,
      `limits: dossier_max_bytes=${DOSSIER_MAX_BYTES} dossier_max_images=${DOSSIER_MAX_IMAGES} index_html_max_bytes=${INDEX_HTML_MAX_BYTES} game_path_max_bytes=${GAME_PATH_MAX_BYTES}`,
      `output dir: ${out}`,
    ].join('\n'),
  );
  process.exit(1);
}
