// Catégorie SOCIAL, DISPLAY & VENTES — recodage des agents : paid-social-strategist, programmatic-buyer, sales-*.
import { S, K, ex, exCSV, parseCSV, col, num, nz, r1, r2, pct, eur, nb, pc, sum, mean, median, norm, uniq, lignes, cap, jsonX, scoreChecks } from '../lib/util.js';

const FUNNEL = {
  id: 'architecture-social', cat: 'social', nom: 'Architecture social ads (entonnoir)', source: 'paid-social-strategist',
  desc: 'Répartit le budget entre prospection, engagement et reciblage, fixe fréquences et exclusions par réseau.',
  champs: [
    { id: 'budget', label: 'Budget mensuel social (€)', type: 'number', defaut: 1500 },
    { id: 'reseau', label: 'Réseau principal', type: 'select', options: [['meta', 'Meta'], ['linkedin', 'LinkedIn'], ['tiktok', 'TikTok']], defaut: 'meta' },
    { id: 'cycle', label: 'Cycle de décision', type: 'select', options: [['court', 'Court (achat impulsif / local)'], ['long', 'Long (B2B, panier élevé)']], defaut: 'court' },
    { id: 'liste', label: 'Liste clients disponible ?', type: 'select', options: [['oui', 'Oui'], ['non', 'Non']], defaut: 'oui' },
  ],
  exemple: { budget: 1500, reseau: 'meta', cycle: 'court', liste: 'oui' },
  run(i) {
    const B = nz(num(i.budget)), pc_ = i.cycle === 'long' ? [55, 20, 25] : [60, 15, 25];
    const freq = { meta: ['1,5–2,5', '3–5'], linkedin: ['1–2', '2–4'], tiktok: ['1–2', '2–3'] }[i.reseau];
    const R = [['Prospection', pc_[0], eur((B * pc_[0]) / 100, 0), 'Audiences larges / centres d\'intérêt, listes clients en signal', freq[0], 'Exclure clients existants et visiteurs récents'], ['Engagement', pc_[1], eur((B * pc_[1]) / 100, 0), 'Vidéos visionnées, interactions, formulaires ouverts', '2–3', 'Exclure convertis'], ['Reciblage', pc_[2], eur((B * pc_[2]) / 100, 0), 'Visiteurs 7–30 j, paniers, leads non convertis', freq[1], 'Exclure acheteurs 30 j']];
    return { resume: [K('Budget', eur(B, 0)), K('Prospection', pc_[0] + ' %')], sections: [S.table('Entonnoir', ['Étage', 'Part %', 'Budget', 'Audience', 'Fréquence / 7 j', 'Exclusions'], R), S.liste('Règles', ['Créations natives par réseau (format, ton) : ne pas réutiliser la même vidéo partout.', 'Mesure : API Conversions + déduplication par event_id.', 'Test d\'incrémentalité (zones ou groupe témoin) avant d\'augmenter le budget.', i.liste === 'oui' ? 'Liste clients : hachage SHA-256, consentement valide.' : 'Constituer une liste clients consentie avant d\'activer les audiences de reciblage clients.'])], exports: [exCSV('entonnoir-social.csv', [['Étage', 'Part', 'Budget'], ...R.map((r) => r.slice(0, 3))])] };
  },
};

