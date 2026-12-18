// Exécute chaque script sur ses données d'exemple et vérifie la forme du résultat.
import { RUNNERS, WORKFLOWS, parId, CATEGORIES } from '../core/registry.js';
import { analyserLigne } from '../app/pipeline.js';
let ko = 0;
{ const d = analyserLigne('Plomberie Alpes, plombier à Grenoble, plomberie-alpes.fr, 1 500 €/mois, CPA cible 30 €'); if (d.ville !== 'Grenoble' || d.budget_mensuel !== 1500 || d.cpa_cible !== 30 || d.entreprise !== 'Plomberie Alpes') { ko++; console.error('ÉCHEC analyse de la ligne', d); } }
const cats = new Set(CATEGORIES.map((c) => c.id));
for (const r of RUNNERS) {
  try {
    if (!cats.has(r.cat)) throw new Error('catégorie inconnue ' + r.cat);
    const o = await r.run(structuredClone(r.exemple));
    if (!Array.isArray(o.resume) || !Array.isArray(o.sections)) throw new Error('forme de résultat invalide');
    JSON.stringify(o);
  } catch (e) { ko++; console.error('ÉCHEC', r.id, e.message); }
}
for (const w of WORKFLOWS) for (const id of w.etapes) if (!parId(id)) { ko++; console.error('Workflow', w.id, ': script absent', id); }
console.log(`${RUNNERS.length} scripts, ${WORKFLOWS.length} workflows, ${ko} échec(s)`);
process.exit(ko ? 1 : 0);
