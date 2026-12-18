// Catégorie MOTS-CLÉS & REQUÊTES — recodage des agents : paid-media-search-query-analyst, ppc-strategist.
import { S, K, ex, exCSV, parseCSV, col, num, nz, r1, r2, pct, eur, nb, pc, sum, mean, mots, norm, uniq, lignes, cap, slug, jsonX } from '../lib/util.js';

const STOP = new Set(['de', 'du', 'la', 'le', 'les', 'un', 'une', 'des', 'a', 'et', 'en', 'au', 'aux', 'pour', 'sur', 'sous', 'avec', 'par', 'the', 'of', 'and', 'to', 'in', 'for']);
const grams = (m, n) => { const o = []; for (let i = 0; i + n <= m.length; i++) o.push(m.slice(i, i + n).join(' ')); return o; };

const EX_ST = `Terme de recherche;Coût;Clics;Impressions;Conversions
plombier grenoble;180,40;62;900;9
plombier grenoble urgence;96,00;31;410;5
plombier emploi grenoble;48,20;22;300;0
formation plombier gratuite;37,10;19;240;0
cours plomberie pdf;22,80;12;180;0
tuto plombier fuite;19,50;11;260;0
salaire plombier;31,00;14;320;0
plombier pas cher grenoble;54,00;17;260;2
recrutement plombier chauffagiste;28,90;9;120;0
devis plombier grenoble;72,00;24;310;4
comment reparer une fuite;41,70;21;520;0
plomberie diy youtube;17,80;10;200;0
offre emploi plombier;26,40;10;150;0
emploi plomberie grenoble;22,10;9;130;0
formation plomberie cap;33,50;13;190;0
formation plombier pole emploi;24,00;8;110;0
cours plomberie gratuit;18,90;8;120;0`;

const NGRAM = {
  id: 'ngram-termes', cat: 'mots-cles', nom: 'Analyse n-grammes des termes de recherche', source: 'paid-media-search-query-analyst',
  desc: 'Découpe les termes de recherche en 1, 2 et 3 mots, cumule coût et conversions, isole les modificateurs qui gaspillent et protège ceux qui convertissent.',
  champs: [
    { id: 'csv', label: 'Rapport des termes de recherche (CSV)', type: 'csv', rows: 8 },
    { id: 'cpa', label: 'CPA cible (€)', type: 'number', defaut: 60, depuis: 'cpa_cible' },
    { id: 'seuil', label: 'Seuil de gaspillage (€ sans conversion)', type: 'number', defaut: 20 },
    { id: 'min', label: 'Occurrences minimales', type: 'number', defaut: 2 },
    { id: 'protege', label: 'Mots à ne jamais exclure (cœur d\'activité, un par ligne)', type: 'textarea', rows: 3 },
  ],
  exemple: { csv: EX_ST, cpa: 60, seuil: 20, min: 2, protege: 'plombier\nplomberie\nfuite' },
  run({ csv, cpa, seuil, min, protege }) {
    const { head, rows } = parseCSV(csv, ['terme', 'search term', 'cout', 'cost']);
    const c = { t: col(head, 'terme de recherche', 'search term', 'requete', 'query'), cost: col(head, 'cout', 'coût', 'cost'), clk: col(head, 'clics', 'clicks'), imp: col(head, 'impressions', 'impr'), cv: col(head, 'conversions', 'conv.') };
    const G = {}, conv = new Set();
    const T = rows.map((r) => ({ t: r[c.t], cost: nz(num(r[c.cost])), clk: nz(num(r[c.clk])), cv: nz(num(r[c.cv])) }));
    T.forEach((x) => {
      const m = mots(x.t);
      const all = new Set([...grams(m, 1).filter((w) => !STOP.has(w) && w.length > 1), ...grams(m, 2), ...grams(m, 3)]);
      all.forEach((g) => { const e = (G[g] ??= { g, n: 0, cost: 0, clk: 0, cv: 0 }); e.n++; e.cost += x.cost; e.clk += x.clk; e.cv += x.cv; });
      if (x.cv > 0) all.forEach((g) => conv.add(g));
    });
    const S0 = nz(num(seuil), 20), mn = nz(num(min), 2), cib = nz(num(cpa), 60);
    const L = Object.values(G);
    const gasp = L.filter((e) => e.cv === 0 && e.cost >= S0 && e.n >= mn).sort((a, b) => b.cost - a.cost);
    const aProteger = L.filter((e) => e.cv > 0 && e.cost / e.cv <= cib && e.n >= 1).sort((a, b) => b.cv - a.cv).slice(0, 15);
    const totalCost = sum(T.map((x) => x.cost));
    const total0 = sum(T.filter((x) => x.cv === 0).map((x) => x.cost));
    const prot = new Set(lignes(protege).flatMap((x) => mots(x)));
    const touche = (e) => e.g.split(' ').every((w) => prot.has(w));
    const sug = gasp.filter((e) => !conv.has(e.g) && !touche(e) && (e.g.includes(' ') || e.n >= 3)).slice(0, 25);
    return {
      resume: [K('Dépense analysée', eur(totalCost, 0)), K('Dépense sans conversion', eur(total0, 0) + ' (' + Math.round(pct(total0, totalCost)) + ' %)', pct(total0, totalCost) > 25 ? 'bad' : 'warn'), K('N-grammes à exclure', sug.length, sug.length ? 'warn' : 'ok')],
      sections: [
        S.table('N-grammes qui gaspillent (aucune conversion)', ['N-gramme', 'Termes', 'Coût', 'Clics', 'Risque'], gasp.slice(0, 40).map((e) => [e.g, e.n, eur(e.cost), e.clk, conv.has(e.g) ? 'Présent dans des termes convertissants : ne pas exclure seul' : touche(e) ? 'Mot du cœur d\'activité : protégé' : e.g.includes(' ') || e.n >= 3 ? 'Exclusion sûre' : 'Mot unique : vérifier le sens métier'])),
        S.table('N-grammes à protéger / développer', ['N-gramme', 'Conv.', 'Coût', 'CPA'], aProteger.map((e) => [e.g, e.cv, eur(e.cost), eur(e.cost / e.cv)])),
        S.code('Négatifs suggérés (expression)', sug.map((e) => `"${e.g}"`).join('\n')),
      ],
      exports: [ex('negatifs-suggeres.txt', sug.map((e) => `"${e.g}"`).join('\n')), exCSV('ngrams.csv', [['N-gramme', 'Termes', 'Coût', 'Clics', 'Conversions'], ...L.sort((a, b) => b.cost - a.cost).map((e) => [e.g, e.n, r2(e.cost), e.clk, e.cv])])],
    };
  },
};

