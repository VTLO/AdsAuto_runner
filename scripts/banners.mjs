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
const defs = `<defs><linearGradient id="sp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4285f4"/><stop offset=".45" stop-color="#ea4335"/><stop offset=".75" stop-color="#fbbc04"/><stop offset="1" stop-color="#34a853"/></linearGradient><filter id="sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#3c4043" flood-opacity=".10"/></filter></defs>`;
const PILL = [['#e1ebfd', '#1a56c4'], ['#ece3fb', '#6d3fc0'], ['#dcf3e3', '#17713a']];

/* ---------- bannière du dépôt : tous les scripts ---------- */
const W = 1280, COLS = 3, PW = 394, GAP = 24, X0 = 36, LH = 16.5, HEAD = 596;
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

const COL = { audit: '#34a853', creation: '#ea4335', 'mots-cles': '#4285f4', budget: '#f9ab00', mesure: '#12b5cb', social: '#a142f4', ventes: '#fa7b17', contenu: '#5bb974', automation: '#669df6' };
const GLY = {
  audit: '<path d="M0-11 L10-6 V3 Q0 12 0 12 Q0 12 -10 3 V-6Z M-4 0 L-1 3 L5-3" />',
  creation: '<path d="M-8 9 L-6 3 L5-8 L9-4 L-2 7Z M-6 3 L-2 7"/>',
  'mots-cles': '<circle cx="-2" cy="-2" r="7"/><path d="M3 3 L10 10"/>',
  budget: '<circle r="10"/><path d="M4-5 Q-6-9-6 0 Q-6 9 4 5 M-8-1H3 M-8 2H3"/>',
  mesure: '<path d="M-9 9V1 M-2 9V-5 M5 9V-10" stroke-width="4"/>',
  social: '<path d="M-10-3H0L9-9V9L0 3H-10Z"/>',
  ventes: '<circle cx="-4" r="7"/><circle cx="4" r="7"/>',
  contenu: '<path d="M-10 8L-3 0 1 4 10-6 M3-6H10V1"/>',
  automation: '<circle r="5"/><path d="M0-11V-7 M0 7V11 M-11 0H-7 M7 0H11 M-8-8L-5-5 M5 5L8 8 M8-8L5-5 M-5 5L-8 8"/>',
};
const HCX = 640, HCY = 322, RO = 222, RI = 124;
let hero = `<rect x="0" y="0" width="${W}" height="${HEAD - 8}" fill="#eef2f8"/>`;
hero += `<circle cx="${HCX}" cy="${HCY}" r="${RO + 40}" fill="none" stroke="#c9d0dc" stroke-width="2"/>`;
hero += `<circle id="ro" cx="${HCX}" cy="${HCY}" r="${RO}" fill="none" stroke="#c9d0dc" stroke-width="2.4"/>`;
hero += `<circle cx="${HCX}" cy="${HCY}" r="${RI}" fill="none" stroke="#b7c0cf" stroke-width="2" stroke-dasharray="3 9"><animate attributeName="stroke-dashoffset" values="0;-48" dur="3s" repeatCount="indefinite"/></circle>`;
hero += STAR(36, 30, 1.7) + `<text x="84" y="62" font-family="${SANS}" font-size="38" fill="#1f1f1f">AdsAuto_<tspan fill="#1a73e8">runner</tspan></text>`;
hero += `<text x="${W - 36}" y="46" text-anchor="end" font-family="${FONT}" font-size="13" fill="#5f6368">${RUNNERS.length} scripts · ${CATEGORIES.length} métiers · ${WORKFLOWS.length} workflows · règles Google 2026</text><text x="${W - 36}" y="68" text-anchor="end" font-family="${FONT}" font-size="13" fill="#5f6368">une ligne de projet → pipeline complet · Android + Windows · hors ligne</text>`;
// cœur
hero += `<circle cx="${HCX}" cy="${HCY}" r="44" fill="#fdfdfe" filter="url(#sh)"/><g transform="translate(${HCX} ${HCY})"><g><animateTransform attributeName="transform" type="rotate" values="0;360" dur="6s" repeatCount="indefinite"/>${['#4285f4', '#ea4335', '#fbbc04', '#34a853'].map((c, i) => `<path d="M${(26 * Math.cos(i * Math.PI / 2 + 0.2)).toFixed(1)} ${(26 * Math.sin(i * Math.PI / 2 + 0.2)).toFixed(1)} A26 26 0 0 1 ${(26 * Math.cos((i + 1) * Math.PI / 2 - 0.2)).toFixed(1)} ${(26 * Math.sin((i + 1) * Math.PI / 2 - 0.2)).toFixed(1)}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`).join('')}</g></g>`;
hero += `<text x="${HCX}" y="${HCY + 74}" text-anchor="middle" font-family="${SANS}" font-size="17" fill="#1f1f1f">AdsAuto_runner</text><text x="${HCX}" y="${HCY + 93}" text-anchor="middle" font-family="${FONT}" font-size="11.5" fill="#5f6368">pipeline en cours</text>`;
const NT = CATEGORIES.length * 0.9;
CATEGORIES.forEach((c, i) => {
  const a = -Math.PI / 2 + Math.PI / 9 + (i / CATEGORIES.length) * 2 * Math.PI, x = HCX + RO * Math.cos(a), y = HCY + RO * Math.sin(a), col = COL[c.id], dx = Math.cos(a) > 0.05 ? 1 : -1;
  const nb = RUNNERS.filter((r) => r.cat === c.id).length, l1 = c.nom, l2 = `${nb} scripts`, pw = Math.max(l1.length * 8.2, 90) + 66, ph = 50;
  const x0 = dx > 0 ? x : x - pw, tx0 = dx > 0 ? x + 44 : x0 + 18;
  const k0 = ((i * 0.9) / NT).toFixed(4), k1 = (((i + 1) * 0.9) / NT).toFixed(4);
  hero += `<rect x="${x0}" y="${y - ph / 2}" width="${pw}" height="${ph}" rx="28" fill="${col}" fill-opacity=".12" stroke="${col}" stroke-width="1.8"/>`;
  hero += `<text x="${tx0}" y="${y - 3}" font-family="${SANS}" font-size="15" font-weight="500" fill="${col}">${esc(l1)}</text><text x="${tx0}" y="${y + 16}" font-family="${FONT}" font-size="12" fill="#5f6368">${l2}</text>`;
  hero += `<circle cx="${x}" cy="${y}" r="34" fill="none" stroke="${col}" stroke-width="2"><animate attributeName="r" values="34;34;62;62" keyTimes="0;${k0};${k1};1" dur="${NT}s" repeatCount="indefinite" calcMode="linear"/><animate attributeName="opacity" values="0;0;.9;0;0" keyTimes="0;${k0};${(+k0 + 0.002).toFixed(4)};${k1};1" dur="${NT}s" repeatCount="indefinite"/></circle>`;
  hero += `<circle cx="${x}" cy="${y}" r="32" fill="#fdfdfe" stroke="${col}" stroke-width="6" filter="url(#sh)"/><g transform="translate(${x} ${y})" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${GLY[c.id]}</g>`;
  hero += `<circle r="4.5" fill="${col}"><animateMotion dur="${(10 + (i % 3)).toFixed(1)}s" begin="${(-i * 1.1).toFixed(1)}s" repeatCount="indefinite" path="M${HCX + RO} ${HCY} A${RO} ${RO} 0 1 1 ${HCX - RO} ${HCY} A${RO} ${RO} 0 1 1 ${HCX + RO} ${HCY}"/></circle>`;
  // paquet cœur -> nœud
  hero += `<circle r="5" fill="${col}" opacity="0"><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;${k0};${(+k0 + 0.003).toFixed(4)};${(+k0 + 0.45 / NT).toFixed(4)};1" dur="${NT}s" repeatCount="indefinite"/><animateMotion dur="${NT}s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;${k0};${(+k0 + 0.45 / NT).toFixed(4)};1" path="M${HCX} ${HCY} L${x.toFixed(1)} ${y.toFixed(1)}"/></circle>`;
});