const PLACE = {
  id: 'audit-placements', cat: 'social', nom: 'Audit de placements Display / programmatique', source: 'programmatic-buyer',
  desc: 'Repère les placements à exclure (dépense sans conversion, visibilité faible, trafic invalide) dans un export de placements.',
  champs: [
    { id: 'csv', label: 'CSV : Placement;Coût;Clics;Conversions;Visibilité (%);IVT (%)', type: 'csv', rows: 8 },
    { id: 'seuil', label: 'Seuil de dépense sans conversion (€)', type: 'number', defaut: 25 },
  ],
  exemple: { csv: 'Placement;Coût;Clics;Conversions;Visibilité;IVT\nsite-actu.fr;120;400;6;72;1\nmobile-jeu-app;85;900;0;41;9\nblog-recettes.com;48;210;0;68;2\nportail-pro.fr;95;150;4;78;0,5\nfarm-clics.xyz;60;700;0;30;22', seuil: 25 },
  run({ csv, seuil }) {
    const { head, rows } = parseCSV(csv, ['placement', 'cout']);
    const c = { p: col(head, 'placement'), cost: col(head, 'cout', 'coût', 'cost'), cv: col(head, 'conversions'), v: col(head, 'visibilite', 'visibilité', 'viewab'), iv: col(head, 'ivt', 'invalide') };
    const sl = nz(num(seuil), 25);
    const R = rows.map((r) => { const cost = nz(num(r[c.cost])), cv = nz(num(r[c.cv])), v = nz(num(r[c.v]), 100), iv = nz(num(r[c.iv])), why = []; if (iv >= 3) why.push('IVT ≥ 3 %'); if (v < 50) why.push('visibilité < 50 %'); if (cv === 0 && cost >= sl) why.push('dépense sans conversion'); return [r[c.p], eur(cost, 0), cv, v + ' %', iv + ' %', why.length ? 'Exclure' : 'Garder', why.join(' ; ')]; });
    const ex_ = R.filter((r) => r[5] === 'Exclure');
    return { resume: [K('À exclure', `${ex_.length} / ${R.length}`, ex_.length ? 'warn' : 'ok')], sections: [S.table('Placements', ['Placement', 'Coût', 'Conv.', 'Visibilité', 'IVT', 'Décision', 'Motif'], R), S.code('Liste d\'exclusion', ex_.map((r) => r[0]).join('\n'))], exports: [ex('exclusions-placements.txt', ex_.map((r) => r[0]).join('\n')), exCSV('placements.csv', [['Placement', 'Décision', 'Motif'], ...R.map((r) => [r[0], r[5], r[6]])])] };
  },
};

const FREQ = {
  id: 'plafonds-frequence', cat: 'social', nom: 'Plafonds de fréquence', source: 'programmatic-buyer · paid-social-strategist',
  desc: 'Propose un plafond de fréquence selon l\'objectif, la durée du cycle et la taille de l\'audience.',
  champs: [
    { id: 'obj', label: 'Objectif', type: 'select', options: [['notoriete', 'Notoriété'], ['considération', 'Considération'], ['reciblage', 'Reciblage']], defaut: 'reciblage' },
    { id: 'aud', label: 'Taille de l\'audience', type: 'number', defaut: 20000 }, { id: 'imp', label: 'Impressions mensuelles prévues', type: 'number', defaut: 150000 },
  ],
  exemple: { obj: 'reciblage', aud: 20000, imp: 150000 },
  run(i) {
    const f = nz(num(i.imp)) / Math.max(1, nz(num(i.aud))), cible = { notoriete: [3, 7], considération: [3, 5], reciblage: [4, 8] }[i.obj];
    const etat = f < cible[0] ? 'sous-exposition' : f > cible[1] ? 'sur-exposition' : 'dans la cible';
    return { resume: [K('Fréquence mensuelle prévue', r1(f), f > cible[1] ? 'bad' : f < cible[0] ? 'warn' : 'ok'), K('Cible mensuelle', cible.join('–'))], sections: [S.liste('Recommandation', [`Fréquence prévue ${r1(f)} : ${etat}.`, `Plafond conseillé : ${Math.ceil(cible[1] / 4)} / semaine (${cible[1]} / mois).`, f > cible[1] ? 'Élargissez l\'audience ou réduisez les impressions.' : f < cible[0] ? 'Concentrez le budget sur une audience plus petite.' : 'Conservez et surveillez la saturation créative.'])], exports: [] };
  },
};

