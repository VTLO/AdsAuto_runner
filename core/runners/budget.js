// Catégorie STRUCTURE, BUDGET & ENCHÈRES — recodage des agents : paid-media-ppc-strategist, programmatic-buyer.
import { S, K, ex, exCSV, parseCSV, col, num, nz, r1, r2, pct, eur, nb, pc, sum, mean, norm, uniq, lignes, slug, cap, jsonX } from '../lib/util.js';

const SEUIL = {
  id: 'seuil-rentabilite', cat: 'budget', nom: 'Seuil de rentabilité & cibles CPA / ROAS', source: 'ppc-strategist',
  desc: 'Calcule le CPA et le ROAS de rentabilité, le CPA cible avec marge de profit, le CPC maximal et le budget quotidien minimal.',
  champs: [
    { id: 'panier', label: 'Panier moyen / valeur d\'une vente (€)', type: 'number', defaut: 180, depuis: 'panier_moyen' },
    { id: 'marge', label: 'Marge brute (%)', type: 'number', defaut: 55, depuis: 'marge_pct' },
    { id: 'ventes', label: 'Achats par client sur sa vie (LTV en nombre d\'achats)', type: 'number', defaut: 1 },
    { id: 'cvr', label: 'Taux de conversion du clic (%)', type: 'number', defaut: 6, depuis: 'taux_conv_pct' },
    { id: 'lead', label: 'Si lead : taux lead → vente (%) (100 = vente directe)', type: 'number', defaut: 100 },
    { id: 'profit', label: 'Marge de profit visée sur la publicité (%)', type: 'number', defaut: 20 },
  ],
  exemple: { panier: 180, marge: 55, ventes: 1.4, cvr: 6, lead: 100, profit: 20 },
  run(i) {
    const p = nz(num(i.panier)), m = nz(num(i.marge)) / 100, v = nz(num(i.ventes), 1), cvr = nz(num(i.cvr)) / 100, lead = nz(num(i.lead), 100) / 100, pr = nz(num(i.profit)) / 100;
    const margeVente = p * m * v;                 // marge générée par client
    const cpaVente = margeVente;                  // CPA client de rentabilité
    const cpaConv = cpaVente * lead;              // par conversion (lead) si lead→vente < 100 %
    const cible = cpaConv * (1 - pr);
    const roasSeuil = p * v ? (p * v) / margeVente : 0, roasCible = cible && lead ? (p * v * lead) / cible : 0;
    const cpcMax = cible * cvr;
    const budgetJ = cible * 3, budgetJ10 = cible * 10;
    return {
      resume: [K('CPA de rentabilité', eur(cpaConv), 'info'), K('CPA cible', eur(cible), 'ok'), K('ROAS de rentabilité', r2(roasSeuil) + '×'), K('ROAS cible', r2(roasCible) + '×', 'ok'), K('CPC maximal rentable', eur(cpcMax)), K('Budget quotidien (3× à 10× CPA cible)', eur(budgetJ, 0) + ' – ' + eur(budgetJ10, 0))],
      sections: [S.liste('Lecture', [`Au-dessus de ${eur(cpaConv)} par conversion, chaque conversion perd de l'argent.`, `Cible conseillée : ${eur(cible)} (laisse ${Math.round(pr * 100)} % de marge).`, `Budget quotidien par campagne : au moins 3 × le CPA cible (${eur(budgetJ, 0)}), idéalement jusqu'à 10 × (${eur(budgetJ10, 0)}) pour que les enchères intelligentes apprennent ; sinon regroupez les campagnes.`, `Au-delà de ${eur(cpcMax)} de CPC moyen, le CPA cible n'est plus atteignable à ${nb(cvr * 100, 1)} % de conversion.`])],
      exports: [ex('cibles.json', jsonX({ cpa_rentabilite: r2(cpaConv), cpa_cible: r2(cible), roas_cible: r2(roasCible), cpc_max: r2(cpcMax) }), 'application/json')],
    };
  },
};

