import { createScene } from './scene.js';
import { analyserLigne, LIBELLES, formaterValeur, lancerPipeline } from './pipeline.js';
import { CATEGORIES, RUNNERS, WORKFLOWS, parId, exporterTexte, REGLES, MAJ_REGLES, SOURCES_PRINCIPALES } from '../core/registry.js';

const $ = (s, r = document) => r.querySelector(s);
const h = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) { if (n === 'class') e.className = v; else if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (v !== false && v != null) e.setAttribute(n, v); } k.flat().forEach((c) => c != null && e.append(c.nodeType ? c : document.createTextNode(c))); return e; };
const store = { get(k, d) { try { const v = localStorage.getItem('aar_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('aar_' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } } };

let projet = store.get('projet', { entreprise: '', site: '', ville: '', budget_mensuel: 3000, cpa_cible: 30, marge_pct: 40, panier_moyen: 80, taux_conv_pct: 3 });
const PROJ_CHAMPS = [['entreprise', 'Entreprise'], ['site', 'Site web (https://…)'], ['ville', 'Ville / zone'], ['budget_mensuel', 'Budget mensuel Ads (€)'], ['cpa_cible', 'CPA cible (€)'], ['marge_pct', 'Marge brute (%)'], ['panier_moyen', 'Panier moyen (€)'], ['taux_conv_pct', 'Taux de conversion (%)']];

const etat = (t, run) => { const e = $('#h-etat'); if (e) e.textContent = run ? 'exécution…' : 'prêt'; const x = $('#t-txt'); if (x && t) x.textContent = t; };
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }

function download(nom, txt, mime = 'text/plain', bin) {
  const data = bin || new TextEncoder().encode(txt);
  try {
    if (window.AndroidBridge && window.AndroidBridge.saveFile) { let s = ''; const u = data; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); window.AndroidBridge.saveFile(nom, mime, btoa(s)); return; }
  } catch { /* repli navigateur */ }
  const a = h('a', { href: URL.createObjectURL(new Blob([data], { type: mime })), download: nom }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Téléchargé : ' + nom);
}
async function copier(txt) { try { await navigator.clipboard.writeText(txt); toast('Copié'); } catch { const t = h('textarea'); t.value = txt; document.body.append(t); t.select(); try { document.execCommand('copy'); toast('Copié'); } catch { toast('Copie impossible'); } t.remove(); } }

// ZIP (méthode « stockée », sans dépendance)
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (u) => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  const w16 = (v, x) => v.setUint16(0, x, true);
  files.forEach(({ nom, txt }) => { const n = enc.encode(nom), d = enc.encode(txt), c = crc32(d); const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint32(14, c, true); lh.setUint32(18, d.length, true); lh.setUint32(22, d.length, true); lh.setUint16(26, n.length, true); parts.push(new Uint8Array(lh.buffer), n, d);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint32(16, c, true); ch.setUint32(20, d.length, true); ch.setUint32(24, d.length, true); ch.setUint16(28, n.length, true); ch.setUint32(42, off, true); cen.push(new Uint8Array(ch.buffer), n); off += 30 + n.length + d.length; });
  const cl = cen.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); w16(new DataView(end.buffer, 8), files.length); w16(new DataView(end.buffer, 10), files.length); end.setUint32(12, cl, true); end.setUint32(16, off, true);
  const all = [...parts, ...cen, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0; all.forEach((b) => { out.set(b, p); p += b.length; }); return out;
}

/* ---------- rendu des résultats ---------- */
function rendreSection(s) {
  if (!s) return null;
  const t = s.titre ? h('h2', {}, s.titre) : null;
  if (s.t === 'table') return h('div', {}, t, h('div', { class: 'tw' }, h('table', {}, h('thead', {}, h('tr', {}, s.cols.map((c) => h('th', {}, c)))), h('tbody', {}, s.rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, String(c ?? ''))))))), s.note ? h('p', { class: 'src' }, s.note) : null));
  if (s.t === 'liste') return h('div', {}, t, h('ul', { class: 'l' }, s.items.map((x) => h('li', { class: x.e || '' }, x.txt, x.fix ? h('div', { class: 'src' }, '→ ' + x.fix) : null))));
  if (s.t === 'code') return h('div', {}, t, h('pre', {}, s.txt), h('div', { class: 'tools' }, h('button', { class: 'b', onclick: () => copier(s.txt) }, 'Copier')));
  if (s.t === 'texte') return h('div', {}, t, h('div', { style: 'white-space:pre-wrap' }, s.txt));
  if (s.t === 'score') return h('div', {}, t, h('div', { class: 'bar' }, h('i', { style: `width:${Math.min(100, (s.valeur / s.max) * 100)}%` })), h('p', {}, `${Math.round(s.valeur)} / ${s.max}`), s.detail?.length ? h('ul', { class: 'l' }, s.detail.map((d) => h('li', {}, typeof d === 'string' ? d : (d.txt ?? d.nom + ' : ' + d.v)))) : null);
  if (s.t === 'kpis') return h('div', { class: 'kp' }, s.items.map((k) => h('div', { class: 'k ' + (k.e || '') }, h('small', {}, k.l), h('b', {}, String(k.v)))));
  return null;
}
function rendreResultat(res) {
  const box = h('div', {}, h('div', { class: 'kp' }, (res.resume || []).map((k) => h('div', { class: 'k ' + (k.e || '') }, h('small', {}, k.l), h('b', {}, String(k.v))))), (res.sections || []).map((s) => h('div', { class: 'card' }, rendreSection(s))));
  const tools = h('div', { class: 'tools' }, h('button', { class: 'b', onclick: () => copier(exporterTexte(res)) }, 'Copier le résultat'), h('button', { class: 'b', onclick: () => download('resultat.txt', exporterTexte(res)) }, 'Télécharger (.txt)'), (res.exports || []).map((e) => h('button', { class: 'b p', onclick: () => download(e.nom, e.txt, e.mime) }, '⬇ ' + e.nom)));
  box.append(tools); return box;
}

