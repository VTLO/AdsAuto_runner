// Entrée « une ligne » : extraction locale (expressions régulières, sans IA) puis exécution séquentielle des scripts.
const nombre = (s) => { const x = String(s).replace(/[\s\u00a0]/g, '').replace(',', '.'); const n = parseFloat(x); return Number.isFinite(n) ? n : null; };

export function analyserLigne(txt) {
  const t = String(txt || '').trim(), o = {};
  if (!t) return o;
  const urlM = t.match(/https?:\/\/[^\s,;]+|\b(?:[a-z0-9-]+\.)+(?:fr|com|net|io|eu|org|shop|store)\b(?:\/[^\s,;]*)?/i);
  if (urlM) o.site = /^https?:/i.test(urlM[0]) ? urlM[0] : 'https://' + urlM[0];
  const sans = t.replace(urlM ? urlM[0] : '', ' ');
  let m;
  if ((m = sans.match(/(?:cpa|co[uû]t par (?:lead|client|acquisition|conversion))[^\d]{0,18}(\d[\d\s.,]*)/i))) o.cpa_cible = nombre(m[1]);
  if ((m = sans.match(/panier(?: moyen)?[^\d]{0,12}(\d[\d\s.,]*)/i))) o.panier_moyen = nombre(m[1]);
  if ((m = sans.match(/marge[^\d]{0,12}(\d+[.,]?\d*)\s*%/i))) o.marge_pct = nombre(m[1]);
  if ((m = sans.match(/(?:taux de conv\w*|conversion)[^\d]{0,12}(\d+[.,]?\d*)\s*%/i))) o.taux_conv_pct = nombre(m[1]);
  const sansAutres = sans.replace(/(?:cpa|co[uû]t par \w+|panier(?: moyen)?|marge)[^\d]{0,18}\d[\d\s.,]*\s*(?:€|euros?|%)?/gi, ' ');
  if ((m = sansAutres.match(/(?:budget[^\d]{0,15})?(\d[\d\s.,]*)\s*(?:€|euros?)\s*(?:\/\s*mois|par mois|mensuel\w*)?/i)) || (m = sansAutres.match(/budget[^\d]{0,15}(\d[\d\s.,]*)/i))) o.budget_mensuel = nombre(m[1]);
  if ((m = sans.match(/(?:^|[\s,;])(?:à|sur|près de|autour de|vers)\s+([A-ZÀ-Ý][\p{L}'’-]+(?:[ -][A-ZÀ-Ý][\p{L}'’-]+){0,2})/u))) o.ville = m[1].trim();
  const seg = t.split(/\s*[,;|—–]\s+|\s*[,;|]\s*/).map((x) => x.trim()).filter(Boolean);
  const nom = seg.find((x) => !/\d/.test(x) && !/https?:|\.(fr|com|net|io|eu|org)\b/i.test(x) && x.split(/\s+/).length <= 5 && !/^(?:à|a|sur)\s/i.test(x));
  if (nom) o.entreprise = nom;
  const act = seg.find((x) => x !== nom && !/\d/.test(x) && !/https?:|\.(fr|com|net|io|eu|org)\b/i.test(x));
  if (act) o.activite = act;
  return o;
}

export const LIBELLES = { entreprise: 'Entreprise', activite: 'Activité', ville: 'Ville', site: 'Site', budget_mensuel: 'Budget/mois', cpa_cible: 'CPA cible', marge_pct: 'Marge', panier_moyen: 'Panier', taux_conv_pct: 'Conversion' };
export const formaterValeur = (k, v) => (k === 'budget_mensuel' || k === 'cpa_cible' || k === 'panier_moyen' ? v + ' €' : k === 'marge_pct' || k === 'taux_conv_pct' ? v + ' %' : String(v));

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const ATTENTE = { fluide: 120, rapide: 40, instantane: 0 };

/** Exécute tous les scripts, dans l'ordre des métiers. Les callbacks pilotent la scène et l'interface en temps réel. */
export async function lancerPipeline({ runners, valeursPour, vitesse = 'fluide', onStart, onDone, onFin, arret }) {
  const debut = performance.now(), res = [];
  let i = 0;
  for (const r of runners) {
    if (arret?.()) break;
    onStart?.(r, i, runners.length);
    const t0 = performance.now(); let sortie = null, erreur = null;
    try { sortie = await r.run(structuredClone(valeursPour(r))); } catch (e) { erreur = String(e.message || e); }
    const dur = performance.now() - t0;
    res.push({ r, sortie, erreur, dur });
    const reste = (ATTENTE[vitesse] ?? 120) - dur; if (reste > 0) await dormir(reste);
    onDone?.(r, i, runners.length, erreur ? null : sortie, erreur);
    i++;
  }
  onFin?.(res, performance.now() - debut);
  return res;
}
