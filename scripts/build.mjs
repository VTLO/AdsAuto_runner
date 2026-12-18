// Assemble l'application en un seul fichier HTML autonome (dist/AdsAuto_runner.html).
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = await build({ entryPoints: [join(racine, 'app/main.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync(join(racine, 'app/style.css'), 'utf8');
const html = readFileSync(join(racine, 'app/index.html'), 'utf8').replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
mkdirSync(join(racine, 'dist'), { recursive: true });
writeFileSync(join(racine, 'dist/AdsAuto_runner.html'), html);
// copie pour la coque Android et le lanceur Windows
for (const cible of ['android/app/src/main/assets/www', 'windows/app']) {
  mkdirSync(join(racine, cible), { recursive: true });
  writeFileSync(join(racine, cible, 'index.html'), html);
}
console.log('OK dist/AdsAuto_runner.html', Math.round(html.length / 1024) + ' Ko');