const ENCH = {
  id: 'choix-enchere', cat: 'budget', nom: 'Choix de la stratégie d\'enchères', source: 'ppc-strategist',
  desc: 'Arbre de décision selon le volume de conversions, la valeur suivie, l\'historique et le budget. Intègre le comportement 2026 des campagnes limitées par le budget.',
  champs: [
    { id: 'conv', label: 'Conversions des 30 derniers jours (campagne)', type: 'number', defaut: 40 },
    { id: 'valeur', label: 'Valeur de conversion suivie ?', type: 'select', options: [['oui', 'Oui'], ['non', 'Non']], defaut: 'oui' },
    { id: 'fiable', label: 'Suivi des conversions fiable (consentement, doublons) ?', type: 'select', options: [['oui', 'Oui'], ['non', 'Non']], defaut: 'oui' },
    { id: 'objectif', label: 'Objectif', type: 'select', options: [['volume', 'Volume de conversions'], ['cpa', 'Coût par conversion maîtrisé'], ['roas', 'Rentabilité (ROAS)']], defaut: 'cpa' },
    { id: 'limite', label: 'Campagne limitée par le budget ?', type: 'select', options: [['non', 'Non'], ['oui', 'Oui']], defaut: 'non' },
  ],
  exemple: { conv: 40, valeur: 'oui', fiable: 'oui', objectif: 'cpa', limite: 'non' },
  run(i) {
    const c = nz(num(i.conv)), L = [];
    let reco, why;
    if (i.fiable === 'non') { reco = 'Maximiser les clics avec plafond de CPC (temporaire)'; why = 'Le suivi n\'est pas fiable : les enchères sur conversions optimiseraient les mauvais signaux. Corrigez la mesure d\'abord (Consent Mode, doublons).'; }
    else if (c < 15) { reco = 'Maximiser les conversions (sans cible)'; why = 'Moins de 15 conversions / 30 jours : trop peu de signal pour une cible CPA ou ROAS.'; }
    else if (i.objectif === 'roas' && i.valeur === 'oui' && c >= 50) { reco = 'ROAS cible'; why = 'Valeur suivie et au moins 50 conversions / 30 jours.'; }
    else if (i.objectif === 'roas' && i.valeur === 'oui') { reco = 'Maximiser la valeur de conversion (sans cible), puis ROAS cible à 50 conversions'; why = 'Valeur suivie mais volume < 50 conversions / 30 jours.'; }
    else if (i.objectif === 'cpa' && c >= 30) { reco = 'CPA cible'; why = 'Au moins 30 conversions / 30 jours : une cible est exploitable.'; }
    else { reco = 'Maximiser les conversions, cible CPA facultative en soft'; why = 'Volume entre 15 et 30 : démarrer sans cible puis poser une cible souple.'; }
    L.push('Modifier la cible par paliers de 5 à 20 % puis attendre une semaine ; une modification de cible ne relance pas, d\'après Google, une période d\'apprentissage.');
    if (i.limite === 'oui') L.push('Campagne limitée par le budget : depuis août 2026, avec tCPA/tROAS elle se rapproche de sa cible et peut coûter plus cher par conversion. Augmentez le budget ou assouplissez la cible avant de continuer.');
    L.push('Exploration Smart Bidding : activée par défaut sur tCPA/tROAS (2026) ; surveillez la variabilité du CPA sur 2 semaines.');
    return { resume: [K('Recommandation', reco, 'ok')], sections: [S.texte('Pourquoi', why), S.liste('À savoir', L)], exports: [] };
  },
};

