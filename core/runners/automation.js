// Catégorie AUTOMATISATION & REPORTING — recodage des agents : automation-governance-architect, workflow-architect,
// report-distribution-agent, data-consolidation-agent, executive-summary-generator, devops-automator, strategy/runbooks.
import { S, K, ex, exCSV, parseCSV, col, num, nz, r1, r2, pct, eur, nb, pc, sum, mean, norm, uniq, lignes, cap, slug, jsonX, scoreChecks } from '../lib/util.js';

const GQ = ['Les règles sont écrites et sans ambiguïté', 'L\'erreur est détectable automatiquement', 'L\'action est réversible', 'Aucune donnée personnelle sensible n\'est traitée', 'Un humain valide les cas limites', 'Un journal des actions est conservé', 'Un plafond (budget / volume) borne les dégâts', 'Un responsable nommé est désigné'].map((txt, k) => ({ id: 'g' + k, txt }));
const GOUV = {
  id: 'gouvernance-automation', cat: 'automation', nom: 'Gouvernance d\'une automatisation (go / no-go)', source: 'automation-governance-architect',
  desc: 'Note une automatisation candidate (valeur, risque, réversibilité, supervision) et rend un verdict : automatiser, automatiser avec validation humaine, ou ne pas automatiser.',
  champs: [
    { id: 'nom', label: 'Automatisation envisagée', type: 'text' }, { id: 'freq', label: 'Occurrences par mois', type: 'number', defaut: 40 }, { id: 'minutes', label: 'Minutes par occurrence', type: 'number', defaut: 20 },
    { id: 'checks', label: 'Questions de gouvernance (Oui / Non)', type: 'checks', items: GQ },
    { id: 'impact', label: 'Impact d\'une erreur', type: 'select', options: [['faible', 'Faible'], ['moyen', 'Moyen'], ['fort', 'Fort (argent, client, légal)']], defaut: 'moyen' },
  ],
  exemple: { nom: 'Pause automatique des annonces à CPA excessif', freq: 120, minutes: 5, checks: Object.fromEntries(GQ.map((g, k) => [g.id, [0, 1, 2, 3, 5, 6].includes(k) ? 'o' : 'n'])), impact: 'moyen' },
  run(i) {
    const items = GQ.map((g) => g.txt), ok = (k) => i.checks?.['g' + k] === 'o';
    const nbOk = GQ.filter((_, k) => ok(k)).length, h = (nz(num(i.freq)) * nz(num(i.minutes))) / 60, sc = Math.round((nbOk / items.length) * 100);
    const crit = [0, 2, 5, 6].filter((k) => !ok(k)), seuil = { faible: 50, moyen: 70, fort: 85 }[i.impact];
    const verdict = sc >= seuil && !(i.impact === 'fort' && !ok(4)) ? (i.impact === 'faible' ? 'Automatiser' : 'Automatiser avec validation humaine sur les cas limites') : 'Ne pas automatiser avant d\'avoir comblé les manques';
    return { resume: [K('Gain estimé', r1(h) + ' h / mois'), K('Maturité', sc + ' / 100', sc >= seuil ? 'ok' : 'warn'), K('Verdict', verdict, sc >= seuil ? 'ok' : 'bad')], sections: [S.liste('Manques à combler', items.filter((_, k) => !ok(k)).map((t) => ({ txt: t, e: 'warn' }))), crit.length ? S.texte('Points bloquants', 'Règles claires, réversibilité, journal et plafond sont indispensables avant de laisser tourner seul : ' + crit.map((k) => items[k]).join(' ; ')) : null].filter(Boolean), exports: [] };
  },
};