const ABM = {
  id: 'hygiene-abm', cat: 'social', nom: 'Hygiène de liste de comptes (ABM)', source: 'programmatic-buyer',
  desc: 'Normalise les domaines, supprime les doublons et signale les adresses invalides dans une liste de comptes cibles.',
  champs: [{ id: 'liste', label: 'Comptes (domaine, URL ou e-mail, un par ligne)', type: 'textarea', rows: 8 }],
  exemple: { liste: 'https://www.entreprise-a.fr/contact\nENTREPRISE-A.FR\ncontact@entreprise-b.com\nwww.entreprise-c.eu\nentreprise c\nhttp://entreprise-b.com' },
  run({ liste }) {
    const dom = (x) => { x = x.trim().toLowerCase(); if (x.includes('@')) x = x.split('@')[1]; x = x.replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0]; return x; };
    const R = lignes(liste).map((l) => [l, dom(l)]), ok = R.filter((r) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(r[1])), ko = R.filter((r) => !ok.includes(r)), u = uniq(ok.map((r) => r[1]));
    return { resume: [K('Domaines uniques', u.length, 'ok'), K('Doublons retirés', ok.length - u.length), K('Invalides', ko.length, ko.length ? 'warn' : 'ok')], sections: [S.code('Liste nettoyée', u.join('\n')), ko.length ? S.table('Invalides', ['Entrée'], ko.map((r) => [r[0]])) : null].filter(Boolean), exports: [ex('comptes-abm.txt', u.join('\n'))] };
  },
};

const SEQ = {
  id: 'sequence-prospection', cat: 'ventes', nom: 'Séquence de prospection multicanale', source: 'sales-outbound-strategist',
  desc: 'Construit une cadence sur 21 jours (e-mail, LinkedIn, téléphone) avec messages personnalisables et rappel des règles d\'opposition.',
  champs: [
    { id: 'offre', label: 'Offre en une phrase', type: 'text' }, { id: 'cible', label: 'Cible (fonction + secteur)', type: 'text' }, { id: 'signal', label: 'Signal déclencheur (recrutement, levée, ouverture…)', type: 'text' },
    { id: 'preuve', label: 'Preuve / résultat client', type: 'text' }, { id: 'nom', label: 'Votre nom', type: 'text', defaut: 'VTLO' },
  ],
  exemple: { offre: 'audit gratuit de votre compte Google Ads', cible: 'gérants de TPE de services', signal: 'vous recrutez un commercial', preuve: '−28 % de coût par lead en 6 semaines', nom: 'Guillaume' },
  run(i) {
    const T = [[1, 'E-mail', `Objet : ${i.signal} — une idée rapide\n\nBonjour {{prénom}}, j'ai vu que ${i.signal}. Nous aidons les ${i.cible} avec ${i.offre} : ${i.preuve}. Je vous envoie le détail ?\n${i.nom}`], [3, 'LinkedIn (invitation)', `Bonjour {{prénom}}, je travaille avec des ${i.cible}. Ravi d'échanger sur ${i.offre}.`], [6, 'E-mail', `Objet : Re: ${i.offre}\n\n{{prénom}}, un exemple concret : ${i.preuve}. 15 minutes pour voir si c'est reproductible chez vous ?`], [9, 'Téléphone', `Appel court : « Bonjour {{prénom}}, ${i.nom}. Je vous ai écrit à propos de ${i.offre}. Est-ce un bon moment ? »`], [13, 'LinkedIn (message)', `{{prénom}}, je partage un modèle d'audit utilisé pour ${i.cible}. Souhaitez-vous qu'on regarde votre cas ?`], [17, 'E-mail', 'Objet : Dernier message\n\nJe ne veux pas insister : si ce n\'est pas le moment, dites-le-moi et je clos le sujet.'], [21, 'E-mail (clôture)', 'Je clos le dossier pour l\'instant. Bonne continuation.']];
    return { resume: [K('Étapes', T.length), K('Durée', '21 jours')], sections: [S.table('Cadence', ['Jour', 'Canal', 'Message'], T), S.liste('À respecter', ['Prospection : information claire sur l\'origine des données, opposition simple et immédiate, respect des règles propres à chaque canal.', 'Messages personnalisés par signal réel, jamais d\'envoi de masse non ciblé.', 'Arrêt immédiat à la première demande de retrait.'])], exports: [exCSV('sequence-prospection.csv', [['Jour', 'Canal', 'Message'], ...T])] };
  },
};