const NOMS = {
  id: 'structure-compte', cat: 'budget', nom: 'Structure de compte & convention de nommage', source: 'ppc-strategist · paid-media-auditor',
  desc: 'Propose les campagnes (marque, services, PMax, Demand Gen), leur budget et leur stratégie selon votre budget, valide vos noms existants, exporte pour Editor.',
  champs: [
    { id: 'entreprise', label: 'Entreprise', type: 'text', depuis: 'entreprise' },
    { id: 'services', label: 'Services / gammes (un par ligne)', type: 'textarea', rows: 4 },
    { id: 'zone', label: 'Zone (code court)', type: 'text', defaut: 'GRE' },
    { id: 'budget', label: 'Budget mensuel (€)', type: 'number', defaut: 3000, depuis: 'budget_mensuel' },
    { id: 'objectif', label: 'Objectif', type: 'select', options: [['LEAD', 'Leads'], ['SALE', 'Ventes en ligne']], defaut: 'LEAD' },
    { id: 'catalogue', label: 'Catalogue produits (Merchant Center) ?', type: 'select', options: [['non', 'Non'], ['oui', 'Oui']], defaut: 'non' },
    { id: 'existants', label: 'Noms de campagnes existants à valider (un par ligne)', type: 'textarea', rows: 3 },
  ],
  exemple: { entreprise: 'Plomberie Alpes', services: 'Dépannage urgence\nDébouchage\nChauffe-eau', zone: 'GRE', budget: 3000, objectif: 'LEAD', catalogue: 'non', existants: 'GADS_SEA_LEAD_Marque_GRE_FR\nCampagne 1\nsearch plomberie' },
  run(i) {
    const B = nz(num(i.budget)), sv = lignes(i.services), Z = (i.zone || 'FR').toUpperCase();
    const n = (t, o, c) => `GADS_${t}_${o}_${c}_${Z}_FR`;
    const rows = [];
    const P = B >= 4000 ? { m: 8, n: 50, p: 22, d: 10, t: 10 } : (B >= 2500 || i.catalogue === 'oui') ? { m: 10, n: 60, p: 25, d: 0, t: 5 } : { m: 12, n: 88, p: 0, d: 0, t: 0 };
    const sh = (k) => Math.round((B * P[k]) / 100);
    rows.push([n('SEA', i.objectif, 'Marque'), 'Search', sh('m'), 'Maximiser les conversions → CPA cible', 'Marque exacte/expression ; négatifs de marque concurrente exclus']);
    sv.forEach((s) => rows.push([n('SEA', i.objectif, cap(slug(s)).replace(/-/g, '')), 'Search (+ AI Max si critères URL/marque posés)', Math.round(sh('n') / Math.max(1, sv.length)), 'Maximiser les conversions → CPA cible dès 30 conv./30 j', 'Négatifs au niveau campagne, assets complets']));
    if (P.p) rows.push([n('PMAX', i.objectif, i.catalogue === 'oui' ? 'Catalogue' : 'Services'), 'Performance Max', sh('p'), 'Maximiser la valeur / conversions', 'Signaux d\'audience, exclusions de clients, consignes de marque, rapport par canal']);
    if (P.d) rows.push([n('DGEN', i.objectif, 'Retargeting'), 'Demand Gen', sh('d'), 'Maximiser les conversions', 'Listes clients/visiteurs (pas d\'audiences similaires)']);
    if (P.t) rows.push([n('SEA', i.objectif, 'Tests'), 'Search', sh('t'), 'Manuel / maximiser clics (plafond)', 'Bac à sable pour nouvelles idées']);
    const re = /^GADS_(SEA|PMAX|DGEN|SHOP|VID)_(LEAD|SALE|AWR)_[A-Za-z0-9]+_[A-Z0-9]{2,5}_[A-Z]{2}$/;
    const val = lignes(i.existants).map((x) => [x, re.test(x) ? 'Conforme' : 'Non conforme']);
    return {
      resume: [K('Campagnes proposées', rows.length), K('Budget réparti', eur(sum(rows.map((r) => r[2])), 0)), K('Noms non conformes', val.filter((v) => v[1] !== 'Conforme').length, val.some((v) => v[1] !== 'Conforme') ? 'warn' : 'ok')],
      sections: [S.table('Campagnes', ['Nom', 'Type', 'Budget / mois', 'Enchères', 'Réglages clés'], rows.map((r) => [r[0], r[1], eur(r[2], 0), r[3], r[4]])), val.length ? S.table('Validation des noms', ['Nom', 'Résultat'], val) : null, S.texte('Convention', 'GADS_{TYPE}_{OBJECTIF}_{CIBLE}_{ZONE}_{LANGUE} — une langue par campagne (le paramètre de langue Search a disparu en 2026).')].filter(Boolean),
      exports: [exCSV('structure-editor.csv', [['Campaign', 'Campaign type', 'Budget', 'Budget type', 'Status'], ...rows.map((r) => [r[0], r[1].startsWith('Perf') ? 'Performance Max' : r[1].startsWith('Demand') ? 'Demand Gen' : 'Search', r2(r[2] / 30.4), 'Daily', 'Paused'])])],
    };
  },
};