/* ---------- formulaires ---------- */
const optVal = (o) => (Array.isArray(o) ? o[0] : o), optLib = (o) => (Array.isArray(o) ? o[1] : o);
function champ(c, valeurs) {
  const v = valeurs[c.id] ?? ''; let el;
  if (c.type === 'textarea' || c.type === 'csv') { el = h('textarea', { rows: c.rows || (c.type === 'csv' ? 7 : 4), spellcheck: 'false' }); el.value = v; el.oninput = () => (valeurs[c.id] = el.value); }
  else if (c.type === 'select') { el = h('select', {}, c.options.map((o) => h('option', { value: optVal(o) }, optLib(o)))); el.value = v || c.defaut || optVal(c.options[0]); valeurs[c.id] = el.value; el.onchange = () => (valeurs[c.id] = el.value); }
  else if (c.type === 'checks') { const m = (valeurs[c.id] ||= {}); const wrap = h('div', {}, c.items.map((it) => { const s = h('select', {}, [['o', 'Oui'], ['n', 'Non'], ['x', 'S.O.']].map(([a, b]) => h('option', { value: a }, b))); s.value = m[it.id] || 'n'; m[it.id] = s.value; s.onchange = () => (m[it.id] = s.value); return h('div', { class: 'chk' }, h('div', {}, it.domaine ? h('span', { class: 'tag' }, it.domaine + (it.sev ? ' · ' + it.sev : '')) : null, ' ', it.txt), s); })); return h('div', { class: 'f' }, h('label', {}, c.label), wrap); }
  else { el = h('input', { type: c.type === 'number' ? 'text' : 'text', inputmode: c.type === 'number' ? 'decimal' : null }); el.value = v; el.oninput = () => (valeurs[c.id] = el.value); }
  return h('div', { class: 'f' }, h('label', {}, c.label), el);
}
function valeursInitiales(r) { const o = {}; r.champs.forEach((c) => { let v = c.defaut ?? ''; if (c.depuis && projet[c.depuis] !== '' && projet[c.depuis] != null) v = projet[c.depuis]; o[c.id] = c.type === 'checks' ? {} : v; }); return o; }

