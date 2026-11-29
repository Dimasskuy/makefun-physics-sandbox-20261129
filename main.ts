// TUMBLEWORKS — program penyerahan (Node 22, stdlib saja). Menyalin game/ dan
// screenshots/ dari samping file ini ke /output (atau $MAKEFUN_OUTPUT_DIR di luar
// grader), lalu menulis /output/dossier.json lewat buildDossier dari
// vendor/makefun-game.ts. Tidak ada timestamp atau acak di output: dua run
// menulis byte yang sama.
//
// Uji lokal: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exitCode = 1;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// Periksa cepat sebelum dossier: tiap screenshot harus ada dan di bawah 256 KiB.
const shotNames = ['1-tower-collapse.jpg', '2-bridge-challenge.jpg', '3-toolbar-build.jpg', '4-balloon-fly.jpg'];
for (const name of shotNames) {
  const path = join(outDir, 'screenshots', name);
  if (!existsSync(path)) {
    fail(`screenshot ${name} hilang — ambil dulu dari game yang berjalan.`);
  } else {
    const bytes = statSync(path).size;
    if (bytes > 262144) fail(`screenshot ${name} ${bytes} byte, lewat batas 256 KiB.`);
  }
}
if (process.exitCode) process.exit();

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log('main.ts: dossier.json ditulis.');
} catch (err) {
  if (err instanceof DossierError) {
    fail(`tidak ada dossier.json: ${err.message}`);
  } else {
    throw err;
  }
}