const REPART = {
  id: 'repartition-budget', cat: 'budget', nom: 'Répartition de budget par rendements décroissants', source: 'ppc-strategist · paid-social-strategist',
  desc: 'Ajuste un modèle conversions = a × dépense^b par canal et répartit le budget pour égaliser le coût marginal. Variation limitée à ± 50 %.',
  champs: [
    { id: 'csv', label: 'CSV : Canal;Dépense;Conversions', type: 'csv', rows: 6 },
    { id: 'budget', label: 'Budget total à répartir (€)', type: 'number', defaut: 5000 },
    { id: 'b', label: 'Exposant de rendement (0,5 fort rendement décroissant — 0,9 faible)', type: 'number', defaut: 0.7 },
  ],
  exemple: { csv: 'Canal;Dépense;Conversions\nGoogle Search;2400;60\nPMax;1200;22\nMeta;900;14\nLinkedIn;500;5', budget: 5000, b: 0.7 },
  run(i) {
    const { rows } = parseCSV(i.csv, ['canal', 'depense']);
    const b = Math.min(0.95, Math.max(0.3, nz(num(i.b), 0.7))), B = nz(num(i.budget));
    const C = rows.map((r) => ({ c: r[0], s: nz(num(r[1])), v: nz(num(r[2])) })).filter((x) => x.s > 0);
    C.forEach((x) => (x.a = x.v / Math.pow(x.s, b)));
    let w = C.map((x) => Math.pow(x.a, 1 / (1 - b))), tw = sum(w);
    let alloc = w.map((x) => (x / tw) * B);
    for (let it = 0; it < 20; it++) {   // bornes ±50 % de la dépense actuelle
      const lo = C.map((x) => x.s * 0.5), hi = C.map((x) => x.s * 1.5);
      const fixed = alloc.map((x, k) => x < lo[k] ? lo[k] : x > hi[k] ? hi[k] : null);
      const rest = B - sum(fixed.map((x) => x ?? 0)), free = fixed.map((x) => x === null);
      const tf = sum(w.filter((_, k) => free[k]));
      if (!free.some(Boolean)) { alloc = fixed; break; }
      alloc = fixed.map((x, k) => x ?? (w[k] / tf) * rest);
    }
    const k = (s, x) => x.a * Math.pow(s, b);
    const out = C.map((x, j) => ({ ...x, n: alloc[j], cv0: x.v, cv1: k(alloc[j], x) }));
    const c0 = sum(out.map((x) => x.cv0)), c1 = sum(out.map((x) => x.cv1));
    return {
      resume: [K('Conversions actuelles', nb(c0, 1)), K('Conversions modélisées', nb(c1, 1), c1 >= c0 ? 'ok' : 'warn'), K('CPA modélisé', eur(B / (c1 || 1), 0))],
      sections: [S.table('Répartition proposée', ['Canal', 'Dépense actuelle', 'Dépense proposée', 'Variation', 'CPA actuel', 'CPA modélisé'], out.map((x) => [x.c, eur(x.s, 0), eur(x.n, 0), (x.n >= x.s ? '+' : '') + Math.round(((x.n - x.s) / x.s) * 100) + ' %', eur(x.s / (x.cv0 || 1), 0), eur(x.n / (x.cv1 || 1), 0)])), S.texte('Limites', 'Le modèle est un point de départ : confirmez chaque déplacement par un test (±10 à 20 % pendant 2 semaines) avant de basculer le budget.')],
      exports: [exCSV('repartition-budget.csv', [['Canal', 'Dépense actuelle', 'Dépense proposée'], ...out.map((x) => [x.c, r2(x.s), r2(x.n)])])],
    };
  },
};

