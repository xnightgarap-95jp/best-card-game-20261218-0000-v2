// Moonfall Menagerie hand-in (Node 22, standard library only).
// Copies game/ + screenshots/ beside this file into the output directory and
// writes dossier.json with the vendored make.fun builder, then prints a short
// manifest of what was handed in so a local run is self-checking.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const ENTRY = {
  title: 'Moonfall Menagerie',
  genre: 'beast-card duel',
  suits: ['Ember (flame)', 'Tide (droplet)', 'Thorn (leaf)', 'Star (wild)'],
  combos: ['Pair Bond +2/+2', 'Suit Trio heal 3', 'Run of Three draw+energy', 'Counter-suit +2 damage'],
  features: [
    '32 illustrated beasts, procedural canvas art per card',
    'telegraphed opponent intent with a named counter',
    'energy curve, Guard/Swift/Spark/Bloom/Echo traits',
    'slide/flip/lunge animation, damage numbers, particle flourishes',
    'oscillator sound with mute, keyboard + mouse',
  ],
};

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));

// Manifest printed after the dossier is written (never injected into it).
function walk(dir: string, prefix = ''): string[] {
  const rows: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) rows.push(...walk(path, `${prefix}${name}/`));
    else rows.push(`${prefix}${name} (${statSync(path).size} bytes)`);
  }
  return rows;
}
console.log(`${ENTRY.title} — ${ENTRY.genre}`);
console.log(`suits: ${ENTRY.suits.join(' · ')}`);
console.log(`combos: ${ENTRY.combos.join(' · ')}`);
for (const feature of ENTRY.features) console.log(`  - ${feature}`);
console.log('handed in:');
for (const row of walk(out)) console.log(`  ${row}`);