const wf = WORKFLOWS.map((w) => w.nom).join(' · ');
const H = Math.ceil(y + 52);
const banner = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="AdsAuto_runner : ${RUNNERS.length} scripts">
${defs}
<rect width="${W}" height="${H}" fill="#e9eef6"/>
${hero}
${corps}
<rect x="36" y="${H - 44}" width="${W - 72}" height="30" rx="15" fill="#fdfdfe"/>
<rect x="46" y="${H - 39}" width="66" height="20" rx="10" fill="#e1ebfd"/><text x="79" y="${H - 25}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="700" fill="#1a56c4">WORKFLOWS</text>
<text x="126" y="${H - 25}" font-family="${FONT}" font-size="12" fill="#5f6368">${esc(wf)}</text>
<text x="${W - 50}" y="${H - 25}" text-anchor="end" font-family="${FONT}" font-size="12" fill="#5f6368">∇TLO · VTLO · GPL-3.0</text>
</svg>`;
writeFileSync(join(racine, 'assets/banner.svg'), banner);

/* ---------- bandeau du guide (8 étapes) ---------- */
const ETAPES = ['Projet en une ligne', 'Pipeline en 3D', 'Saisir / importer', 'Exécuter', 'Exporter', 'Workflow', 'Règles Google', 'Garder la main'];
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