const PACKS = {
  standard: ['gratuit', 'gratuitement', 'emploi', 'recrutement', 'offre emploi', 'salaire', 'stage', 'alternance', 'formation', 'cours', 'tuto', 'tutoriel', 'pdf', 'wikipedia', 'definition', 'forum', 'youtube', 'comment faire', 'diy', 'occasion', 'cv'],
  b2c: ['gratuit', 'emploi', 'formation', 'cours', 'tuto', 'pdf', 'wikipedia', 'recrutement', 'salaire', 'stage', 'diy', 'soi meme', 'notice', 'mode d emploi'],
  ecommerce: ['gratuit', 'telecharger', 'pdf', 'avis negatif', 'contrefacon', 'replique', 'occasion', 'reparation', 'sav', 'notice', 'emploi', 'wikipedia'],
  b2b: ['gratuit', 'emploi', 'stage', 'alternance', 'cv', 'formation', 'cours', 'exemple', 'modele gratuit', 'wikipedia', 'definition', 'etudiant'],
};
const bloque = (neg, mt, kw) => {
  const n = mots(neg), k = mots(kw);
  if (mt === 'exact') return n.join(' ') === k.join(' ');
  if (mt === 'phrase') return k.join(' ').includes(n.join(' '));
  return n.every((w) => k.includes(w));
};
const NEGATIFS = {
  id: 'negatifs-builder', cat: 'mots-cles', nom: 'Générateur de mots-clés négatifs', source: 'paid-media-search-query-analyst',
  desc: 'Construit des listes négatives par niveau et type de correspondance, détecte les conflits avec vos mots-clés positifs, exporte pour Google Ads Editor.',
  champs: [
    { id: 'neg', label: 'Négatifs candidats (un par ligne)', type: 'textarea', rows: 6 },
    { id: 'pack', label: 'Pack de départ', type: 'select', options: [['none', 'Aucun'], ['standard', 'Standard services'], ['b2c', 'Services aux particuliers'], ['ecommerce', 'E-commerce'], ['b2b', 'B2B']], defaut: 'standard' },
    { id: 'pos', label: 'Mots-clés positifs (pour détecter les conflits)', type: 'textarea', rows: 5 },
    { id: 'mt', label: 'Correspondance par défaut', type: 'select', options: [['phrase', 'Expression'], ['exact', 'Exacte'], ['broad', 'Large']], defaut: 'phrase' },
    { id: 'campagne', label: 'Campagne (export)', type: 'text', defaut: 'Search_Plomberie_Grenoble' },
  ],
  exemple: { neg: 'emploi grenoble\nformation plombier\ncours plomberie\nsalaire\nplombier gratuit', pack: 'standard', pos: 'plombier grenoble\nplombier urgence\ndevis plombier\nformation plombier professionnel', mt: 'phrase', campagne: 'Search_Plomberie_Grenoble' },
  run(i) {
    const base = i.pack && i.pack !== 'none' ? PACKS[i.pack] : [];
    const neg = uniq([...lignes(i.neg), ...base].map((x) => norm(x))).filter(Boolean);
    const pos = lignes(i.pos), mt = i.mt || 'phrase';
    const conflits = [];
    neg.forEach((n) => pos.forEach((p) => { if (bloque(n, mt, p)) conflits.push([n, p, mt]); }));
    const bloqueN = new Set(conflits.map((c) => c[0]));
    const sains = neg.filter((n) => !bloqueN.has(n));
    const lbl = { phrase: 'Negative Phrase', exact: 'Negative Exact', broad: 'Negative Broad' }[mt];
    const fmt = (n) => (mt === 'phrase' ? `"${n}"` : mt === 'exact' ? `[${n}]` : n);
    return {
      resume: [K('Négatifs', neg.length), K('Conflits avec vos mots-clés', conflits.length, conflits.length ? 'bad' : 'ok'), K('Prêts à l\'emploi', sains.length, 'ok')],
      sections: [
        conflits.length ? S.table('Conflits : ces négatifs bloqueraient vos mots-clés', ['Négatif', 'Mot-clé bloqué', 'Correspondance'], conflits) : S.texte('Conflits', 'Aucun conflit détecté.'),
        S.code('Liste sûre', sains.map(fmt).join('\n')),
        S.texte('Niveau', 'Placez les négatifs critiques au niveau campagne ou en liste partagée : avec la correspondance large et AI Max, les négatifs de groupe n\'arrêtent pas les requêtes sans mots-clés.'),
      ],
      exports: [exCSV('negatifs-editor.csv', [['Campaign', 'Keyword', 'Criterion Type'], ...sains.map((n) => [i.campagne, n, lbl])]), ex('negatifs.txt', sains.map(fmt).join('\n'))],
    };
  },
};

