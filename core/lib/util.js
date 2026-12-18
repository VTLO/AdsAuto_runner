// AdsAuto_runner — bibliothèque commune (auteur : VTLO). Aucun appel réseau, aucune IA : calcul pur.

export const sans = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const norm = (s) =>
  sans(s).toLowerCase().replace(/[^a-z0-9\s'\-]/g, ' ').replace(/\s+/g, ' ').trim();
export const mots = (s) => norm(s).split(' ').filter(Boolean);

/** Nombre au format FR/EN : « 1 234,56 € », « 1,234.56 », « 12 % », « -- » */
export function num(v) {
  if (typeof v === 'number') return v;
  if (v == null) return NaN;
  let s = String(v).trim().replace(/[\s\u00a0\u202f€$£%]/g, '');
  if (!s || s === '--' || s === '-') return NaN;
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc > -1 && ld > -1) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc > -1) s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  const n = parseFloat(s);
  return Number.isNaN(n) ? NaN : n;
}
export const nz = (v, d = 0) => (Number.isFinite(v) ? v : d);
export const r2 = (n) => Math.round(n * 100) / 100;
export const r1 = (n) => Math.round(n * 10) / 10;
export const pct = (a, b) => (b ? (a / b) * 100 : 0);
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const mean = (a) => (a.length ? sum(a) / a.length : 0);
export const median = (a) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const std = (a) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(sum(a.map((x) => (x - m) ** 2)) / (a.length - 1));
};
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function slope(ys) {
  const n = ys.length;
  if (n < 2) return 0;
  const mx = (n - 1) / 2, my = mean(ys);
  let nu = 0, de = 0;
  ys.forEach((y, i) => { nu += (i - mx) * (y - my); de += (i - mx) ** 2; });
  return de ? nu / de : 0;
}
export const eur = (n, d = 2, dev = '€') =>
  (Number.isFinite(n) ? n : 0).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' ' + dev;
export const nb = (n, d = 0) =>
  (Number.isFinite(n) ? n : 0).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const pc = (n, d = 1) => nb(n, d) + ' %';

/* ---------- CSV ---------- */
export function splitCSV(text, delim) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); cur = ''; rows.push(row); row = [];
    } else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