const MER = {
  id: 'cartographie-workflow', cat: 'automation', nom: 'Cartographie de workflow (Mermaid)', source: 'workflow-architect',
  desc: 'Transforme une liste d\'étapes en diagramme Mermaid avec décisions et boucles d\'erreur ; le code se colle dans tout éditeur compatible.',
  champs: [{ id: 'etapes', label: 'Étapes (une par ligne ; « ? » en fin = décision ; « > cible » après la décision)', type: 'textarea', rows: 8 }, { id: 'sens', label: 'Sens', type: 'select', options: [['TD', 'Vertical'], ['LR', 'Horizontal']], defaut: 'TD' }],
  exemple: { etapes: 'Nouveau lead reçu\nValider l\'e-mail ?\nEnrichir la fiche\nScorer le lead\nScore ≥ 70 ?\nAlerter le commercial\nNourrir par e-mail', sens: 'TD' },
  run({ etapes, sens }) {
    const E = lignes(etapes), id = (k) => 'N' + k, esc = (t) => t.replace(/["\[\]{}()]/g, '').replace(/\?$/, ' ?');
    const out = [`flowchart ${sens}`];
    E.forEach((t, k) => out.push(t.endsWith('?') ? `  ${id(k)}{"${esc(t)}"}` : `  ${id(k)}["${esc(t)}"]`));
    E.forEach((t, k) => { if (k === E.length - 1) return; if (t.endsWith('?')) { out.push(`  ${id(k)} -->|oui| ${id(k + 1)}`); out.push(`  ${id(k)} -->|non| ${id(E.length - 1)}`); } else out.push(`  ${id(k)} --> ${id(k + 1)}`); });
    out.push('  classDef dec fill:#0e1f33,stroke:#39ff88,color:#fff;', `  class ${E.map((t, k) => (t.endsWith('?') ? id(k) : null)).filter(Boolean).join(',') || id(0)} dec;`);
    const code = out.join('\n');
    return { resume: [K('Étapes', E.length), K('Décisions', E.filter((t) => t.endsWith('?')).length)], sections: [S.code('Mermaid', code, 'mermaid'), S.liste('Bonnes pratiques', ['Chaque décision a une sortie « non » explicite.', 'Ajoutez une étape de reprise sur erreur et une alerte humaine.', 'Journalisez l\'entrée et la sortie de chaque étape.'])], exports: [ex('workflow.mmd', code)] };
  },
};

const N8N = {
  id: 'n8n-modele', cat: 'automation', nom: 'Modèle de workflow n8n (JSON importable)', source: 'workflow-architect · devops-automator',
  desc: 'Génère un workflow n8n : déclencheur (planifié ou webhook) → nœuds HTTP / Code → notification, importable via « Import from file ».',
  champs: [
    { id: 'nom', label: 'Nom du workflow', type: 'text' }, { id: 'declencheur', label: 'Déclencheur', type: 'select', options: [['cron', 'Planifié (chaque jour 08:00)'], ['webhook', 'Webhook']], defaut: 'cron' },
    { id: 'url', label: 'URL à interroger (API de votre choix)', type: 'text' }, { id: 'notif', label: 'URL du webhook de notification', type: 'text' },
  ],
  exemple: { nom: 'Veille quotidienne des KPI', declencheur: 'cron', url: 'https://api.example.fr/kpi', notif: 'https://hooks.example.fr/notif' },
  run(i) {
    const trig = i.declencheur === 'cron' ? { name: 'Planification', type: 'n8n-nodes-base.scheduleTrigger', typeVersion: 1.2, position: [0, 0], parameters: { rule: { interval: [{ field: 'cronExpression', expression: '0 8 * * *' }] } } } : { name: 'Webhook', type: 'n8n-nodes-base.webhook', typeVersion: 2, position: [0, 0], parameters: { path: slug(i.nom), httpMethod: 'POST' } };
    const nodes = [trig, { name: 'Récupérer les données', type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [240, 0], parameters: { url: i.url, method: 'GET' } }, { name: 'Contrôler', type: 'n8n-nodes-base.code', typeVersion: 2, position: [480, 0], parameters: { jsCode: 'const d = $input.all().map(i => i.json);\nreturn [{ json: { total: d.length, alerte: d.length === 0 } }];' } }, { name: 'Notifier', type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [720, 0], parameters: { url: i.notif, method: 'POST', sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json) }}' } }];
    const conn = {}; for (let k = 0; k < nodes.length - 1; k++) conn[nodes[k].name] = { main: [[{ node: nodes[k + 1].name, type: 'main', index: 0 }]] };
    const wf = { name: i.nom, nodes, connections: conn, settings: { executionOrder: 'v1' }, active: false };
    return { resume: [K('Nœuds', nodes.length), K('État', 'inactif à l\'import', 'ok')], sections: [S.code('JSON n8n', jsonX(wf), 'json'), S.liste('Avant d\'activer', ['Ajoutez les identifiants dans n8n (jamais dans le JSON).', 'Testez avec « Execute workflow ».', 'Ajoutez une branche d\'erreur et un plafond d\'exécutions.'])], exports: [ex('workflow-n8n.json', jsonX(wf), 'application/json')] };
  },
};

const SCRIPTS = {
  id: 'scripts-google-ads', cat: 'automation', nom: 'Scripts Google Ads (alertes et contrôles)', source: 'autonomous-optimization-architect · ppc-strategist',
  desc: 'Génère des scripts Google Ads (JavaScript) lisibles : alerte de budget, anomalies de coût, URL cassées, ajout de négatifs. Lecture seule par défaut.',
  champs: [
    { id: 'script', label: 'Script', type: 'select', options: [['budget', 'Alerte de dépense journalière'], ['anomalie', 'Détection d\'anomalie de coût par campagne'], ['urls', 'Contrôle des URL finales cassées'], ['negatifs', 'Ajout de mots-clés négatifs (liste)']], defaut: 'budget' },
    { id: 'email', label: 'E-mail d\'alerte', type: 'text' }, { id: 'seuil', label: 'Seuil (€ ou % selon le script)', type: 'number', defaut: 100 },
    { id: 'negs', label: 'Négatifs (un par ligne, si script négatifs)', type: 'textarea', rows: 3 },
  ],
  exemple: { script: 'budget', email: 'alerte@example.fr', seuil: 100, negs: 'gratuit\nemploi' },
  run(i) {
    const E = JSON.stringify(i.email), T = nz(num(i.seuil), 100);
    const code = {
      budget: `// Alerte de dépense journalière — lecture seule\nfunction main() {\n  var seuil = ${T};\n  var s = AdsApp.currentAccount().getStatsFor('TODAY');\n  var cout = s.getCost();\n  if (cout > seuil) {\n    MailApp.sendEmail(${E}, 'Alerte dépense', 'Dépense du jour : ' + cout.toFixed(2) + ' (seuil ' + seuil + ')');\n  }\n  Logger.log('Dépense du jour : ' + cout);\n}`,
      anomalie: `// Anomalie : coût du jour > (1 + seuil %) × moyenne 7 jours — lecture seule\nfunction main() {\n  var seuil = ${T} / 100;\n  var it = AdsApp.campaigns().withCondition('Status = ENABLED').get(), alertes = [];\n  while (it.hasNext()) {\n    var c = it.next(), j = c.getStatsFor('TODAY').getCost(), m = c.getStatsFor('LAST_7_DAYS').getCost() / 7;\n    if (m > 0 && j > m * (1 + seuil)) alertes.push(c.getName() + ' : ' + j.toFixed(2) + ' vs moyenne ' + m.toFixed(2));\n  }\n  if (alertes.length) MailApp.sendEmail(${E}, 'Anomalies de coût', alertes.join('\\n'));\n}`,
      urls: `// URL finales : signale les codes ≠ 200 — lecture seule\nfunction main() {\n  var it = AdsApp.ads().withCondition('Status = ENABLED').get(), vus = {}, pb = [];\n  while (it.hasNext()) {\n    var u = it.next().urls().getFinalUrl();\n    if (!u || vus[u]) continue; vus[u] = 1;\n    try { var r = UrlFetchApp.fetch(u, { muteHttpExceptions: true, followRedirects: false }); if (r.getResponseCode() !== 200) pb.push(u + ' → ' + r.getResponseCode()); }\n    catch (e) { pb.push(u + ' → erreur'); }\n  }\n  if (pb.length) MailApp.sendEmail(${E}, 'URL à vérifier', pb.join('\\n'));\n}`,
      negatifs: `// Ajout de négatifs au niveau du compte — MODIFIE le compte : testez en PREVIEW d'abord\nfunction main() {\n  var mots = ${JSON.stringify(lignes(i.negs))};\n  var liste = AdsApp.newNegativeKeywordList().withName('Négatifs communs').build().getResult();\n  mots.forEach(function (m) { liste.addNegativeKeyword('[' + m + ']'); });\n  Logger.log(mots.length + ' négatifs ajoutés');\n}`,
    }[i.script];
    return { resume: [K('Script', i.script), K('Mode', i.script === 'negatifs' ? 'écriture (prévisualiser)' : 'lecture seule', i.script === 'negatifs' ? 'warn' : 'ok')], sections: [S.code('Code à coller dans Outils → Scripts', code, 'js'), S.liste('Mise en service', ['Autorisez le script, lancez « Aperçu » avant « Exécuter ».', 'Planifiez : quotidien pour alertes, hebdomadaire pour le reste.', 'Conservez l\'historique des exécutions.'])], exports: [ex(`script-${i.script}.js`, code, 'text/javascript')] };
  },
};

const CONSO = {
  id: 'consolidation-donnees', cat: 'automation', nom: 'Consolidation de données multi-sources', source: 'data-consolidation-agent · sales-data-extraction-agent',
  desc: 'Fusionne deux à trois exports CSV (Google Ads, Meta, GA4…) par date ou par clé et calcule les totaux par source.',
  champs: [
    { id: 'a', label: 'Source A — nom;CSV (1re ligne : nom de la source)', type: 'csv', rows: 5 }, { id: 'b', label: 'Source B — idem', type: 'csv', rows: 5 }, { id: 'c', label: 'Source C — idem (facultative)', type: 'csv', rows: 4 },
  ],
  exemple: { a: 'Google Ads\ndate;coût;conversions\n2027-01-01;100;5\n2027-01-02;120;7', b: 'Meta\ndate;coût;conversions\n2027-01-01;60;2\n2027-01-02;70;3', c: '' },
  run({ a, b, c }) {
    const R = [];
    [a, b, c].filter((x) => x && x.trim()).forEach((blk) => { const L = blk.split(/\r?\n/), src = L.shift().trim(); const { head, rows } = parseCSV(L.join('\n'), ['date']); const cd = col(head, 'date'), cc = col(head, 'cout', 'coût', 'cost', 'depense'), cv = col(head, 'conversions'); rows.forEach((r) => R.push({ src, d: r[cd], c: nz(num(r[cc])), v: nz(num(r[cv])) })); });
    const bySrc = {}, byDate = {}; R.forEach((r) => { (bySrc[r.src] ??= { c: 0, v: 0 }).c += r.c; bySrc[r.src].v += r.v; (byDate[r.d] ??= { c: 0, v: 0 }).c += r.c; byDate[r.d].v += r.v; });
    const tc = sum(R.map((r) => r.c)), tv = sum(R.map((r) => r.v)), D = Object.entries(byDate).sort();
    return { resume: [K('Lignes', R.length), K('Coût total', eur(tc, 0)), K('CPA global', eur(tv ? tc / tv : 0))], sections: [S.table('Par source', ['Source', 'Coût', 'Conversions', 'CPA'], Object.entries(bySrc).map(([s, v]) => [s, eur(v.c, 0), v.v, eur(v.v ? v.c / v.v : 0)])), S.table('Par date', ['Date', 'Coût', 'Conversions', 'CPA'], D.map(([d, v]) => [d, eur(v.c, 0), v.v, eur(v.v ? v.c / v.v : 0)]))], exports: [exCSV('consolidation.csv', [['Source', 'Date', 'Coût', 'Conversions'], ...R.map((r) => [r.src, r.d, r.c, r.v])])] };
  },
};

const RAPPORT = {
  id: 'rapport-hebdo', cat: 'automation', nom: 'Rapport hebdomadaire de performance', source: 'analytics-reporter · report-distribution-agent',
  desc: 'Compare deux périodes (dépense, clics, conversions, CA) et rédige variations, causes à vérifier et actions.',
  champs: [
    { id: 'p', label: 'Période actuelle : dépense;clics;conversions;CA', type: 'text', defaut: '' }, { id: 'q', label: 'Période précédente : dépense;clics;conversions;CA', type: 'text', defaut: '' },
  ],
  exemple: { p: '2100;1450;70;8400', q: '1900;1500;78;8900' },
  run({ p, q }) {
    const P = p.split(/[;\t]/).map((x) => nz(num(x))), Q = q.split(/[;\t]/).map((x) => nz(num(x))), N = ['Dépense', 'Clics', 'Conversions', 'CA'];
    const dv = (a, b) => (b ? ((a - b) / b) * 100 : 0), cpa = [P[0] / (P[2] || 1), Q[0] / (Q[2] || 1)], roas = [P[3] / (P[0] || 1), Q[3] / (Q[0] || 1)];
    const T = N.map((n, k) => [n, k === 0 || k === 3 ? eur(P[k], 0) : nb(P[k]), k === 0 || k === 3 ? eur(Q[k], 0) : nb(Q[k]), pc(dv(P[k], Q[k]))]).concat([['CPA', eur(cpa[0]), eur(cpa[1]), pc(dv(cpa[0], cpa[1]))], ['ROAS', r2(roas[0]) + '×', r2(roas[1]) + '×', pc(dv(roas[0], roas[1]))]]);
    const act = []; if (dv(P[0], Q[0]) > 5 && dv(P[2], Q[2]) < 0) act.push('La dépense monte alors que les conversions baissent : examiner termes de recherche, enchères et suivi des conversions.'); if (dv(P[1], Q[1]) < -5) act.push('Clics en baisse : vérifier budgets limités, parts d\'impressions perdues, changements d\'annonces.'); if (roas[0] < roas[1]) act.push('ROAS en baisse : contrôler attribution, délais de conversion et saisonnalité avant d\'agir.'); if (!act.length) act.push('Aucune dérive notable : poursuivre les tests prévus.');
    const md = `# Rapport hebdomadaire\n\n${T.map((r) => `- ${r[0]} : ${r[1]} (précédent ${r[2]}, ${r[3]})`).join('\n')}\n\n## Actions\n${act.map((a) => '- ' + a).join('\n')}\n`;
    return { resume: [K('Dépense', pc(dv(P[0], Q[0]))), K('Conversions', pc(dv(P[2], Q[2]))), K('ROAS', r2(roas[0]) + '×')], sections: [S.table('Comparatif', ['Indicateur', 'Actuelle', 'Précédente', 'Variation'], T), S.liste('Actions', act)], exports: [ex('rapport-hebdo.md', md)] };
  },
};

const SCQA = {
  id: 'resume-executif', cat: 'automation', nom: 'Résumé exécutif (SCQA)', source: 'executive-summary-generator',
  desc: 'Met en forme situation, complication, question, réponse en moins de 200 mots, avec décision demandée.',
  champs: [{ id: 's', label: 'Situation', type: 'textarea', rows: 2 }, { id: 'c', label: 'Complication', type: 'textarea', rows: 2 }, { id: 'q', label: 'Question', type: 'text' }, { id: 'a', label: 'Réponse / recommandation', type: 'textarea', rows: 3 }, { id: 'd', label: 'Décision demandée', type: 'text' }],
  exemple: { s: 'Nos campagnes génèrent 95 leads par mois à 32 € l\'unité.', c: 'Le coût par lead a grimpé de 18 % en deux mois sans hausse de qualité.', q: 'Comment revenir à 28 € sans perdre de volume ?', a: 'Exclure les requêtes hors cible, passer la structure en enchères à objectif de CPA et refondre la page devis.', d: 'Valider un budget de test de 800 € sur 4 semaines.' },
  run(i) {
    const md = `**Situation.** ${i.s}\n\n**Complication.** ${i.c}\n\n**Question.** ${i.q}\n\n**Réponse.** ${i.a}\n\n**Décision demandée.** ${i.d}`, n = md.split(/\s+/).length;
    return { resume: [K('Mots', n, n <= 200 ? 'ok' : 'warn')], sections: [S.texte('Résumé', md)], exports: [ex('resume-executif.md', md)] };
  },
};

const RUNBOOK = {
  id: 'runbook-campagne', cat: 'automation', nom: 'Runbook de lancement de campagne', source: 'strategy/runbooks (scénario campagne marketing)',
  desc: 'Calendrier de lancement J-14 → J+30 avec responsables, livrables et critères de passage (go / no-go).',
  champs: [{ id: 'nom', label: 'Campagne', type: 'text' }, { id: 'date', label: 'Date de lancement (AAAA-MM-JJ)', type: 'text', defaut: '2027-02-01' }, { id: 'canaux', label: 'Canaux (un par ligne)', type: 'textarea', rows: 3 }],
  exemple: { nom: 'Lancement offre printemps', date: '2027-02-01', canaux: 'Google Ads Search\nMeta\nE-mail' },
  run(i) {
    const base = new Date(i.date + 'T09:00:00'), J = (k) => { const d = new Date(base); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10); };
    const T = [[-14, 'Brief et objectifs chiffrés', 'Responsable marketing', 'Brief validé'], [-10, 'Mesure : Consent Mode, balises, conversions', 'Tracking', 'Test de balises OK'], [-7, 'Créations et textes (contrôle éditorial Google)', 'Création', 'Créations approuvées'], [-5, 'Pages de destination et vitesse', 'Web', 'Page validée'], [-3, 'Structure campagnes, budgets, négatifs', 'Média', 'Audit pré-lancement ≥ 85'], [-1, 'Go / no-go', 'Direction', 'Toutes lignes précédentes OK'], [0, 'Mise en ligne', 'Média', 'Diffusion confirmée'], [1, 'Contrôle J+1 : diffusion, coûts, conversions', 'Média', 'Aucune anomalie'], [7, 'Bilan hebdomadaire, premières exclusions', 'Média', 'Rapport remis'], [14, 'Décision d\'optimisation / tests', 'Média + Marketing', 'Plan de tests'], [30, 'Bilan du mois, décision de poursuite', 'Direction', 'Compte rendu']];
    const rows = T.map(([k, a, r, c]) => [J(k), k < 0 ? 'J' + k : k === 0 ? 'J' : 'J+' + k, a, r, c]);
    return { resume: [K('Étapes', rows.length), K('Lancement', J(0))], sections: [S.table(i.nom, ['Date', 'Jour', 'Action', 'Responsable', 'Critère'], rows), S.liste('Canaux', lignes(i.canaux))], exports: [exCSV('runbook.csv', [['Date', 'Jour', 'Action', 'Responsable', 'Critère'], ...rows])] };
  },
};

export default [GOUV, MER, N8N, SCRIPTS, CONSO, RAPPORT, SCQA, RUNBOOK];