const ICP = {
  id: 'scoring-icp', cat: 'ventes', nom: 'Scoring de leads (profil client idéal)', source: 'sales-outbound-strategist · pipeline-analyst',
  desc: 'Note chaque lead selon taille, secteur, budget, urgence et engagement avec vos pondérations.',
  champs: [
    { id: 'csv', label: 'CSV : lead;effectif;secteur;budget (€);urgence (1-5);engagement (1-5)', type: 'csv', rows: 7 },
    { id: 'secteurs', label: 'Secteurs prioritaires (un par ligne)', type: 'textarea', rows: 3 }, { id: 'eff', label: 'Effectif idéal (min-max)', type: 'text', defaut: '5-50' },
  ],
  exemple: { csv: 'lead;effectif;secteur;budget;urgence;engagement\nCabinet Dupont;12;services;3000;4;5\nMégaCorp;4000;industrie;50000;2;1\nBoulangerie Martin;3;commerce;400;3;2\nAgence Digitale;25;services;5000;5;4', secteurs: 'services\ncommerce', eff: '5-50' },
  run({ csv, secteurs, eff }) {
    const { rows } = parseCSV(csv, ['lead', 'effectif']);
    const [mi, ma] = String(eff).split('-').map((x) => nz(num(x))), sec = lignes(secteurs).map(norm);
    const R = rows.map((r) => { const e = nz(num(r[1])), s = sec.includes(norm(r[2])), b = nz(num(r[3])), u = nz(num(r[4])), g = nz(num(r[5])); const pts = (e >= mi && e <= ma ? 25 : 8) + (s ? 25 : 5) + Math.min(20, (b / 5000) * 20) + u * 3 + g * 3; return [r[0], Math.round(pts), pts >= 75 ? 'A — contacter en priorité' : pts >= 50 ? 'B — séquence standard' : 'C — nourrir']; }).sort((a, b) => b[1] - a[1]);
    return { resume: [K('Leads A', R.filter((r) => r[2].startsWith('A')).length, 'ok')], sections: [S.table('Classement', ['Lead', 'Score /100', 'Priorité'], R)], exports: [exCSV('scoring-leads.csv', [['Lead', 'Score', 'Priorité'], ...R])] };
  },
};

const PIPE = {
  id: 'sante-pipeline', cat: 'ventes', nom: 'Santé du pipeline commercial', source: 'sales-pipeline-analyst',
  desc: 'Mesure couverture, ancienneté des opportunités, conversion par étape et signale les affaires dormantes.',
  champs: [
    { id: 'csv', label: 'CSV : affaire;étape;montant (€);jours dans l\'étape', type: 'csv', rows: 8 }, { id: 'objectif', label: 'Objectif de ventes du trimestre (€)', type: 'number', defaut: 60000 },
    { id: 'dormant', label: 'Seuil d\'affaire dormante (jours)', type: 'number', defaut: 30 },
  ],
  exemple: { csv: 'affaire;étape;montant;jours\nA-101;Qualification;4000;6\nA-102;Proposition;12000;41\nA-103;Négociation;9000;12\nA-104;Qualification;2500;55\nA-105;Proposition;8000;9\nA-106;Négociation;15000;18', objectif: 60000, dormant: 30 },
  run({ csv, objectif, dormant }) {
    const { rows } = parseCSV(csv, ['affaire', 'etape']);
    const A = rows.map((r) => ({ n: r[0], e: r[1], m: nz(num(r[2])), j: nz(num(r[3])) })), tot = sum(A.map((x) => x.m)), cov = tot / Math.max(1, nz(num(objectif))), d = A.filter((x) => x.j > nz(num(dormant), 30));
    const par = {}; A.forEach((x) => { const e = (par[x.e] ??= { n: 0, m: 0, j: [] }); e.n++; e.m += x.m; e.j.push(x.j); });
    return { resume: [K('Pipeline', eur(tot, 0)), K('Couverture', r1(cov) + '×', cov >= 3 ? 'ok' : 'warn'), K('Affaires dormantes', d.length, d.length ? 'bad' : 'ok')], sections: [S.table('Par étape', ['Étape', 'Affaires', 'Montant', 'Ancienneté médiane (j)'], Object.entries(par).map(([e, v]) => [e, v.n, eur(v.m, 0), median(v.j)])), d.length ? S.table('Affaires dormantes', ['Affaire', 'Étape', 'Montant', 'Jours'], d.map((x) => [x.n, x.e, eur(x.m, 0), x.j])) : null, S.texte('Repère', 'Une couverture de 3× l\'objectif est un repère courant ; ajustez-la à votre taux de conclusion réel.')].filter(Boolean), exports: [] };
  },
};

export default [FUNNEL, PLACE, FREQ, ABM, SEQ, ICP, PIPE];