export function detectDelim(text) {
  const head = text.split(/\r?\n/).slice(0, 8).join('\n');
  const c = { ';': 0, ',': 0, '\t': 0 };
  let q = false;
  for (const ch of head) { if (ch === '"') q = !q; else if (!q && ch in c) c[ch]++; }
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
}
/** Lit un CSV (exports Google Ads inclus : lignes de titre ignorées). Retourne { head, rows, objs }. */
export function parseCSV(text, hints = []) {
  text = String(text ?? '').replace(/^\uFEFF/, '').trim();
  if (!text) return { head: [], rows: [], objs: [] };
  const all = splitCSV(text, detectDelim(text)).filter((r) => r.some((c) => String(c).trim() !== ''));
  const h = hints.map(norm);
  let hi = 0, best = -1;
  all.slice(0, 12).forEach((r, i) => {
    const cells = r.map(norm);
    const hit = h.length ? cells.filter((c) => h.some((x) => c.includes(x))).length : 0;
    const score = hit * 100 + r.filter((c) => String(c).trim() !== '').length;
    if (score > best) { best = score; hi = i; }
  });
  const head = all[hi].map((c) => String(c).trim());
  const rows = all.slice(hi + 1).filter((r) => !/^(total|totaux)/i.test(String(r[0]).trim()));
  const objs = rows.map((r) => Object.fromEntries(head.map((k, i) => [k, r[i] ?? ''])));
  return { head, rows, objs };
}
/** Trouve l'index d'une colonne selon une liste d'alias (FR/EN) */
export function col(head, ...alias) {
  const hn = head.map(norm);
  for (const a of alias) { const i = hn.indexOf(norm(a)); if (i > -1) return i; }
  for (const a of alias) { const i = hn.findIndex((c) => c.includes(norm(a))); if (i > -1) return i; }
  return -1;
}
export function toCSV(rows, delim = ',') {
  const q = (v) => {
    const s = v == null ? '' : String(v);
    return new RegExp(`["${delim}\\n\\r]`).test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return rows.map((r) => r.map(q).join(delim)).join('\r\n');
}
export const lignes = (t) => String(t ?? '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
export const uniq = (a) => [...new Set(a)];

/* ---------- Statistiques ---------- */
export function erf(x) {
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
export const phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
export function zInv(p) { // quantile loi normale (Acklam)
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  let q, r;
  if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p <= 1 - pl) { q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  q = Math.sqrt(-2 * Math.log(1 - p));
  return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
}

/* ---------- Sections de résultat (rendues par l'interface) ---------- */
export const S = {
  kpis: (items) => ({ t: 'kpis', items }),
  table: (titre, cols, rows, note) => ({ t: 'table', titre, cols, rows, note }),
  liste: (titre, items) => ({ t: 'liste', titre, items: items.map((x) => (typeof x === 'string' ? { txt: x } : x)) }),
  code: (titre, txt, lang = '') => ({ t: 'code', titre, txt, lang }),
  texte: (titre, txt) => ({ t: 'texte', titre, txt }),
  score: (titre, valeur, max, detail = []) => ({ t: 'score', titre, valeur, max, detail }),
};
export const K = (l, v, e = 'info') => ({ l, v, e });
export const sev = { critique: 4, haute: 3, moyenne: 2, basse: 1 };
export const ex = (nom, txt, mime = 'text/plain') => ({ nom, txt, mime });
export const exCSV = (nom, rows) => ({ nom, txt: '\uFEFF' + toCSV(rows), mime: 'text/csv' });

export const slug = (s) => norm(s).replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const trunc = (s, n) => {
  if (s.length <= n) return s;
  let o = s.slice(0, n + 1).replace(/\s+\S*$/, '').trim();
  while (/\s(et|à|a|de|du|des|la|le|les|en|ou|pour|sur|au|aux|un|une|—|-|:)$/i.test(o)) o = o.replace(/\s+\S+$/, '');
  return o || s.slice(0, n);
};
export const jsonX = (o) => JSON.stringify(o, null, 2);

/** Pondère un score global à partir de réponses : o=conforme, n=non conforme, x=sans objet */
export function scoreChecks(items, rep) {
  const dom = {};
  let got = 0, tot = 0;
  const constats = [];
  for (const it of items) {
    const r = rep?.[it.id] ?? 'n';
    if (r === 'x') continue;
    const p = it.poids ?? sev[it.sev] ?? 2;
    const d = (dom[it.domaine] ??= { got: 0, tot: 0 });
    d.tot += p; tot += p;
    if (r === 'o') { d.got += p; got += p; }
    else constats.push({ ...it, p });
  }
  constats.sort((a, b) => b.p - a.p);
  return { got, tot, note: tot ? Math.round((got / tot) * 100) : 0, dom, constats };
}

/** Taille d'échantillon par variante pour comparer deux proportions (test bilatéral) */
export function nProp(p1, mdeRel, alpha = 0.05, power = 0.8) {
  const p2 = p1 * (1 + mdeRel);
  const za = zInv(1 - alpha / 2), zb = zInv(power), pb = (p1 + p2) / 2;
  return Math.ceil(((za * Math.sqrt(2 * pb * (1 - pb)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2) / (p2 - p1) ** 2);
}
/** Test z de deux proportions → { z, p, lift } */
export function zTest(x1, n1, x2, n2) {
  const p1 = x1 / n1, p2 = x2 / n2, p = (x1 + x2) / (n1 + n2);
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  const z = se ? (p2 - p1) / se : 0;
  return { z, p: 2 * (1 - phi(Math.abs(z))), lift: p1 ? (p2 - p1) / p1 : NaN, p1, p2 };
}
