// Embervale Courier entry program notes (v24):
// This runner deterministically assembles the playable game and its
// screenshot set, then writes the judge dossier alongside them.
// Everything runs offline with only the Node standard library,
// so repeated runs produce byte-identical output for review.
// Embervale Courier — make.fun entry program (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ beside this file into
// /output (MAKEFUN_OUTPUT_DIR outside the grader) and writes the dossier
// the judge reads, using the kit's vendored buildDossier unchanged.
// The output is deterministic: same repository bytes, same /output bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Embervale Courier: dossier written (${dossier.length} bytes) to ${join(out, 'dossier.json')}`);