/* ---------- vues ---------- */
const vue = $('#vue');
let sceneCourante = null, arretPipeline = false;
function quitterScene() { arretPipeline = true; if (sceneCourante) { sceneCourante.destroy(); sceneCourante = null; } }
function vueSet(...n) { quitterScene(); vue.replaceChildren(...n); }
const sombre = () => document.documentElement.classList.contains('sombre');
const CAT_COL = { audit: '#34a853', creation: '#ea4335', 'mots-cles': '#4285f4', budget: '#f9ab00', mesure: '#12b5cb', social: '#a142f4', ventes: '#fa7b17', contenu: '#5bb974', automation: '#669df6' };
const EXEMPLE_LIGNE = 'Plomberie Alpes, plombier à Grenoble, plomberie-alpes.fr, 1 500 €/mois, CPA cible 30 €';
const fmtDur = (ms) => (ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1).replace('.', ',') + ' s');

function rapportMd(res, pj) {
  const L = ['# Rapport projet : ' + (pj.entreprise || 'AdsAuto_runner'), '', Object.entries(LIBELLES).filter(([k]) => pj[k] !== '' && pj[k] != null).map(([k, l]) => `- ${l} : ${formaterValeur(k, pj[k])}`).join('\n'), ''];
  CATEGORIES.forEach((c) => { const x = res.filter((r) => r.r.cat === c.id); if (!x.length) return; L.push('## ' + c.nom, ''); x.forEach((r) => { L.push('### ' + r.r.nom, ''); L.push(r.sortie ? exporterTexte(r.sortie) : 'Saisie à corriger : ' + r.erreur, ''); }); });
  return L.join('\n');
}

