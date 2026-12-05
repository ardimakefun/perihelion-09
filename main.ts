// Entrypoint for PERIHELION 09 (Node 22, standard library only).
// Copies game/ and screenshots/ to /output (or MAKEFUN_OUTPUT_DIR locally) and writes dossier.json.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDeterministicTree(srcDir: string, dstDir: string): void {
  mkdirSync(dstDir, { recursive: true });
  const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = join(srcDir, entry.name);
    const dstPath = join(dstDir, entry.name);
    const st = lstatSync(srcPath);
    if (st.isDirectory()) {
      copyDeterministicTree(srcPath, dstPath);
    } else if (st.isFile()) {
      cpSync(srcPath, dstPath);
    }
  }
}

mkdirSync(out, { recursive: true });
copyDeterministicTree(join(here, 'game'), join(out, 'game'));
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  copyDeterministicTree(join(here, 'screenshots'), join(out, 'screenshots'));
}

try {
  const dossierBytes = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossierBytes);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Dossier build failed [${err.cap ?? 'rule'}]: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