const RYTHME = {
  id: 'rythme-budget', cat: 'budget', nom: 'Rythme du budget & prévision de fin de mois', source: 'ppc-strategist',
  desc: 'Compare la dépense réelle au rythme attendu, prévoit la dépense de fin de mois et le budget quotidien à viser.',
  champs: [
    { id: 'budget', label: 'Budget mensuel (€)', type: 'number', defaut: 3000, depuis: 'budget_mensuel' },
    { id: 'depense', label: 'Dépense à date (€)', type: 'number', defaut: 1280 },
    { id: 'ecoules', label: 'Jours écoulés', type: 'number', defaut: 13 },
    { id: 'jours', label: 'Jours du mois', type: 'number', defaut: 31 },
  ],
  exemple: { budget: 3000, depense: 1280, ecoules: 13, jours: 31 },
  run(i) {
    const B = nz(num(i.budget)), d = nz(num(i.depense)), e = nz(num(i.ecoules), 1), J = nz(num(i.jours), 30);
    const att = (B * e) / J, prev = (d / e) * J, ecart = att ? ((d - att) / att) * 100 : 0;
    const reste = Math.max(0, B - d), jr = Math.max(1, J - e), quot = reste / jr;
    const etat = Math.abs(ecart) <= 5 ? 'ok' : Math.abs(ecart) <= 15 ? 'warn' : 'bad';
    return { resume: [K('Écart au rythme', r1(ecart) + ' %', etat), K('Prévision fin de mois', eur(prev, 0), prev > B * 1.05 ? 'bad' : 'ok'), K('Budget quotidien à viser', eur(quot, 0))], sections: [S.liste('Lecture', [`Dépense attendue à J${e} : ${eur(att, 0)} — réelle : ${eur(d, 0)}.`, ecart > 5 ? 'Sur-rythme : réduisez les budgets quotidiens ou resserrez le ciblage.' : ecart < -5 ? 'Sous-rythme : élargissez les termes, relevez les cibles ou les budgets.' : 'Rythme conforme.', `Il reste ${eur(reste, 0)} sur ${jr} jours.`])], exports: [] };
  },
};

const PREVI = {
  id: 'previsions', cat: 'budget', nom: 'Prévisions de résultats (3 scénarios)', source: 'ppc-strategist',
  desc: 'Projette clics, conversions, CPA et ROAS depuis un budget, un CPC et un taux de conversion, avec scénarios prudent / central / favorable.',
  champs: [
    { id: 'budget', label: 'Budget mensuel (€)', type: 'number', defaut: 3000, depuis: 'budget_mensuel' },
    { id: 'cpc', label: 'CPC moyen (€)', type: 'number', defaut: 1.8 },
    { id: 'cvr', label: 'Taux de conversion (%)', type: 'number', defaut: 6, depuis: 'taux_conv_pct' },
    { id: 'valeur', label: 'Valeur d\'une conversion (€)', type: 'number', defaut: 180, depuis: 'panier_moyen' },
  ],
  exemple: { budget: 3000, cpc: 1.8, cvr: 6, valeur: 180 },
  run(i) {
    const B = nz(num(i.budget)), sc = [['Prudent', 1.2, 0.75], ['Central', 1, 1], ['Favorable', 0.85, 1.2]];
    const rows = sc.map(([n, fc, fv]) => { const cpc = nz(num(i.cpc)) * fc, cvr = (nz(num(i.cvr)) / 100) * fv, clk = B / cpc, cv = clk * cvr; return [n, nb(clk), nb(cv, 1), eur(B / (cv || 1), 0), r2((cv * nz(num(i.valeur))) / (B || 1)) + '×']; });
    return { resume: [K('Conversions (central)', rows[1][2]), K('CPA (central)', rows[1][3])], sections: [S.table('Scénarios (CPC ±20 %, conversion ±25 %)', ['Scénario', 'Clics', 'Conversions', 'CPA', 'ROAS'], rows)], exports: [exCSV('previsions.csv', [['Scénario', 'Clics', 'Conversions', 'CPA', 'ROAS'], ...rows])] };
  },
};