function accueil() {
  quitterScene(); arretPipeline = false; marquer('accueil');
  const ligne = h('input', { class: 'ligne', placeholder: EXEMPLE_LIGNE, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Décrivez votre projet en une ligne' });
  ligne.value = store.get('ligne', '');
  const chips = h('div', { class: 'chips' });
  const bouton = h('button', { class: 'b p go', type: 'submit' }, '▶ Lancer le pipeline');
  const canvas = h('canvas', { id: 'scene' });
  const barre = h('i'), hudTxt = h('span', { class: 't' }, 'Décrivez votre projet puis lancez : les ' + RUNNERS.length + ' scripts s\'exécutent en direct.'), hudN = h('span', { class: 'n' }, '0 / ' + RUNNERS.length);
  const vit = h('select', { 'aria-label': 'Vitesse' }, [['fluide', 'Fluide (~8 s)'], ['rapide', 'Rapide (~3 s)'], ['instantane', 'Instantané']].map(([v, l]) => h('option', { value: v }, l)));
  vit.value = store.get('vitesse', 'fluide'); vit.onchange = () => store.set('vitesse', vit.value);
  const stop = h('button', { class: 'b', type: 'button', style: 'display:none', onclick: () => { arretPipeline = true; } }, '■ Arrêter');
  const form = h('form', { class: 'uneligne', onsubmit: (e) => { e.preventDefault(); lancer(); } }, h('span', { class: 'spark-mini' }, '✦'), ligne, bouton);
  const stage = h('section', { class: 'stage' }, canvas, form, chips, h('div', { class: 'hud' }, h('div', { class: 'hl' }, hudN, hudTxt), h('div', { class: 'hr2' }, vit, stop), h('div', { class: 'pb' }, barre)));
  const resultat = h('div', { id: 'resultat' });
  vueSet(h('button', { class: 'b menu', onclick: () => $('aside').classList.add('on') }, '☰ Menu'), stage, resultat);
  const sc = createScene(canvas, { sombre }); sceneCourante = sc;
  sc.setCats(CATEGORIES.map((c) => ({ id: c.id, nom: c.nom, col: CAT_COL[c.id] || '#4285f4', scripts: RUNNERS.filter((r) => r.cat === c.id).map((r) => r.id) })));
  const majChips = () => { const d = analyserLigne(ligne.value); chips.replaceChildren(...Object.keys(LIBELLES).filter((k) => d[k] != null && d[k] !== '').map((k) => h('span', { class: 'chip' }, h('small', {}, LIBELLES[k]), formaterValeur(k, d[k])))); return d; };
  ligne.oninput = majChips; majChips();
  $('aside').classList.remove('on');
  let enCours = false;
  async function lancer() {
    if (enCours) return; enCours = true; arretPipeline = false;
    const d = majChips(); Object.assign(projet, d); store.set('projet', projet); store.set('ligne', ligne.value);
    sc.reinit(); sc.setRunning(true); sc.setEtat('marche'); resultat.replaceChildren(); bouton.disabled = true; stop.style.display = ''; barre.style.width = '0%';
    const ordre = CATEGORIES.flatMap((c) => RUNNERS.filter((r) => r.cat === c.id)), idx = {};
    ordre.forEach((r) => { const l = (idx[r.cat] ||= []); l.push(r.id); });
    etat('pipeline : exécution…', true);
    const res = await lancerPipeline({ runners: ordre, vitesse: vit.value, arret: () => arretPipeline,
      valeursPour: (r) => { const v = valeursInitiales(r); Object.keys(r.exemple).forEach((k) => { const c = r.champs.find((x) => x.id === k); if (!(c && c.depuis && projet[c.depuis] !== '' && projet[c.depuis] != null)) v[k] = r.exemple[k]; }); return v; },
      onStart: (r, i, n) => { sc.demarrer(r.cat, idx[r.cat].indexOf(r.id)); hudN.textContent = `${i + 1} / ${n}`; hudTxt.textContent = r.nom; etat(`${r.id}(projet) · calcul local`, true); },
      onDone: (r, i, n, out, err) => { sc.terminer(r.cat, idx[r.cat].indexOf(r.id), !err); sc.setProgress((i + 1) / n); barre.style.width = ((i + 1) / n) * 100 + '%'; } });
    sc.setRunning(false); sc.setEtat('termine'); enCours = false; bouton.disabled = false; stop.style.display = 'none';
    const ko = res.filter((x) => x.erreur).length, total = res.reduce((a, x) => a + x.dur, 0);
    hudTxt.textContent = arretPipeline ? 'Arrêté' : `Terminé : ${res.length - ko} scripts exécutés${ko ? ', ' + ko + ' à corriger' : ''}`;
    etat(`pipeline terminé · ${res.length} scripts`);
    if (!arretPipeline) rendreBilan(resultat, res, total, lancer);
  }
}
function rendreBilan(zone, res, calc, relancer) {
  const ko = res.filter((x) => x.erreur).length;
  const md = rapportMd(res, projet);
  const fichiers = [{ nom: '00-rapport-projet.md', txt: md }];
  res.forEach((x, k) => { if (!x.sortie) return; const id = String(k + 1).padStart(2, '0') + '-' + x.r.id; fichiers.push({ nom: id + '/resultat.txt', txt: exporterTexte(x.sortie) }); (x.sortie.exports || []).forEach((e) => fichiers.push({ nom: id + '/' + e.nom, txt: e.txt })); });
  const kp = h('div', { class: 'kp' }, [['Scripts exécutés', `${res.length - ko} / ${res.length}`, ko ? 'warn' : 'ok'], ['Temps de calcul', fmtDur(calc), 'ok'], ['Fichiers produits', fichiers.length, ''], ['Données envoyées', '0 octet', 'ok']].map(([l, v, e]) => h('div', { class: 'k ' + e }, h('small', {}, l), h('b', {}, String(v)))));
  const outils = h('div', { class: 'tools' }, h('button', { class: 'b p', onclick: () => download('AdsAuto_runner-pack.zip', '', 'application/zip', zip(fichiers)) }, '⬇ Pack complet (.zip)'), h('button', { class: 'b', onclick: () => copier(md) }, 'Copier le rapport'), h('button', { class: 'b', onclick: () => download('rapport-projet.md', md, 'text/markdown') }, 'Rapport (.md)'), h('button', { class: 'b', onclick: relancer }, '↻ Relancer'));
  const grille = h('div', { class: 'bilan' }, CATEGORIES.map((c) => { const x = res.filter((r) => r.r.cat === c.id); if (!x.length) return null; return h('div', { class: 'bc', style: `--c:${CAT_COL[c.id]}` }, h('h3', {}, h('i'), c.nom, h('small', {}, x.length)), x.map((r) => { const k = r.sortie?.resume?.[0]; return h('button', { class: 'br', onclick: () => ouvrirRunner(r.r.id) }, h('span', {}, r.r.nom.replace(/\s*\(.*?\)\s*/g, ' ').trim()), h('em', { class: k?.e || '' }, k ? `${k.l} : ${k.v}` : r.erreur ? 'à corriger' : '')); })); }));
  zone.replaceChildren(h('h2', {}, 'Résultat du pipeline'), kp, outils, grille); zone.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function ouvrirRunner(id) {
  const r = parId(id); store.set('dernier', id); marquer(id);
  const val = valeursInitiales(r), sortie = h('div', {}), form = h('div', { class: 'card' });
  const dessiner = () => { form.replaceChildren(...r.champs.map((c) => champ(c, val))); };
  dessiner();
  const lancer = async () => { sortie.replaceChildren(h('p', { class: 'src' }, 'Calcul…')); etat(`${r.id}(…) · calcul local`, true); try { const res = await r.run(structuredClone(val)); etat(`${r.id} → ${(res.resume || []).slice(0, 2).map((k) => k.l + ' ' + k.v).join(' · ')}`); sortie.replaceChildren(rendreResultat(res)); sortie.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { sortie.replaceChildren(h('div', { class: 'card' }, h('b', {}, 'Saisie à corriger'), h('p', {}, String(e.message || e)))); } };
  vueSet(h('button', { class: 'b menu', onclick: () => $('aside').classList.add('on') }, '☰ Menu'), h('h1', {}, r.nom), h('p', {}, r.desc), h('p', { class: 'src' }, 'Recodé depuis : ' + r.source + ' · exécution locale, sans IA ni réseau'), form,
    h('div', { class: 'tools' }, h('button', { class: 'b p', onclick: lancer }, '▶ Exécuter'), h('button', { class: 'b', onclick: () => { Object.assign(val, structuredClone(r.exemple)); dessiner(); lancer(); } }, 'Charger l\'exemple'), h('button', { class: 'b', onclick: () => { Object.assign(val, valeursInitiales(r)); dessiner(); sortie.replaceChildren(); } }, 'Réinitialiser'), r.champs.some((c) => c.type === 'csv') ? h('button', { class: 'b', onclick: () => importerCSV(r, val, dessiner) }, 'Importer un fichier CSV') : null), sortie);
  $('aside').classList.remove('on'); window.scrollTo(0, 0); $('main').scrollTop = 0;
}
function importerCSV(r, val, redessiner) {
  const i = h('input', { type: 'file', accept: '.csv,.tsv,.txt' }); i.onchange = async () => { const f = i.files[0]; if (!f) return; const t = await f.text(); const c = r.champs.find((x) => x.type === 'csv'); val[c.id] = t; redessiner(); toast('Fichier chargé : ' + f.name); }; i.click();
}
function ouvrirWorkflow(w) {
  const sortie = h('div', {});
  const lancer = async () => {
    sortie.replaceChildren(h('p', { class: 'src' }, 'Exécution du workflow…')); const fichiers = [], blocs = [];
    for (const id of w.etapes) { const r = parId(id), v = valeursInitiales(r); Object.keys(r.exemple).forEach((k) => { const c = r.champs.find((x) => x.id === k); if (!(c && c.depuis && projet[c.depuis] !== '' && projet[c.depuis] != null)) v[k] = r.exemple[k]; }); let res; try { res = await r.run(structuredClone(v)); } catch (e) { blocs.push(h('div', { class: 'card' }, h('h2', {}, r.nom), h('p', {}, 'Saisie à corriger : ' + e.message))); continue; } blocs.push(h('div', {}, h('h2', {}, '▸ ' + r.nom), rendreResultat(res))); fichiers.push({ nom: `${String(fichiers.length + 1).padStart(2, '0')}-${id}.txt`, txt: exporterTexte(res) }); (res.exports || []).forEach((e) => fichiers.push({ nom: `${String(fichiers.length + 1).padStart(2, '0')}-${e.nom}`, txt: e.txt })); }
    const bar = h('div', { class: 'tools' }, h('button', { class: 'b p', onclick: () => download(`${w.id}.zip`, '', 'application/zip', zip(fichiers)) }, '⬇ Pack ZIP (' + fichiers.length + ' fichiers)'));
    sortie.replaceChildren(bar, ...blocs);
  };
  vueSet(h('button', { class: 'b menu', onclick: () => $('aside').classList.add('on') }, '☰ Menu'), h('h1', {}, 'Workflow · ' + w.nom), h('p', {}, w.desc), h('div', { class: 'card' }, h('ul', { class: 'l' }, w.etapes.map((id) => h('li', {}, parId(id).nom))), h('p', { class: 'src' }, 'Les scripts utilisent le profil Projet puis, à défaut, leurs données d\'exemple.')), h('div', { class: 'tools' }, h('button', { class: 'b p', onclick: lancer }, '▶ Exécuter le workflow')), sortie);
  $('aside').classList.remove('on'); marquer('wf:' + w.id);
}
function ouvrirRegles() {
  const rows = REGLES.map((r) => [r.titre, r.domaine, r.statut, r.depuis, r.fiabilite, r.resume, r.action]);
  vueSet(h('button', { class: 'b menu', onclick: () => $('aside').classList.add('on') }, '☰ Menu'), h('h1', {}, 'Règles Google intégrées'), h('p', {}, `Mises à jour le ${MAJ_REGLES}. Les règles de fiabilité « secondaire » ou « à confirmer » proviennent de sources non officielles : vérifiez-les dans l'aide Google avant d'agir.`), h('div', { class: 'card' }, h('div', { class: 'tw' }, h('table', {}, h('thead', {}, h('tr', {}, ['Règle', 'Domaine', 'Statut', 'Depuis', 'Fiabilité', 'Résumé', 'Action'].map((c) => h('th', {}, c)))), h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, String(c)))))))), h('h2', {}, 'Sources principales'), h('ul', { class: 'l' }, SOURCES_PRINCIPALES.map((s) => h('li', {}, Array.isArray(s) ? `${s[0]} — ${s[1]}` : String(s))))));
  $('aside').classList.remove('on'); marquer('regles');
}
function ouvrirProjet() {
  const m = $('#m-projet .body'); m.replaceChildren(h('h2', {}, 'Profil Projet'), h('p', { class: 'src' }, 'Pré-remplit les scripts. Stocké uniquement sur cet appareil.'), h('div', { class: 'grid' }, PROJ_CHAMPS.map(([k, l]) => { const i = h('input', {}); i.value = projet[k] ?? ''; i.oninput = () => (projet[k] = i.value); return h('div', { class: 'f' }, h('label', {}, l), i); })), h('div', { class: 'tools' }, h('button', { class: 'b p', onclick: () => { store.set('projet', projet); $('#m-projet').classList.remove('on'); toast('Profil enregistré'); } }, 'Enregistrer'), h('button', { class: 'b', onclick: () => $('#m-projet').classList.remove('on') }, 'Fermer')));
  $('#m-projet').classList.add('on');
}

