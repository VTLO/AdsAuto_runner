import audit from './runners/audit.js';
import creation from './runners/creation.js';
import keywords from './runners/keywords.js';
import budget from './runners/budget.js';
import mesure from './runners/mesure.js';
import social from './runners/social.js';
import contenu from './runners/contenu.js';
import automation from './runners/automation.js';
import { REGLES, MAJ_REGLES, SOURCES_PRINCIPALES } from './data/regles-google.js';

export const CATEGORIES = [
  { id: 'audit', nom: 'Audit & conformité', ico: '🛡️' },
  { id: 'creation', nom: 'Création publicitaire', ico: '✍️' },
  { id: 'mots-cles', nom: 'Mots-clés & requêtes', ico: '🔎' },
  { id: 'budget', nom: 'Budget & enchères', ico: '💶' },
  { id: 'mesure', nom: 'Mesure & consentement', ico: '📐' },
  { id: 'social', nom: 'Social & programmatique', ico: '📣' },
  { id: 'ventes', nom: 'Prospection & ventes', ico: '🤝' },
  { id: 'contenu', nom: 'Contenu, SEO & croissance', ico: '📈' },
  { id: 'automation', nom: 'Automatisation & reporting', ico: '⚙️' },
];

const tous = [...audit, ...creation, ...keywords, ...budget, ...mesure, ...social, ...contenu, ...automation];
const vus = new Set();
tous.forEach((r) => { if (vus.has(r.id)) throw new Error('Identifiant en double : ' + r.id); vus.add(r.id); });
export const RUNNERS = tous;
export const parId = (id) => tous.find((r) => r.id === id);

// Workflows : suite de scripts exécutée sur leurs exemples ou sur les saisies du projet.
export const WORKFLOWS = [
  { id: 'wf-lancement', nom: 'Lancement de campagne Search', desc: 'Conformité, mesure, structure, budget, annonces et runbook.', etapes: ['audit-conformite-google', 'consent-mode', 'structure-compte', 'seuil-rentabilite', 'rsa-builder', 'negatifs-builder', 'runbook-campagne'] },
  { id: 'wf-audit', nom: 'Audit complet de compte', desc: 'Checklist, campagnes, termes, tracking et page de destination.', etapes: ['audit-checklist', 'audit-campagnes-csv', 'ngram-termes', 'ecart-tracking', 'audit-landing', 'rapport-hebdo'] },
  { id: 'wf-mesure', nom: 'Mise en conformité mesure', desc: 'Consent Mode v2, UTM, dataLayer, conversions hors ligne, hachage.', etapes: ['consent-mode', 'utm-builder', 'datalayer-ecommerce', 'ga4-evenements', 'hash-conversions', 'impact-consentement'] },
  { id: 'wf-creatif', nom: 'Atelier créatif', desc: 'Annonces, PMax, social, matrice de variantes, plan de test.', etapes: ['rsa-builder', 'pmax-assets', 'textes-social', 'matrice-variantes', 'plan-test-creatif', 'specs-creatives'] },
  { id: 'wf-croissance', nom: 'Contenu & croissance', desc: 'Brief SEO, JSON-LD, llms.txt, calendrier éditorial, priorisation.', etapes: ['brief-contenu', 'seo-onpage', 'schema-jsonld', 'llms-aeo', 'calendrier-editorial', 'priorisation-ice-rice'] },
];

export const exporterTexte = (res) => {
  const L = [];
  (res.resume || []).forEach((k) => L.push(`${k.l} : ${k.v}`));
  (res.sections || []).forEach((s) => {
    if (!s) return; L.push('', '## ' + (s.titre || ''));
    if (s.t === 'table') { L.push(s.cols.join(' | ')); s.rows.forEach((r) => L.push(r.join(' | '))); }
    else if (s.t === 'liste') s.items.forEach((x) => L.push('- ' + (typeof x === 'string' ? x : x.txt)));
    else if (s.t === 'code' || s.t === 'texte') L.push(s.txt ?? s.code ?? '');
  });
  return L.join('\n');
};

export { REGLES, MAJ_REGLES, SOURCES_PRINCIPALES };