const TYPE = {
  id: 'choix-type-campagne', cat: 'budget', nom: 'Choix du type de campagne', source: 'ppc-strategist',
  desc: 'Recommande Search, AI Max, PMax, Shopping, Demand Gen ou YouTube selon objectif, catalogue, budget, volume et assets.',
  champs: [
    { id: 'objectif', label: 'Objectif', type: 'select', options: [['leads', 'Leads'], ['ventes', 'Ventes en ligne'], ['local', 'Visites en magasin / appels'], ['notoriete', 'Notoriété']], defaut: 'leads' },
    { id: 'catalogue', label: 'Catalogue produits ?', type: 'select', options: [['non', 'Non'], ['oui', 'Oui']], defaut: 'non' },
    { id: 'budget', label: 'Budget mensuel (€)', type: 'number', defaut: 3000, depuis: 'budget_mensuel' },
    { id: 'conv', label: 'Conversions / mois', type: 'number', defaut: 40 },
    { id: 'assets', label: 'Assets créatifs (images + vidéos) disponibles', type: 'select', options: [['peu', 'Peu'], ['bien', 'Suffisants']], defaut: 'peu' },
  ],
  exemple: { objectif: 'leads', catalogue: 'non', budget: 3000, conv: 40, assets: 'peu' },
  run(i) {
    const B = nz(num(i.budget)), c = nz(num(i.conv)), R = [];
    R.push(['Search (mots-clés exacts/expression)', 'Toujours', 'Intention directe : socle de toute stratégie ; négatifs au niveau campagne.']);
    if (i.objectif !== 'notoriete') R.push(['AI Max pour la Recherche', c >= 30 ? 'Oui, après contrôles URL/marque/négatifs' : 'Plus tard', 'Étend la portée au-delà des mots-clés (remplace les DSA en 2027) ; exige un suivi fiable.']);
    if (i.catalogue === 'oui') R.push(['Shopping / PMax avec flux', 'Oui', 'Flux propre, étiquettes de marge, exclusions de marque.']);
    if (B >= 2500 && c >= 30 && i.objectif !== 'notoriete') R.push(['Performance Max', i.assets === 'bien' ? 'Oui' : 'Après constitution des assets', 'Groupes d\'assets complets, signaux d\'audience, rapport par canal.']);
    if (B >= 4000) R.push(['Demand Gen', 'Oui (retargeting + prospection)', 'Pas d\'audiences similaires : utiliser listes clients et signaux.']);
    if (i.objectif === 'notoriete') R.push(['YouTube / Demand Gen vidéo', 'Oui', 'Mesure : portée, étude d\'incrémentalité.']);
    if (i.objectif === 'local') R.push(['Search + assets de lieu / appels', 'Oui', 'Fiche établissement à jour, horaires exacts, pas de fausses 24/7.']);
    return { resume: [K('Types retenus', R.length)], sections: [S.table('Recommandations', ['Type', 'Décision', 'Condition / détail'], R)], exports: [] };
  },
};

export default [SEUIL, ENCH, NOMS, REPART, RYTHME, PREVI, TYPE];
