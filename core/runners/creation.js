// Catégorie CRÉATION — recodage des agents : paid-media-creative-strategist, paid-social-strategist, design (specs).
import { S, K, ex, exCSV, parseCSV, col, num, nz, r1, r2, pct, eur, nb, pc, sum, mean, slope, mots, norm, sans, uniq, lignes, cap, trunc, slug, nProp, jsonX } from '../lib/util.js';

const sansAcc = (s) => norm(s);
const mauvaisTitre = (t) => {
  const p = [];
  if (/!/.test(t)) p.push('point d\'exclamation interdit dans un titre');
  if (/[.]$/.test(t)) p.push('point final (incohérent à la recombinaison)');
  if (/^(et|ou|mais|puis|donc)\b/i.test(t)) p.push('commence par une conjonction (dépend d\'un autre titre)');
  if (/([!?.,;:€$*#])\1{1,}/.test(t)) p.push('ponctuation répétée');
  if (/\b[A-ZÀ-Ý]{5,}\b/.test(t)) p.push('majuscules abusives');
  if (/\b(n°\s?1|meilleur|le plus|premier)\b/i.test(t)) p.push('superlatif à justifier (preuve vérifiable requise)');
  return p;
};

const RSA = {
  id: 'rsa-builder', cat: 'creation', nom: 'Constructeur RSA (15 titres / 4 descriptions)', source: 'paid-media-creative-strategist',
  desc: 'Génère et valide des annonces responsives Search : limites 30/90, catégories variées, anti-doublons, règles éditoriales, export Google Ads Editor.',
  champs: [
    { id: 'entreprise', label: 'Nom de l\'entreprise', type: 'text', depuis: 'entreprise' },
    { id: 'motcle', label: 'Mot-clé principal', type: 'text', defaut: 'plombier' },
    { id: 'ville', label: 'Ville / zone', type: 'text', depuis: 'ville' },
    { id: 'benefices', label: 'Bénéfices (un par ligne)', type: 'textarea', rows: 4 },
    { id: 'preuves', label: 'Preuves vérifiables (un par ligne)', type: 'textarea', rows: 3 },
    { id: 'ctas', label: 'Appels à l\'action (un par ligne)', type: 'textarea', rows: 3 },
    { id: 'offre', label: 'Offre / prix (facultatif)', type: 'text' },
    { id: 'url', label: 'URL finale', type: 'text', depuis: 'site' },
    { id: 'campagne', label: 'Nom de campagne (export)', type: 'text', defaut: 'Search_Plomberie_Grenoble' },
    { id: 'groupe', label: 'Groupe d\'annonces (export)', type: 'text', defaut: 'plombier-urgence' },
  ],
  exemple: { entreprise: 'Plomberie Alpes', motcle: 'plombier', ville: 'Grenoble', benefices: 'Intervention en 1 heure\nDevis gratuit sous 24 h\nTarifs clairs avant travaux\nDisponible 7j/7', preuves: '15 ans d\'expérience\nNote 4,8/5 sur 312 avis\nArtisan certifié RGE', ctas: 'Appelez-nous\nDemandez un devis\nRéservez en ligne', offre: 'Dès 69 € le déplacement', url: 'https://example.fr/plombier-grenoble', campagne: 'Search_Plomberie_Grenoble', groupe: 'plombier-urgence' },
  run(i) {
    const { entreprise: E = '', motcle: M = '', ville: V = '', offre: O = '' } = i;
    const benef = lignes(i.benefices), preu = lignes(i.preuves), ctas = lignes(i.ctas);
    const Mc = cap(M);
    const cand = [];
    const add = (cat, t) => t && cand.push({ cat, t: t.replace(/\s+/g, ' ').trim() });
    if (E) { add('Marque', E); add('Marque', `${E}${V ? ' ' + V : ''}`); add('Marque', `${E} — Site officiel`); }
    if (M) { add('Mot-clé', Mc); if (V) { add('Mot-clé', `${Mc} à ${V}`); add('Mot-clé', `${Mc} ${V}`); add('Mot-clé', `${Mc} près de vous`); } add('Mot-clé', `${Mc} professionnel`); add('Mot-clé', `${Mc} : devis rapide`); }
    benef.forEach((b) => add('Bénéfice', b));
    preu.forEach((p) => add('Preuve', p));
    ctas.forEach((c) => { add('Action', c); if (M) add('Action', `${c} — ${M}`); });
    if (O) add('Offre', O);
    if (V) add('Local', `Service à ${V} et alentours`);
    const vu = new Set(), ok = [], trop = [];
    for (const c of cand) {
      const k = sansAcc(c.t);
      if (vu.has(k)) continue; vu.add(k);
      if (c.t.length > 30) { trop.push(c); continue; }
      if (mauvaisTitre(c.t).length) continue;
      ok.push(c);
    }
    // sélection équilibrée par catégorie
    const parCat = {};
    ok.forEach((c) => (parCat[c.cat] ??= []).push(c));
    const cats = Object.keys(parCat), sel = [];
    while (sel.length < 15 && cats.some((c) => parCat[c].length)) for (const c of cats) { if (sel.length < 15 && parCat[c].length) sel.push(parCat[c].shift()); }
    // descriptions
    const descs = [];
    const essais = [];
    const nb_ = Math.max(1, benef.length), np_ = Math.max(1, preu.length), nc_ = Math.max(1, ctas.length);
    for (let a = 0; a < nb_; a++) for (let b = 0; b < np_; b++) for (let c = 0; c < nc_; c++) {
      const cta = ctas[c] ? ctas[c] + (V ? ' à ' + V : '') : '';
      essais.push({ a, b, c, parts: [benef[a], preu[b], cta].filter(Boolean) });
    }
    const mk = (parts) => { for (let k = parts.length; k >= 1; k--) { const d = parts.slice(0, k).map((p) => p.replace(/[.!]+$/, '')).join('. ') + '.'; if (d.length <= 90 && d.length >= 40 && (d.match(/!/g) || []).length <= 1) return d; } return null; };
    const usedA = new Set(), usedB = new Set();
    for (const pass of [0, 1]) for (const e of essais) {
      if (descs.length >= 4) break;
      if (pass === 0 && (usedA.has(e.a) || usedB.has(e.b))) continue;
      const d = mk(e.parts);
      if (d && !descs.some((x) => sansAcc(x) === sansAcc(d))) { descs.push(d); usedA.add(e.a); usedB.add(e.b); }
    }
    if (O && descs.length < 4) { const d = `${O}. ${ctas[0] || 'Contactez-nous'}${V ? ' à ' + V : ''}.`; if (d.length <= 90) descs.push(d); }
    const H = sel.map((x) => x.t), D = descs.slice(0, 4);
    const contient = (t) => M && sansAcc(t).includes(sansAcc(M));
    let sc = 0;
    sc += Math.min(H.length, 15) / 15 * 35; sc += D.length / 4 * 15;
    sc += Math.min(H.filter(contient).length, 3) / 3 * 20 + (D.some(contient) ? 10 : 0);
    sc += (new Set(sel.map((x) => x.cat)).size / 6) * 10; sc += Math.min(1, mean(H.map((h) => h.length)) / 24) * 10;
    sc = Math.round(sc);
    const force = sc >= 85 ? 'Excellente' : sc >= 65 ? 'Bonne' : sc >= 40 ? 'Moyenne' : 'Faible';
    const path1 = slug(M).slice(0, 15), path2 = slug(V).slice(0, 15);
    const head = ['Campaign', 'Ad Group', 'Ad type', ...Array.from({ length: 15 }, (_, n) => `Headline ${n + 1}`), ...Array.from({ length: 4 }, (_, n) => `Description ${n + 1}`), 'Path 1', 'Path 2', 'Final URL'];
    const row = [i.campagne, i.groupe, 'Responsive search ad', ...Array.from({ length: 15 }, (_, n) => H[n] || ''), ...Array.from({ length: 4 }, (_, n) => D[n] || ''), path1, path2, i.url];
    return {
      resume: [K('Titres valides', `${H.length} / 15`, H.length >= 12 ? 'ok' : H.length >= 8 ? 'warn' : 'bad'), K('Descriptions', `${D.length} / 4`, D.length === 4 ? 'ok' : 'warn'), K('Force estimée (locale)', `${force} · ${sc}/100`, sc >= 65 ? 'ok' : 'warn'), K('Titres trop longs écartés', trop.length, trop.length ? 'warn' : 'ok')],
      sections: [
        S.table('Titres (30 caractères max)', ['#', 'Titre', 'Car.', 'Catégorie'], sel.map((x, n) => [n + 1, x.t, x.t.length, x.cat])),
        S.table('Descriptions (90 caractères max)', ['#', 'Description', 'Car.'], D.map((d, n) => [n + 1, d, d.length])),
        trop.length ? S.table('Écartés : dépassent 30 caractères', ['Texte', 'Car.', 'Proposition'], trop.map((c) => [c.t, c.t.length, trunc(c.t, 30)])) : null,
        S.texte('Contrôle', `Chemins d'affichage : /${path1}/${path2}. La force affichée est une estimation locale ; Google calcule la force réelle dans le compte. Épinglez le moins possible.`),
      ].filter(Boolean),
      exports: [exCSV('rsa-google-ads-editor.csv', [head, row]), ex('rsa.json', jsonX({ headlines: H, descriptions: D, path1, path2, finalUrl: i.url }), 'application/json')],
    };
  },
};

const PMAX = {
  id: 'pmax-assets', cat: 'creation', nom: 'Assets Performance Max', source: 'paid-media-creative-strategist · ppc-strategist',
  desc: 'Valide un groupe d\'assets PMax : nombre et longueurs des textes, nom d\'entreprise (25 car.), ratios d\'images et logos, vidéo.',
  champs: [
    { id: 'nom', label: 'Nom d\'entreprise (25 max)', type: 'text', depuis: 'entreprise' },
    { id: 'titres', label: 'Titres ≤ 30 (3 à 15, un par ligne)', type: 'textarea', rows: 5 },
    { id: 'longs', label: 'Titres longs ≤ 90 (1 à 5)', type: 'textarea', rows: 3 },
    { id: 'descs', label: 'Descriptions ≤ 90 (2 à 5, dont une ≤ 60)', type: 'textarea', rows: 4 },
    { id: 'images', label: 'Images (nombre par ratio) : paysage 1,91:1 / carré 1:1 / portrait 4:5 — ex : 2,3,1', type: 'text', defaut: '2,3,1' },
    { id: 'logos', label: 'Logos (carré 1:1, horizontal 4:1) — ex : 1,1', type: 'text', defaut: '1,0' },
    { id: 'video', label: 'Vidéos fournies', type: 'number', defaut: 0 },
  ],
  exemple: { nom: 'Plomberie Alpes', titres: 'Plombier à Grenoble\nIntervention en 1 heure\nDevis gratuit sous 24 h\nDisponible 7j/7\nArtisan certifié RGE', longs: 'Plombier à Grenoble : intervention en 1 heure, devis gratuit sous 24 h', descs: 'Dépannage plomberie à Grenoble 7j/7. Devis gratuit.\nTarifs clairs avant travaux, 15 ans d\'expérience, artisan certifié.', images: '2,3,1', logos: '1,0', video: 0 },
  run(i) {
    const T = lignes(i.titres), L = lignes(i.longs), D = lignes(i.descs);
    const [pa, ca, po] = String(i.images).split(',').map((x) => nz(num(x))), [ls, lh] = String(i.logos).split(',').map((x) => nz(num(x)));
    const pb = [];
    const c = (ok, txt, bloc = true) => pb.push({ ok, txt, bloc });
    c((i.nom || '').length > 0 && i.nom.length <= 25, `Nom d'entreprise : ${(i.nom || '').length}/25`);
    c(T.length >= 3 && T.length <= 15, `Titres : ${T.length} (3 à 15)`);
    T.filter((t) => t.length > 30).forEach((t) => c(false, `Titre > 30 car. (${t.length}) : « ${t} »`));
    c(L.length >= 1 && L.length <= 5, `Titres longs : ${L.length} (1 à 5)`);
    L.filter((t) => t.length > 90).forEach((t) => c(false, `Titre long > 90 car. (${t.length}) : « ${t} »`));
    c(D.length >= 2 && D.length <= 5, `Descriptions : ${D.length} (2 à 5)`);
    D.filter((t) => t.length > 90).forEach((t) => c(false, `Description > 90 car. (${t.length})`));
    c(D.some((t) => t.length <= 60), 'Au moins une description ≤ 60 caractères');
    c(uniq(T.map(sansAcc)).length === T.length, 'Aucun titre en double');
    c(pa >= 1 && ca >= 1, `Images paysage/carrées : ${pa}/${ca} (≥ 1 de chaque)`);
    c(po >= 1, `Image portrait 4:5 : ${po} (recommandée)`, false);
    c(ls >= 1, `Logo carré 1:1 : ${ls}`);
    c(lh >= 1, `Logo horizontal 4:1 : ${lh} (recommandé)`, false);
    c(nz(num(i.video)) >= 1, 'Vidéo fournie (sinon Google en génère une automatiquement — option d\'exclusion à vérifier dans le groupe d\'assets)', false);
    const blocs = pb.filter((x) => !x.ok && x.bloc).length;
    return {
      resume: [K('Bloquants', blocs, blocs ? 'bad' : 'ok'), K('Recommandations', pb.filter((x) => !x.ok && !x.bloc).length, 'warn')],
      sections: [S.liste('Contrôles', pb.map((x) => ({ txt: x.txt, e: x.ok ? 'ok' : x.bloc ? 'bad' : 'warn' })))],
      exports: [exCSV('pmax-assets.csv', [['Type', 'Texte', 'Car.'], ...T.map((t) => ['Titre', t, t.length]), ...L.map((t) => ['Titre long', t, t.length]), ...D.map((t) => ['Description', t, t.length]), ['Nom entreprise', i.nom, (i.nom || '').length]])],
    };
  },
};

const LIM = { meta: { t: [125, 'Texte principal (125 avant « Voir plus »)'], h: [40, 'Titre'], d: [30, 'Description'] }, linkedin: { t: [150, 'Texte d\'intro (150 avant troncature)'], h: [70, 'Titre'], d: [100, 'Description'] }, tiktok: { t: [100, 'Texte d\'annonce'], h: [40, 'Appel'], d: [40, 'Complément'] } };
const FRAMES = {
  PAS: (p) => `${p.probleme}\nPlus ça dure, plus ça coûte.\n${p.produit} : ${p.benefice}. ${p.cta}.`,
  AIDA: (p) => `${p.probleme} ? ${p.produit} change la donne.\n${p.benefice}. ${p.preuve}.\n${p.offre}. ${p.cta}.`,
  BAB: (p) => `Avant : ${p.probleme}.\nAprès : ${p.benefice}.\nLe pont : ${p.produit}. ${p.cta}.`,
  '4U': (p) => `${p.benefice} — utile, urgent (${p.offre}), unique (${p.produit}), ultra-précis (${p.preuve}). ${p.cta}.`,
  FAB: (p) => `${p.produit} : ${p.preuve} (fonction), donc ${p.benefice} (avantage), pour ${p.public} (bénéfice).`,
};
const SOCIAL = {
  id: 'textes-social', cat: 'creation', nom: 'Textes Meta / LinkedIn / TikTok', source: 'paid-social-strategist · ad-creative-strategist',
  desc: 'Applique PAS, AIDA, BAB, 4U, FAB à votre brief et contrôle les limites de chaque réseau.',
  champs: [
    { id: 'produit', label: 'Produit / service', type: 'text' }, { id: 'public', label: 'Public', type: 'text' },
    { id: 'probleme', label: 'Problème', type: 'text' }, { id: 'benefice', label: 'Bénéfice', type: 'text' },
    { id: 'preuve', label: 'Preuve', type: 'text' }, { id: 'offre', label: 'Offre', type: 'text' }, { id: 'cta', label: 'Appel à l\'action', type: 'text' },
    { id: 'reseau', label: 'Réseau', type: 'select', options: [['meta', 'Meta (Facebook / Instagram)'], ['linkedin', 'LinkedIn'], ['tiktok', 'TikTok']] },
  ],
  exemple: { produit: 'Plomberie Alpes', public: 'propriétaires de la métropole grenobloise', probleme: 'Une fuite un dimanche soir', benefice: 'Un plombier chez vous en 1 heure', preuve: '4,8/5 sur 312 avis', offre: 'Déplacement dès 69 €', cta: 'Appelez maintenant', reseau: 'meta' },
  run(i) {
    const lim = LIM[i.reseau] || LIM.meta;
    const rows = Object.entries(FRAMES).map(([n, f]) => { const t = f(i); return [n, t, t.length, t.length <= lim.t[0] ? 'OK' : `Dépasse de ${t.length - lim.t[0]} (début visible : ${lim.t[0]})`]; });
    return { resume: [K('Réseau', i.reseau), K('Limite texte', lim.t[0])], sections: [S.table(`Variantes — ${lim.t[1]}`, ['Cadre', 'Texte', 'Car.', 'Contrôle'], rows), S.texte('Limites de champs', `${lim.h[1]} ≤ ${lim.h[0]} · ${lim.d[1]} ≤ ${lim.d[0]}. Placez le message essentiel dans les ${lim.t[0]} premiers caractères.`)], exports: [exCSV('textes-social.csv', [['Cadre', 'Texte'], ...rows.map((r) => [r[0], r[1]])])] };
  },
};

const MATRICE = {
  id: 'matrice-variantes', cat: 'creation', nom: 'Matrice de variantes (20+ annonces)', source: 'ad-creative-strategist',
  desc: 'Croise accroches × bénéfices × appels à l\'action et ne garde que les variantes qui tiennent dans la limite du réseau.',
  champs: [
    { id: 'hooks', label: 'Accroches', type: 'textarea', rows: 3 }, { id: 'benef', label: 'Bénéfices', type: 'textarea', rows: 3 }, { id: 'ctas', label: 'Appels à l\'action', type: 'textarea', rows: 3 },
    { id: 'limite', label: 'Limite de caractères', type: 'select', options: [['30', 'Google titre — 30'], ['90', 'Google description — 90'], ['40', 'Meta titre — 40'], ['70', 'LinkedIn titre — 70'], ['100', 'TikTok — 100']], defaut: '30' },
    { id: 'max', label: 'Nombre maximum', type: 'number', defaut: 24 },
  ],
  exemple: { hooks: 'Fuite d\'eau ?\nRadiateur en panne ?\nChauffe-eau HS ?', benef: 'Chez vous en 1 h\nDevis gratuit\nPrix annoncé avant', ctas: 'Appelez\nRéservez', limite: '40', max: 24 },
  run(i) {
    const L = nz(num(i.limite), 30), H = lignes(i.hooks), B = lignes(i.benef), C = lignes(i.ctas);
    const v = [];
    for (const h of H) for (const b of B) { v.push([h, b].join(' ')); for (const c of C) v.push(`${b} — ${c}`, `${h} ${c}`); }
    const vu = new Set(), ok = [];
    for (const t of v) { const k = sansAcc(t); if (!vu.has(k) && t.length <= L && !mauvaisTitre(t).length) { vu.add(k); ok.push(t); } }
    ok.sort((a, b) => b.length - a.length);
    const out = ok.slice(0, nz(num(i.max), 24));
    return { resume: [K('Variantes valides', out.length, out.length >= 12 ? 'ok' : 'warn'), K('Combinaisons testées', v.length)], sections: [S.table('Variantes', ['#', 'Texte', 'Car.'], out.map((t, n) => [n + 1, t, t.length]))], exports: [exCSV('variantes.csv', [['Texte', 'Car.'], ...out.map((t) => [t, t.length])])] };
  },
};

const PLANTEST = {
  id: 'plan-test-creatif', cat: 'creation', nom: 'Plan de test créatif A/B', source: 'ad-creative-strategist · experiment-tracker',
  desc: 'Calcule la taille d\'échantillon et la durée, puis rédige hypothèse, règle d\'arrêt et critères de décision.',
  champs: [
    { id: 'variable', label: 'Variable testée (une seule)', type: 'select', options: [['accroche', 'Accroche'], ['visuel', 'Visuel'], ['cta', 'Appel à l\'action'], ['offre', 'Offre'], ['format', 'Format']] },
    { id: 'hyp', label: 'Hypothèse', type: 'text' },
    { id: 'kpi', label: 'KPI principal', type: 'select', options: [['CTR', 'CTR'], ['Taux de conversion', 'Taux de conversion']] },
    { id: 'base', label: 'Taux de référence (%)', type: 'number', defaut: 3 },
    { id: 'mde', label: 'Amélioration relative à détecter (%)', type: 'number', defaut: 20 },
    { id: 'trafic', label: 'Impressions (ou visites) par jour et par variante', type: 'number', defaut: 800 },
    { id: 'conf', label: 'Confiance (%)', type: 'select', options: [['95', '95'], ['90', '90'], ['99', '99']], defaut: '95' },
  ],
  exemple: { variable: 'accroche', hyp: 'Une accroche orientée urgence augmente le CTR', kpi: 'CTR', base: 3, mde: 20, trafic: 800, conf: '95' },
  run(i) {
    const p = nz(num(i.base)) / 100, mde = nz(num(i.mde)) / 100, a = 1 - nz(num(i.conf), 95) / 100;
    const n = nProp(p, mde, a, 0.8), jours = Math.ceil(n / Math.max(1, nz(num(i.trafic))));
    return {
      resume: [K('Échantillon / variante', nb(n)), K('Durée estimée', jours + ' jours', jours <= 28 ? 'ok' : 'warn'), K('Puissance', '80 %')],
      sections: [S.liste('Plan', [`Variable : ${i.variable} (une seule à la fois ; le reste identique).`, `Hypothèse : ${i.hyp}.`, `KPI : ${i.kpi} (référence ${r2(p * 100)} %, cible ${r2(p * (1 + mde) * 100)} %).`, `Répartition : 50 / 50, ${nb(n)} par variante, ${jours} jours (cycles complets de 7 jours).`, 'Règle d\'arrêt : ne pas conclure avant l\'échantillon atteint, même si une variante mène ; pas de modification en cours de test.', 'Décision : si p < ' + r2(a) + ' → adopter la gagnante ; sinon conserver le contrôle et tester une idée plus différente.']),
        jours > 28 ? S.texte('Alerte', 'Durée > 4 semaines : augmentez l\'effet à détecter, regroupez le trafic ou testez un élément à plus fort impact.') : null].filter(Boolean),
      exports: [ex('plan-test.txt', `PLAN DE TEST\nVariable: ${i.variable}\nHypothèse: ${i.hyp}\nKPI: ${i.kpi}\nÉchantillon/variante: ${n}\nDurée: ${jours} jours\n`)],
    };
  },
};

const FATIGUE = {
  id: 'fatigue-creative', cat: 'creation', nom: 'Détecteur de fatigue créative', source: 'ad-creative-strategist · paid-social-strategist',
  desc: 'Repère les annonces dont le CTR baisse alors que la fréquence monte, et classe les renouvellements par dépense.',
  champs: [
    { id: 'csv', label: 'CSV : Date;Annonce;Impressions;Clics;Fréquence;Coût', type: 'csv', rows: 8 },
    { id: 'freq', label: 'Seuil de fréquence', type: 'number', defaut: 3.5 }, { id: 'baisse', label: 'Baisse de CTR (%)', type: 'number', defaut: 20 },
  ],
  exemple: { csv: ['Date;Annonce;Impressions;Clics;Fréquence;Coût', ...[0, 1, 2, 3, 4, 5].flatMap((d) => [`2026-11-${10 + d * 3};Visuel A;${5000};${Math.round(150 - d * 20)};${(1.8 + d * 0.5).toFixed(1)};${120}`, `2026-11-${10 + d * 3};Visuel B;${4000};${Math.round(110 + d * 3)};${(1.6 + d * 0.1).toFixed(1)};${90}`])].join('\n'), freq: 3.5, baisse: 20 },
  run(i) {
    const { head, rows } = parseCSV(i.csv, ['date', 'annonce', 'impressions']);
    const c = { d: col(head, 'date', 'jour'), a: col(head, 'annonce', 'ad', 'creative'), imp: col(head, 'impressions'), clk: col(head, 'clics', 'clicks'), f: col(head, 'frequence', 'fréquence', 'frequency'), cost: col(head, 'cout', 'coût', 'cost') };
    const g = {};
    rows.forEach((r) => (g[r[c.a]] ??= []).push({ d: r[c.d], imp: num(r[c.imp]), clk: num(r[c.clk]), f: c.f > -1 ? num(r[c.f]) : NaN, cost: c.cost > -1 ? num(r[c.cost]) : 0 }));
    const sf = nz(num(i.freq), 3.5), sb = nz(num(i.baisse), 20);
    const out = Object.entries(g).map(([a, v]) => {
      v.sort((x, y) => String(x.d).localeCompare(String(y.d)));
      const ctr = v.map((x) => pct(x.clk, x.imp)), h = Math.max(1, v.length >> 1);
      const first = mean(ctr.slice(0, h)), last = mean(ctr.slice(-h)), chg = first ? ((last - first) / first) * 100 : 0;
      const fr = v.length ? v[v.length - 1].f : NaN, cost = sum(v.map((x) => x.cost));
      const fat = chg <= -sb && (Number.isNaN(fr) || fr >= sf);
      return { a, chg, fr, cost, fat, pente: slope(ctr), n: v.length };
    }).sort((x, y) => Number(y.fat) - Number(x.fat) || y.cost - x.cost);
    return { resume: [K('Annonces fatiguées', out.filter((x) => x.fat).length + ' / ' + out.length, out.some((x) => x.fat) ? 'bad' : 'ok')], sections: [S.table('Annonces', ['Annonce', 'Points', 'Évolution CTR', 'Fréquence', 'Coût', 'Verdict'], out.map((x) => [x.a, x.n, r1(x.chg) + ' %', Number.isNaN(x.fr) ? '—' : r1(x.fr), eur(x.cost, 0), x.fat ? 'Renouveler' : 'Stable']))], exports: [exCSV('fatigue-creative.csv', [['Annonce', 'Evolution CTR %', 'Fréquence', 'Coût', 'Verdict'], ...out.map((x) => [x.a, r1(x.chg), x.fr, x.cost, x.fat ? 'Renouveler' : 'Stable'])])] };
  },
};

const SPECS = [
  ['Google — PMax / Display', 'Image paysage', '1,91:1', '1200×628', 'min 600×314 · ≤ 5 120 Ko'],
  ['Google — PMax / Display', 'Image carrée', '1:1', '1200×1200', 'min 300×300 · ≤ 5 120 Ko'],
  ['Google — PMax / Display', 'Image portrait', '4:5', '960×1200', 'min 480×600'],
  ['Google — PMax / Display', 'Logo carré', '1:1', '1200×1200', 'min 128×128'],
  ['Google — PMax / Display', 'Logo horizontal', '4:1', '1200×300', 'min 512×128'],
  ['Google — YouTube / PMax / Demand Gen', 'Vidéo', '16:9, 1:1, 9:16', '1920×1080 / 1080×1080 / 1080×1920', 'PMax : 10 s minimum'],
  ['Meta', 'Flux image', '1:1 ou 4:5', '1080×1080 / 1080×1350', 'texte < 20 % de l\'image conseillé'],
  ['Meta', 'Stories / Reels', '9:16', '1080×1920', 'zones de sécurité haut et bas ≈ 14 %'],
  ['Meta', 'Lien (paysage)', '1,91:1', '1200×628', ''],
  ['TikTok', 'Vidéo in-feed', '9:16', '1080×1920', 'min 540×960 · 5–60 s (9–15 s conseillé)'],
  ['LinkedIn', 'Image unique', '1,91:1 ou 1:1', '1200×627 / 1200×1200', ''],
  ['LinkedIn', 'Vidéo', '16:9, 1:1, 9:16', '1920×1080', '3 s à 30 min'],
];
const SPECS_RUN = {
  id: 'specs-creatives', cat: 'creation', nom: 'Bibliothèque de formats publicitaires', source: 'design-ui-designer · paid-social-strategist',
  desc: 'Ratios, dimensions et poids par plateforme, filtrables. À confirmer dans l\'aide de la plateforme avant production.',
  champs: [{ id: 'filtre', label: 'Filtre (plateforme ou format)', type: 'text' }],
  exemple: { filtre: 'Meta' },
  run({ filtre }) {
    const f = norm(filtre || '');
    const rows = SPECS.filter((r) => !f || norm(r.join(' ')).includes(f));
    return { resume: [K('Formats', rows.length)], sections: [S.table('Formats', ['Plateforme', 'Format', 'Ratio', 'Dimensions recommandées', 'Contraintes'], rows)], exports: [exCSV('formats-pub.csv', [['Plateforme', 'Format', 'Ratio', 'Dimensions', 'Contraintes'], ...rows])] };
  },
};

const REGISTRE = {
  id: 'registre-assets-ia', cat: 'creation', nom: 'Registre des assets générés par IA', source: 'compliance · ad-creative-strategist',
  desc: 'Trace chaque asset (outil, rôle de l\'IA, validation humaine) et liste ceux à étiqueter « contenu généré par IA ».',
  champs: [{ id: 'csv', label: 'CSV : Asset;Type;Outil;Origine (H/M/G);Date;Validé par', type: 'csv', rows: 8 }],
  exemple: { csv: 'Asset;Type;Outil;Origine;Date;Validé par\nTitre 3 RSA;Texte;Assistant IA;G;2026-12-10;Guillaume\nBannière 1200x628;Image;Générateur d\'images;G;2026-12-11;\nDescription 2;Texte;Assistant IA;M;2026-12-12;Guillaume\nLogo;Image;Interne;H;2026-01-05;Guillaume' },
  run({ csv }) {
    const { head, rows } = parseCSV(csv, ['asset', 'type', 'outil', 'origine']);
    const o = col(head, 'origine'), v = col(head, 'valide', 'validé');
    const L = rows.map((r) => ({ r, ia: /^(g|m)/i.test(String(r[o]).trim()), val: String(r[v] ?? '').trim() }));
    const aEt = L.filter((x) => x.ia), sansV = aEt.filter((x) => !x.val);
    return { resume: [K('Assets IA', `${aEt.length} / ${L.length}`), K('Sans validation humaine', sansV.length, sansV.length ? 'bad' : 'ok')], sections: [S.table('Assets à étiqueter / valider', [...head, 'Action'], aEt.map((x) => [...x.r, x.val ? 'Cocher « généré par IA » si requis dans le compte' : 'Faire valider puis cocher « généré par IA »'])), S.texte('Rappel', 'L\'exigence d\'étiquetage doit être confirmée dans l\'aide Google Ads de votre compte (règle marquée « à confirmer » dans le module Conformité).')], exports: [exCSV('registre-assets-ia.csv', [[...head, 'Étiquette IA'], ...L.map((x) => [...x.r, x.ia ? 'oui' : 'non'])])] };
  },
};

export default [RSA, PMAX, SOCIAL, MATRICE, PLANTEST, FATIGUE, SPECS_RUN, REGISTRE];
