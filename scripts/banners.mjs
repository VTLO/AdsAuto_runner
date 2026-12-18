// Génère assets/banner.svg (liste animée de TOUS les scripts), assets/guide.svg (bandeau du guide) et assets/icon.svg.
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { CATEGORIES, RUNNERS, WORKFLOWS } from '../core/registry.js';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(racine, 'assets'), { recursive: true });
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const FONT = "'Google Sans Mono','JetBrains Mono',ui-monospace,Consolas,'DejaVu Sans Mono',monospace";
const SANS = "'Google Sans','Product Sans',Inter,'Segoe UI',Roboto,Arial,sans-serif";
const STAR = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" fill="url(#sp)" d="M12 0C12.6 6.6 17.4 11.4 24 12C17.4 12.6 12.6 17.4 12 24C11.4 17.4 6.6 12.6 0 12C6.6 11.4 11.4 6.6 12 0Z"/>`;
const defs = `<defs><linearGradient id="sp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4285f4"/><stop offset=".45" stop-color="#ea4335"/><stop offset=".75" stop-color="#fbbc04"/><stop offset="1" stop-color="#34a853"/></linearGradient><filter id="sh" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#3c4043" flood-opacity=".10"/></filter></defs>`;
const PILL = [['#e1ebfd', '#1a56c4'], ['#ece3fb', '#6d3fc0'], ['#dcf3e3', '#17713a']];

/* ---------- bannière du dépôt : tous les scripts ---------- */
const W = 1280, COLS = 3, PW = 394, GAP = 24, X0 = 36, LH = 16.5, HEAD = 128;
const blocs = CATEGORIES.map((c) => ({ c, L: RUNNERS.filter((r) => r.cat === c.id) }));
const rows = []; for (let i = 0; i < blocs.length; i += COLS) rows.push(blocs.slice(i, i + COLS));
const T = Math.max(8, RUNNERS.length * 0.14);
let y = HEAD, idx = 0, corps = '', ci = 0;
rows.forEach((row) => {
  const hh = Math.max(...row.map((b) => b.L.length)) * LH + 66;
  row.forEach((b, k) => {
    const x = X0 + k * (PW + GAP), [pb, pt] = PILL[ci++ % 3];
    corps += `<rect x="${x}" y="${y}" width="${PW}" height="${hh}" rx="28" fill="#fdfdfe" filter="url(#sh)"/>`;
    const lw = b.c.nom.length * 7.2 + 26;
    corps += `<rect x="${x + 22}" y="${y + 20}" width="${lw}" height="24" rx="12" fill="${pb}"/><text x="${x + 22 + lw / 2}" y="${y + 36.5}" text-anchor="middle" font-family="${FONT}" font-size="11.5" fill="${pt}">${esc(b.c.nom.toLowerCase())}</text>`;
    corps += STAR(x + PW - 44, y + 20, 1) + `<text x="${x + PW - 54}" y="${y + 37}" text-anchor="end" font-family="${FONT}" font-size="13" fill="#5f6368">${b.L.length}</text>`;
    b.L.forEach((r, j) => {
      const a = ((idx * 0.14) / T).toFixed(4), w = (0.5 / T).toFixed(4), ty = y + 68 + j * LH;
      const nom = cut(r.nom.replace(/\s*\(.*?\)\s*/g, ' ').trim(), 50);
      corps += `<text x="${x + 24}" y="${ty}" font-family="${SANS}" font-size="12.5" fill="#5f6368">${esc(nom)}<animate attributeName="fill" calcMode="discrete" values="#5f6368;#1a73e8;#5f6368" keyTimes="0;${Math.max(0.0001, a)};${(+a + +w).toFixed(4)}" dur="${T.toFixed(2)}s" repeatCount="indefinite"/></text>`;
      idx++;
    });
  });
  y += hh + GAP;
});
const wf = WORKFLOWS.map((w) => w.nom).join(' · ');
const H = Math.ceil(y + 52);
const banner = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="AdsAuto_runner : ${RUNNERS.length} scripts">
${defs}
<rect width="${W}" height="${H}" fill="#e9eef6"/>
${STAR(36, 34, 2)}
<text x="96" y="68" font-family="${SANS}" font-size="44" fill="#1f1f1f">AdsAuto_<tspan fill="#1a73e8">runner</tspan></text>
<text x="${W - 36}" y="52" text-anchor="end" font-family="${FONT}" font-size="13" fill="#5f6368">${RUNNERS.length} scripts · ${CATEGORIES.length} métiers · ${WORKFLOWS.length} workflows · règles Google 2026 · hors ligne</text>
<rect x="${W - 116}" y="64" width="80" height="24" rx="12" fill="#fdfdfe"/><text x="${W - 76}" y="80.5" text-anchor="middle" font-family="${FONT}" font-size="12" fill="#1a73e8">exécution…<animate attributeName="opacity" values="1;.35;1" dur="1.6s" repeatCount="indefinite"/></text>
${corps}
<rect x="36" y="${H - 44}" width="${W - 72}" height="30" rx="15" fill="#fdfdfe"/>
<rect x="46" y="${H - 39}" width="66" height="20" rx="10" fill="#e1ebfd"/><text x="79" y="${H - 25}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="700" fill="#1a56c4">WORKFLOWS</text>
<text x="126" y="${H - 25}" font-family="${FONT}" font-size="12" fill="#5f6368">${esc(wf)}</text>
<text x="${W - 50}" y="${H - 25}" text-anchor="end" font-family="${FONT}" font-size="12" fill="#5f6368">∇TLO · VTLO · GPL-3.0</text>
</svg>`;
writeFileSync(join(racine, 'assets/banner.svg'), banner);

/* ---------- bandeau du guide (8 étapes) ---------- */
const ETAPES = ['Choisir un script', 'Profil Projet', 'Saisir / importer', 'Exécuter', 'Exporter', 'Workflow', 'Règles Google', 'Garder la main'];
const GW = 1280, GH = 290, cell = (GW - 72) / 4, TG = ETAPES.length * 1.4;
let gs = '';
ETAPES.forEach((e, k) => {
  const cx = 36 + (k % 4) * cell, cy = 120 + Math.floor(k / 4) * 74, a = ((k * 1.4) / TG).toFixed(4), b2 = (((k + 1) * 1.4) / TG).toFixed(4);
  gs += `<rect x="${cx}" y="${cy}" width="${cell - 16}" height="58" rx="22" fill="#fdfdfe" stroke="#e3e8ef"><animate attributeName="stroke" calcMode="discrete" values="#e3e8ef;#1a73e8;#e3e8ef" keyTimes="0;${Math.max(0.0001, a)};${b2}" dur="${TG}s" repeatCount="indefinite"/></rect>`;
  gs += `<circle cx="${cx + 30}" cy="${cy + 29}" r="15" fill="#e1ebfd"/><text x="${cx + 30}" y="${cy + 34}" text-anchor="middle" font-family="${FONT}" font-size="14" font-weight="700" fill="#1a56c4">${k + 1}</text><text x="${cx + 56}" y="${cy + 34}" font-family="${SANS}" font-size="16" fill="#1f1f1f">${esc(e)}</text>`;
});
writeFileSync(join(racine, 'assets/guide.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GW} ${GH}" width="${GW}" height="${GH}" role="img" aria-label="Guide de démarrage AdsAuto_runner">${defs}<rect width="${GW}" height="${GH}" fill="#e9eef6"/>${STAR(36, 28, 2)}<text x="96" y="62" font-family="${SANS}" font-size="34" fill="#1f1f1f">Guide de démarrage · <tspan fill="#1a73e8">8 étapes</tspan></text><text x="${GW - 36}" y="58" text-anchor="end" font-family="${FONT}" font-size="14" fill="#5f6368">∇TLO · √t|o</text><text x="98" y="94" font-family="${FONT}" font-size="13" fill="#5f6368">affiché au lancement · rouvrable avec le bouton « Guide »</text>${gs}</svg>`);

/* ---------- icône ---------- */
writeFileSync(join(racine, 'assets/icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4285f4"/><stop offset=".45" stop-color="#ea4335"/><stop offset=".75" stop-color="#fbbc04"/><stop offset="1" stop-color="#34a853"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="#e9eef6"/><path d="M256 70C268 190 322 244 442 256C322 268 268 322 256 442C244 322 190 268 70 256C190 244 244 190 256 70Z" fill="url(#g)"/></svg>`);
console.log('bannières OK', RUNNERS.length, 'scripts, hauteur', H);