const LEX = {
  transactionnelle: ['acheter', 'achat', 'prix', 'tarif', 'tarifs', 'devis', 'commander', 'reserver', 'reservation', 'pas cher', 'urgent', 'urgence', 'depannage', 'intervention', 'pres de moi', 'a proximite', 'livraison', 'promo', 'promotion', 'rdv', 'rendez vous', 'buy', 'price', 'quote', 'near me', 'order', 'book'],
  commerciale: ['meilleur', 'meilleure', 'meilleurs', 'comparatif', 'comparer', 'avis', 'versus', 'vs', 'alternative', 'top', 'classement', 'test', 'review', 'best', 'compare'],
  informationnelle: ['comment', 'pourquoi', 'quest ce', "qu'est-ce", 'definition', 'tuto', 'tutoriel', 'guide', 'exemple', 'idee', 'idees', 'c est quoi', 'how', 'what', 'why', 'pdf', 'wikipedia', 'cours', 'formation', 'salaire', 'emploi', 'diy', 'gratuit', 'soi meme'],
  navigationnelle: ['connexion', 'login', 'se connecter', 'mon compte', 'site officiel', 'contact', 'telephone', 'adresse', 'horaires'],
};
const classe = (q, marque) => {
  const n = norm(q), m = new Set(mots(q));
  const has = (w) => (w.includes(' ') ? n.includes(w) : m.has(w));
  const brand = marque && norm(marque).split(' ').every((w) => m.has(w));
  if (brand) return 'navigationnelle';
  let best = ['inconnue', 0];
  for (const [k, ws] of Object.entries(LEX)) { const s = ws.filter(has).length; if (s > best[1]) best = [k, s]; }
  if (best[0] === 'inconnue' && m.size >= 2) return 'transactionnelle';
  return best[0];
};
const INTENTION = {
  id: 'intention-requetes', cat: 'mots-cles', nom: 'Classement des requêtes par intention', source: 'paid-media-search-query-analyst',
  desc: 'Classe chaque requête (transactionnelle, commerciale, informationnelle, navigationnelle), mesure la dépense par intention et repère la fuite de marque.',
  champs: [
    { id: 'csv', label: 'Requêtes : une par ligne, ou CSV (Terme;Coût;Conversions)', type: 'csv', rows: 8 },
    { id: 'marque', label: 'Nom de marque', type: 'text', depuis: 'entreprise' },
  ],
  exemple: { csv: EX_ST, marque: 'Plomberie Alpes' },
  run({ csv, marque }) {
    const p = parseCSV(csv, ['terme', 'cout']);
    const isCsv = p.head.length > 1;
    const ci = isCsv ? { t: col(p.head, 'terme de recherche', 'search term', 'requete', 'query'), c: col(p.head, 'cout', 'coût', 'cost'), v: col(p.head, 'conversions', 'conv.') } : null;
    const Q = isCsv ? p.rows.map((r) => ({ q: r[ci.t], cost: nz(num(r[ci.c])), cv: nz(num(r[ci.v])) })) : lignes(csv).map((q) => ({ q, cost: 0, cv: 0 }));
    const g = {};
    Q.forEach((x) => { x.i = classe(x.q, marque); const e = (g[x.i] ??= { n: 0, cost: 0, cv: 0 }); e.n++; e.cost += x.cost; e.cv += x.cv; });
    const tot = sum(Q.map((x) => x.cost));
    const reco = { transactionnelle: 'Campagne principale, enchères sur conversions, pages de conversion', commerciale: 'Pages comparatifs/avis, enchères plus prudentes', informationnelle: 'Exclure en négatif ou traiter en contenu SEO (peu de conversions)', navigationnelle: 'Campagne marque dédiée, CPC faible', inconnue: 'À revoir manuellement' };
    return { resume: [K('Requêtes', Q.length), K('Part informationnelle', Math.round(pct(g.informationnelle?.n || 0, Q.length)) + ' %', (g.informationnelle?.n || 0) / Q.length > 0.25 ? 'bad' : 'ok')], sections: [S.table('Par intention', ['Intention', 'Requêtes', 'Coût', 'Part du coût', 'Conversions', 'Action'], Object.entries(g).map(([k, e]) => [k, e.n, eur(e.cost, 0), Math.round(pct(e.cost, tot)) + ' %', e.cv, reco[k]])), S.table('Détail', ['Requête', 'Intention', 'Coût', 'Conv.'], Q.map((x) => [x.q, x.i, eur(x.cost), x.cv]))], exports: [exCSV('intentions.csv', [['Requête', 'Intention', 'Coût', 'Conversions'], ...Q.map((x) => [x.q, x.i, x.cost, x.cv])])] };
  },
};