/* ---------- guide au lancement ---------- */
const ETAPES = [['Décrivez votre projet en une ligne', 'Nom, activité, ville, site, budget, CPA cible : l\'application extrait ces données localement et lance les 64 scripts en direct.'], ['Suivez le pipeline en 3D', 'Chaque métier est une planète, chaque script un satellite qui s\'allume quand il se termine. Le bilan final regroupe tous les résultats.'], ['Saisissez ou importez vos données', 'Collez un export CSV de Google Ads / Meta / GA4 ou chargez un fichier. « Charger l\'exemple » montre un cas complet.'], ['Exécutez', 'Le calcul est instantané et local : aucune IA, aucun envoi de données, aucun compte.'], ['Exportez', 'Copiez, téléchargez en .txt / .csv, ou importez le CSV dans Google Ads Editor.'], ['Enchaînez avec un workflow', 'Lancement, audit complet, conformité mesure : plusieurs scripts d\'un coup, avec pack ZIP.'], ['Vérifiez la conformité', 'L\'onglet « Règles Google » liste chaque règle 2026, sa date, sa fiabilité et l\'action à mener.'], ['Gardez la main', 'Rien n\'est publié pour vous : vous relisez puis importez dans vos comptes publicitaires.']];
function guide() {
  const hero = `<svg viewBox="0 0 960 170" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sp2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4285f4"/><stop offset=".45" stop-color="#ea4335"/><stop offset=".75" stop-color="#fbbc04"/><stop offset="1" stop-color="#34a853"/></linearGradient></defs><path fill="url(#sp2)" transform="translate(40 40) scale(2)" d="M12 0C12.6 6.6 17.4 11.4 24 12C17.4 12.6 12.6 17.4 12 24C11.4 17.4 6.6 12.6 0 12C6.6 11.4 11.4 6.6 12 0Z"><animateTransform attributeName="transform" type="translate" values="0 0;0 0" dur="1s" repeatCount="indefinite" additive="sum"/></path><text x="104" y="76" font-family="Google Sans,Inter,system-ui,sans-serif" font-size="42" fill="currentColor" style="fill:var(--tx)">AdsAuto_<tspan style="fill:var(--bl)">runner</tspan></text><text x="106" y="108" font-family="Google Sans Mono,ui-monospace,monospace" font-size="14" style="fill:var(--mu)">Guide de démarrage · 8 étapes · 64 scripts · règles Google 2026</text><rect x="106" y="126" width="240" height="6" rx="3" style="fill:var(--track)"/><rect x="106" y="126" width="60" height="6" rx="3" style="fill:var(--bl)"><animate attributeName="width" values="30;240;30" dur="4s" repeatCount="indefinite"/></rect><text x="920" y="150" text-anchor="end" font-family="Google Sans Mono,monospace" font-size="12" style="fill:var(--mu)">∇TLO · √t|o</text></svg>`;
  const m = $('#m-guide'); const box = $('.box', m);
  box.replaceChildren(h('div', { class: 'hero', html: null }), h('div', { class: 'body' }, h('div', { class: 'steps' }, ETAPES.map(([t, d]) => h('div', { class: 'st' }, h('b', {}, t), h('span', {}, d)))), h('div', { class: 'tools', style: 'margin-top:16px' }, h('button', { class: 'b p', onclick: () => m.classList.remove('on') }, 'Commencer'), h('button', { class: 'b', onclick: () => { store.set('guide_masque', true); m.classList.remove('on'); toast('Guide masqué au lancement (bouton « Guide »)'); } }, 'Ne plus afficher au lancement'))));
  $('.hero', box).innerHTML = hero; m.classList.add('on');
}