const CLUSTERS = {
  id: 'clusters-motscles', cat: 'mots-cles', nom: 'Regroupement de mots-clés en groupes d\'annonces', source: 'ppc-strategist · search-query-analyst',
  desc: 'Regroupe une liste de mots-clés par thème (≤ 20 par groupe), propose les noms de groupes et exporte vers Google Ads Editor.',
  champs: [
    { id: 'kw', label: 'Mots-clés (un par ligne)', type: 'textarea', rows: 10 },
    { id: 'campagne', label: 'Campagne', type: 'text', defaut: 'Search_Services' },
    { id: 'taille', label: 'Taille maximale d\'un groupe', type: 'number', defaut: 20 },
  ],
  exemple: { kw: 'plombier grenoble\nplombier urgence grenoble\nplombier pas cher\ndepannage plomberie grenoble\ndebouchage canalisation grenoble\ndebouchage wc\ndebouchage evier\nfuite eau grenoble\nrecherche de fuite\nreparation fuite eau\nchauffe eau installation\nremplacement chauffe eau\nchauffe eau electrique prix', campagne: 'Search_Plomberie', taille: 20 },
  run(i) {
    let K_ = uniq(lignes(i.kw).map((x) => x.toLowerCase())), max = nz(num(i.taille), 20);
    const freq = {}; K_.forEach((k) => uniq(mots(k)).filter((w) => !STOP.has(w) && w.length > 2).forEach((w) => (freq[w] = (freq[w] || 0) + 1)));
    const groups = [];
    let reste = [...K_];
    while (reste.length) {
      const f = {}; reste.forEach((k) => uniq(mots(k)).filter((w) => !STOP.has(w) && w.length > 2).forEach((w) => (f[w] = (f[w] || 0) + 1)));
      const top = Object.entries(f).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0];
      if (!top) { groups.push({ nom: 'divers', kw: reste.splice(0, max) }); continue; }
      const m = reste.filter((k) => mots(k).includes(top[0])).slice(0, max);
      groups.push({ nom: top[0], kw: m });
      reste = reste.filter((k) => !m.includes(k));
    }
    const rows = [];
    groups.forEach((g) => g.kw.forEach((k) => { rows.push([i.campagne, slug(g.nom), k, 'Phrase']); rows.push([i.campagne, slug(g.nom), k, 'Exact']); }));
    return { resume: [K('Mots-clés', K_.length), K('Groupes', groups.length)], sections: groups.map((g) => S.table(`Groupe « ${g.nom} »`, ['Mot-clé'], g.kw.map((k) => [k]))), exports: [exCSV('groupes-editor.csv', [['Campaign', 'Ad Group', 'Keyword', 'Criterion Type'], ...rows])] };
  },
};