/* ---------- menu ---------- */
function menu() {
  const nav = $('nav'), q = ($('#q').value || '').trim().toLowerCase(); nav.replaceChildren();
  nav.append(h('button', { class: 'it', 'data-id': 'accueil', onclick: accueil }, '✦ Pipeline du projet'));
  nav.append(h('div', { class: 'cat' }, 'Workflows'));
  WORKFLOWS.filter((w) => !q || w.nom.toLowerCase().includes(q)).forEach((w) => nav.append(h('button', { class: 'it', 'data-id': 'wf:' + w.id, onclick: () => ouvrirWorkflow(w) }, '⛓ ' + w.nom)));
  CATEGORIES.forEach((c) => { const L = RUNNERS.filter((r) => r.cat === c.id && (!q || (r.nom + ' ' + r.desc + ' ' + r.source).toLowerCase().includes(q))); if (!L.length) return; nav.append(h('div', { class: 'cat' }, c.ico + ' ' + c.nom + ' · ' + L.length)); L.forEach((r) => nav.append(h('button', { class: 'it', 'data-id': r.id, onclick: () => ouvrirRunner(r.id) }, r.nom))); });
}
function marquer(id) { document.querySelectorAll('.it').forEach((b) => b.classList.toggle('on', b.dataset.id === id)); }

const appliquerTheme = (sombre) => { document.documentElement.classList.toggle('sombre', sombre); };
appliquerTheme(store.get('sombre', false));
$('#b-theme').onclick = () => { const s = !document.documentElement.classList.contains('sombre'); appliquerTheme(s); store.set('sombre', s); };
$('#h-info').textContent = `${RUNNERS.length} scripts · 0 octet envoyé`;
$('#q').oninput = menu; $('#b-guide').onclick = guide; $('#b-projet').onclick = ouvrirProjet; $('#b-regles').onclick = ouvrirRegles;
document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('on'); }));
menu();
accueil();
if (!store.get('guide_masque', false)) guide();
window.__AAR = { RUNNERS, WORKFLOWS, ouvrirRunner };