const VARIANTES = {
  id: 'mots-cles-variantes', cat: 'mots-cles', nom: 'Générateur de mots-clés locaux', source: 'ppc-strategist',
  desc: 'Croise services, modificateurs et villes pour produire une liste de départ dédupliquée (maximum 500).',
  champs: [
    { id: 'services', label: 'Services (un par ligne)', type: 'textarea', rows: 4 },
    { id: 'mods', label: 'Modificateurs (devis, prix, urgence…)', type: 'textarea', rows: 3 },
    { id: 'villes', label: 'Villes / quartiers', type: 'textarea', rows: 3 },
  ],
  exemple: { services: 'plombier\ndepannage plomberie\nchauffagiste', mods: 'devis\nprix\nurgence\npas cher', villes: 'Grenoble\nÉchirolles\nMeylan' },
  run(i) {
    const S1 = lignes(i.services), M = lignes(i.mods), V = lignes(i.villes), out = new Set();
    S1.forEach((s) => { out.add(s); V.forEach((v) => out.add(`${s} ${v}`)); M.forEach((m) => { out.add(`${s} ${m}`); V.forEach((v) => out.add(`${s} ${m} ${v}`)); }); });
    const L = [...out].slice(0, 500);
    return { resume: [K('Mots-clés générés', L.length)], sections: [S.code('Liste', L.join('\n'))], exports: [ex('mots-cles.txt', L.join('\n')), exCSV('mots-cles.csv', [['Keyword'], ...L.map((x) => [x])])] };
  },
};

const SQOS = {
  id: 'sqos-score', cat: 'mots-cles', nom: 'Score d\'alignement requête → annonce → page', source: 'paid-media-search-query-analyst',
  desc: 'Note de 0 à 100 la cohérence entre la requête, le titre de l\'annonce et le H1 de la page.',
  champs: [{ id: 'csv', label: 'CSV : Requête;Titre annonce;H1 page (un triplet par ligne)', type: 'csv', rows: 6 }],
  exemple: { csv: 'Requête;Titre annonce;H1 page\nplombier urgence grenoble;Plombier urgence Grenoble 7j/7;Plombier à Grenoble\ndebouchage wc;Plombier à Grenoble;Débouchage WC en 1 heure\nchauffe eau prix;Devis plombier gratuit;Nos services de plomberie' },
  run({ csv }) {
    const { rows } = parseCSV(csv, ['requete', 'annonce', 'h1']);
    const cov = (a, b) => { const A = mots(a).filter((w) => !STOP.has(w) && w.length > 2), B = new Set(mots(b)); return A.length ? A.filter((w) => B.has(w)).length / A.length : 0; };
    const R = rows.map((r) => { const qa = cov(r[0], r[1]), ap = cov(r[1], r[2]), qp = cov(r[0], r[2]); const s = Math.round((qa * 0.4 + ap * 0.3 + qp * 0.3) * 100); return [r[0], Math.round(qa * 100) + ' %', Math.round(ap * 100) + ' %', Math.round(qp * 100) + ' %', s, s >= 70 ? 'Aligné' : s >= 45 ? 'À renforcer' : 'Désaligné']; });
    return { resume: [K('Score moyen', Math.round(mean(R.map((r) => r[4]))) + ' / 100', mean(R.map((r) => r[4])) >= 70 ? 'ok' : 'warn')], sections: [S.table('Alignement', ['Requête', 'Requête→Annonce', 'Annonce→Page', 'Requête→Page', 'Score', 'Verdict'], R)], exports: [exCSV('sqos.csv', [['Requête', 'R→A', 'A→P', 'R→P', 'Score', 'Verdict'], ...R])] };
  },
};

export default [NGRAM, NEGATIFS, INTENTION, CLUSTERS, VARIANTES, SQOS];
