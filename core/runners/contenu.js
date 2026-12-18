// Catégorie CONTENU, SEO & CROISSANCE — recodage des agents : seo-specialist, content-creator, growth-hacker,
// ai-citation-strategist, app-store-optimizer, video-optimization-specialist, tiktok/instagram/linkedin, experiment-tracker, brand-guardian.
import { S, K, ex, exCSV, parseCSV, col, num, nz, r1, r2, pct, eur, nb, pc, sum, mean, mots, norm, sans, uniq, lignes, cap, slug, trunc, jsonX, zTest, phi, scoreChecks } from '../lib/util.js';

const syll = (w) => Math.max(1, (sans(w).toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouy]+/g) || []).length);
const kandel = (txt) => { const ph = txt.split(/[.!?]+/).filter((x) => x.trim()).length || 1, w = txt.split(/\s+/).filter(Boolean), s = sum(w.map(syll)); return 207 - 1.015 * (w.length / ph) - 73.6 * (w.length ? s / w.length : 0); };

const SEO = {
  id: 'seo-onpage', cat: 'contenu', nom: 'Contrôle SEO d\'une page', source: 'seo-specialist',
  desc: 'Note title, meta, H1, URL, densité du mot-clé, longueur et lisibilité (Kandel-Moles) ; liste les corrections.',
  champs: [
    { id: 'kw', label: 'Mot-clé principal', type: 'text' }, { id: 'title', label: 'Balise title', type: 'text' }, { id: 'meta', label: 'Meta description', type: 'textarea', rows: 2 },
    { id: 'h1', label: 'H1', type: 'text' }, { id: 'url', label: 'URL', type: 'text' }, { id: 'txt', label: 'Texte de la page', type: 'textarea', rows: 8 },
  ],
  exemple: { kw: 'plombier grenoble', title: 'Plombier à Grenoble : intervention en 1 h | Plomberie Alpes', meta: 'Plombier à Grenoble, intervention en 1 heure 7j/7. Devis gratuit sous 24 h, tarifs clairs avant travaux. Appelez Plomberie Alpes.', h1: 'Plombier à Grenoble', url: 'https://example.fr/plombier-grenoble', txt: 'Vous cherchez un plombier à Grenoble ? Notre équipe intervient en une heure pour toute fuite, tout débouchage ou panne de chauffe-eau. Nous annonçons le prix avant les travaux et vous remettons un devis gratuit. ' + 'Nos artisans, plombier certifié à Grenoble, sont assurés et formés chaque année. Appelez-nous pour une intervention rapide. '.repeat(18) },
  run(i) {
    const kw = norm(i.kw), kt = mots(kw), t = norm(i.title), m = norm(i.meta), h = norm(i.h1), w = i.txt.split(/\s+/).filter(Boolean), tm = mots(i.txt);
    const has = (txt) => { const set = new Set(mots(txt)); return kt.length > 0 && kt.every((x) => set.has(x)); };
    const occ = kt.length ? Math.min(...kt.map((x) => tm.filter((y) => y === x).length)) : 0, dens = w.length ? ((occ * kt.length) / w.length) * 100 : 0;
    const L = [];
    const c = (ok, txt, pts, fix) => L.push({ ok, txt, pts, fix });
    c(i.title.length >= 30 && i.title.length <= 60, `Title : ${i.title.length} car. (30–60)`, 15, 'Ajuster la longueur');
    c(has(i.title), 'Mot-clé dans le title', 10, 'Placer le mot-clé en début de title');
    c(i.meta.length >= 120 && i.meta.length <= 155, `Meta : ${i.meta.length} car. (120–155)`, 10, 'Ajuster la longueur');
    c(has(i.meta), 'Mot-clé dans la meta', 5, 'Ajouter le mot-clé');
    c(!!h && has(i.h1), 'H1 présent avec le mot-clé', 10, 'Un H1 unique contenant le mot-clé');
    c(/^https?:\/\/[^\s]+$/.test(i.url) && !/[A-Z_]/.test(new URL(i.url.startsWith('http') ? i.url : 'https://x/' + i.url).pathname) && i.url.length <= 75, 'URL propre (minuscules, tirets, ≤ 75 car.)', 5, 'Simplifier l\'URL');
    c(norm(i.url).includes(slug(kw).replace(/-/g, ' ')) || i.url.includes(slug(kw)), 'Mot-clé dans l\'URL', 5, 'Inclure le mot-clé dans le slug');
    c(w.length >= 300, `Longueur : ${w.length} mots (≥ 300)`, 15, 'Étoffer avec preuves, FAQ, tarifs');
    c(dens >= 0.5 && dens <= 2.5, `Densité du mot-clé : ${r1(dens)} % (0,5–2,5)`, 10, dens > 2.5 ? 'Réduire la répétition' : 'Mentionner davantage le sujet');
    c(has(w.slice(0, 100).join(' ')), 'Mot-clé dans les 100 premiers mots', 10, 'Reprendre le sujet dès l\'introduction');
    const kd = kandel(i.txt); c(kd >= 40, `Lisibilité Kandel-Moles : ${Math.round(kd)} (≥ 40)`, 5, 'Phrases plus courtes, mots plus simples');
    const sc = sum(L.filter((x) => x.ok).map((x) => x.pts)), tot = sum(L.map((x) => x.pts));
    return { resume: [K('Score SEO', Math.round((sc / tot) * 100) + ' / 100', sc / tot >= 0.8 ? 'ok' : 'warn'), K('Mots', w.length), K('Densité', r1(dens) + ' %')], sections: [S.liste('Contrôles', L.map((x) => ({ txt: x.ok ? x.txt : `${x.txt} → ${x.fix}`, e: x.ok ? 'ok' : 'warn' })))], exports: [] };
  },
};

const SCHEMA = {
  id: 'schema-jsonld', cat: 'contenu', nom: 'Générateur de données structurées JSON-LD', source: 'seo-specialist · ai-citation-strategist',
  desc: 'Produit le JSON-LD Schema.org : entreprise locale, FAQ, produit, article, organisation, fil d\'Ariane.',
  champs: [
    { id: 'type', label: 'Type', type: 'select', options: [['LocalBusiness', 'Entreprise locale'], ['FAQPage', 'FAQ'], ['Product', 'Produit'], ['Article', 'Article'], ['Organization', 'Organisation'], ['BreadcrumbList', 'Fil d\'Ariane']], defaut: 'LocalBusiness' },
    { id: 'nom', label: 'Nom', type: 'text', depuis: 'entreprise' }, { id: 'url', label: 'URL', type: 'text', depuis: 'site' }, { id: 'tel', label: 'Téléphone', type: 'text' },
    { id: 'rue', label: 'Adresse (rue)', type: 'text' }, { id: 'cp', label: 'Code postal', type: 'text' }, { id: 'ville', label: 'Ville', type: 'text', depuis: 'ville' },
    { id: 'horaires', label: 'Horaires (ex : Mo-Fr 08:00-18:00, un par ligne)', type: 'textarea', rows: 3 },
    { id: 'faq', label: 'FAQ : Question | Réponse (une par ligne)', type: 'textarea', rows: 4 },
    { id: 'prix', label: 'Prix (produit)', type: 'text' }, { id: 'devise', label: 'Devise', type: 'text', defaut: 'EUR' }, { id: 'image', label: 'Image (URL)', type: 'text' },
    { id: 'fil', label: 'Fil d\'Ariane : Nom | URL (une par ligne)', type: 'textarea', rows: 3 },
  ],
  exemple: { type: 'LocalBusiness', nom: 'Plomberie Alpes', url: 'https://example.fr', tel: '+33 4 76 00 00 00', rue: '12 rue Exemple', cp: '38000', ville: 'Grenoble', horaires: 'Mo-Fr 08:00-18:00\nSa 09:00-12:00', faq: 'Intervenez-vous le dimanche ? | Oui, urgences 7j/7.\nLe devis est-il gratuit ? | Oui, sous 24 h.', prix: '', devise: 'EUR', image: '', fil: 'Accueil | https://example.fr\nPlombier Grenoble | https://example.fr/plombier-grenoble' },
  run(i) {
    let o = { '@context': 'https://schema.org' };
    const miss = [];
    if (i.type === 'LocalBusiness') { Object.assign(o, { '@type': 'LocalBusiness', name: i.nom, url: i.url, telephone: i.tel, address: { '@type': 'PostalAddress', streetAddress: i.rue, postalCode: i.cp, addressLocality: i.ville, addressCountry: 'FR' }, openingHours: lignes(i.horaires) }); if (i.image) o.image = i.image; ['nom', 'url', 'tel', 'rue', 'cp', 'ville'].forEach((k) => !i[k] && miss.push(k)); }
    else if (i.type === 'FAQPage') { o['@type'] = 'FAQPage'; o.mainEntity = lignes(i.faq).map((l) => { const [q, ...a] = l.split('|'); return { '@type': 'Question', name: q.trim(), acceptedAnswer: { '@type': 'Answer', text: a.join('|').trim() } }; }); if (!o.mainEntity.length) miss.push('faq'); }
    else if (i.type === 'Product') { Object.assign(o, { '@type': 'Product', name: i.nom, image: i.image, offers: { '@type': 'Offer', price: String(num(i.prix)), priceCurrency: i.devise, availability: 'https://schema.org/InStock', url: i.url } }); ['nom', 'prix', 'image'].forEach((k) => !i[k] && miss.push(k)); }
    else if (i.type === 'Article') { Object.assign(o, { '@type': 'Article', headline: i.nom, image: i.image, author: { '@type': 'Organization', name: i.nom }, mainEntityOfPage: i.url }); }
    else if (i.type === 'Organization') { Object.assign(o, { '@type': 'Organization', name: i.nom, url: i.url, logo: i.image, telephone: i.tel }); }
    else { o['@type'] = 'BreadcrumbList'; o.itemListElement = lignes(i.fil).map((l, k) => { const [n, u] = l.split('|'); return { '@type': 'ListItem', position: k + 1, name: n.trim(), item: (u || '').trim() }; }); }
    const code = `<script type="application/ld+json">\n${jsonX(o)}\n</script>`;
    return { resume: [K('Type', i.type), K('Champs manquants', miss.length, miss.length ? 'warn' : 'ok')], sections: [miss.length ? S.texte('À compléter', miss.join(', ')) : null, S.code('JSON-LD', code, 'html')].filter(Boolean), exports: [ex('schema.jsonld', jsonX(o), 'application/ld+json')] };
  },
};

const AEO = {
  id: 'llms-aeo', cat: 'contenu', nom: 'Visibilité dans les réponses IA (llms.txt & AEO)', source: 'ai-citation-strategist',
  desc: 'Génère un fichier llms.txt, des blocs de réponses courtes et la checklist de signaux d\'entité pour être cité par les assistants IA.',
  champs: [
    { id: 'nom', label: 'Entreprise', type: 'text', depuis: 'entreprise' }, { id: 'resume', label: 'Résumé en une phrase', type: 'text' }, { id: 'site', label: 'Site', type: 'text', depuis: 'site' },
    { id: 'pages', label: 'Pages clés : Titre | URL | description (une par ligne)', type: 'textarea', rows: 5 },
  ],
  exemple: { nom: 'Plomberie Alpes', resume: 'Entreprise de plomberie et dépannage à Grenoble, intervention en 1 heure, 7 jours sur 7.', site: 'https://example.fr', pages: 'Dépannage urgence | https://example.fr/urgence | Intervention en 1 heure à Grenoble\nTarifs | https://example.fr/tarifs | Grille de prix publique\nAvis clients | https://example.fr/avis | Avis vérifiés' },
  run(i) {
    const P = lignes(i.pages).map((l) => l.split('|').map((x) => x.trim()));
    const txt = `# ${i.nom}\n\n> ${i.resume}\n\n## Pages principales\n\n${P.map(([t, u, d]) => `- [${t}](${u})${d ? ': ' + d : ''}`).join('\n')}\n`;
    return { resume: [K('Pages listées', P.length)], sections: [S.code('llms.txt (à placer à la racine du site)', txt, 'md'), S.liste('Signaux à travailler', ['Réponse directe en 40–60 mots au début de chaque page de service.', 'Nom, adresse, téléphone identiques partout (site, fiche d\'établissement, annuaires).', 'Données structurées (LocalBusiness, FAQPage) valides.', 'Avis récents et vérifiables, mentions sur des sites tiers de référence.', 'Pages tarifs et FAQ explicites : les assistants citent ce qui est précis.', 'Ne pas bloquer les robots d\'indexation légitimes si vous souhaitez être cité.'])], exports: [ex('llms.txt', txt)] };
  },
};

const D = (s) => { const d = new Date(s + 'T09:00:00'); return d; };
const CAL = {
  id: 'calendrier-editorial', cat: 'contenu', nom: 'Calendrier éditorial (4 à 12 semaines)', source: 'content-creator · social-media-strategist',
  desc: 'Répartit piliers, formats et réseaux sur un calendrier daté, prêt à importer dans un tableur.',
  champs: [
    { id: 'debut', label: 'Date de début (AAAA-MM-JJ)', type: 'text', defaut: '2027-01-04' },
    { id: 'semaines', label: 'Semaines', type: 'number', defaut: 4 },
    { id: 'piliers', label: 'Piliers de contenu (un par ligne)', type: 'textarea', rows: 4 },
    { id: 'reseaux', label: 'Réseaux : nom:posts par semaine (un par ligne)', type: 'textarea', rows: 3 },
  ],
  exemple: { debut: '2027-01-04', semaines: 4, piliers: 'Conseils pratiques\nCoulisses du métier\nPreuves clients\nOffres', reseaux: 'LinkedIn:3\nInstagram:4\nGoogle Business Profile:1' },
  run(i) {
    const P = lignes(i.piliers), R = lignes(i.reseaux).map((l) => l.split(':')), W = Math.min(12, nz(num(i.semaines), 4));
    const FORMATS = { LinkedIn: ['Post texte', 'Carrousel', 'Retour d\'expérience'], Instagram: ['Reel', 'Carrousel', 'Story', 'Photo'], 'Google Business Profile': ['Actualité', 'Offre'] };
    const ANG = ['Erreur courante à éviter', 'Avant / après', 'Question fréquente', 'Chiffre clé', 'Mythe vs réalité', 'Étude de cas', 'Checklist'];
    const rows = [], base = D(i.debut); let n = 0;
    for (let w = 0; w < W; w++) R.forEach(([res, k]) => { const nbp = nz(num(k), 1); for (let p = 0; p < nbp; p++) { const d = new Date(base); d.setDate(d.getDate() + w * 7 + Math.floor((p * 5) / nbp)); const f = FORMATS[res] || ['Publication']; rows.push([d.toISOString().slice(0, 10), res, P[n % P.length], f[n % f.length], ANG[(n * 3) % ANG.length], n % 4 === 3 ? 'Appel à l\'action direct' : 'Valeur seule']); n++; } });
    rows.sort((a, b) => a[0].localeCompare(b[0]));
    return { resume: [K('Publications', rows.length), K('Semaines', W)], sections: [S.table('Calendrier', ['Date', 'Réseau', 'Pilier', 'Format', 'Angle', 'Appel à l\'action'], rows)], exports: [exCSV('calendrier-editorial.csv', [['Date', 'Réseau', 'Pilier', 'Format', 'Angle', 'CTA'], ...rows])] };
  },
};

const BRIEF = {
  id: 'brief-contenu', cat: 'contenu', nom: 'Brief de contenu SEO', source: 'content-creator · seo-specialist',
  desc: 'Produit titres, plan H2/H3 selon l\'intention, FAQ, longueur cible et checklist de rédaction.',
  champs: [
    { id: 'kw', label: 'Mot-clé principal', type: 'text' }, { id: 'sec', label: 'Mots-clés secondaires (un par ligne)', type: 'textarea', rows: 3 },
    { id: 'intention', label: 'Intention', type: 'select', options: [['info', 'Informationnelle'], ['compar', 'Commerciale (comparaison)'], ['trans', 'Transactionnelle']], defaut: 'info' },
    { id: 'faq', label: 'Questions fréquentes (une par ligne)', type: 'textarea', rows: 3 },
  ],
  exemple: { kw: 'chauffe-eau électrique', sec: 'prix chauffe-eau\ninstallation chauffe-eau\ndurée de vie chauffe-eau', intention: 'compar', faq: 'Quelle capacité choisir ?\nCombien coûte la pose ?' },
  run(i) {
    const K1 = i.kw, Kc = cap(K1);
    const PL = { info: [`Qu'est-ce qu'un ${K1} ?`, `Comment fonctionne un ${K1} ?`, 'Les erreurs fréquentes', 'Conseils pratiques pas à pas', 'Quand faire appel à un professionnel ?'], compar: [`${Kc} : les critères pour choisir`, 'Comparatif des modèles / solutions', 'Avantages et limites de chaque option', 'Budget et coûts cachés', 'Notre recommandation selon votre cas'], trans: [`${Kc} : notre offre`, 'Tarifs et ce qui est inclus', 'Déroulé de l\'intervention', 'Garanties et preuves (avis, certifications)', 'Demander un devis'] }[i.intention];
    const titres = [`${Kc} : le guide complet`, `${Kc} : comment choisir en 2027`, `${Kc} — prix, conseils et erreurs à éviter`].map((t) => trunc(t, 60));
    const cible = { info: 1400, compar: 1800, trans: 900 }[i.intention];
    return { resume: [K('Longueur cible', cible + ' mots'), K('Sections', PL.length)], sections: [S.liste('Titres proposés (≤ 60 car.)', titres), S.liste('Plan', PL.map((h) => `H2 · ${h}`)), S.liste('Mots-clés à placer', lignes(i.sec)), S.liste('FAQ (balisage FAQPage conseillé)', lignes(i.faq)), S.liste('Checklist', ['Réponse directe en tête (40–60 mots).', 'Une preuve ou un chiffre par section.', 'Liens internes vers 2–3 pages liées.', 'Meta description 120–155 car. avec appel à l\'action.', 'Images avec texte alternatif descriptif.'])], exports: [ex('brief.md', `# Brief : ${K1}\n\n${PL.map((h) => '## ' + h).join('\n')}\n`)] };
  },
};

const ASO = {
  id: 'aso-metadonnees', cat: 'contenu', nom: 'Métadonnées App Store / Google Play', source: 'app-store-optimizer',
  desc: 'Vérifie les limites de caractères (nom 30, sous-titre 30, mots-clés iOS 100, description courte Play 80) et les doublons de mots-clés.',
  champs: [
    { id: 'nom', label: 'Nom de l\'app (30)', type: 'text' }, { id: 'sous', label: 'Sous-titre iOS (30)', type: 'text' }, { id: 'mots', label: 'Champ mots-clés iOS (100, séparés par des virgules)', type: 'text' },
    { id: 'court', label: 'Description courte Play (80)', type: 'text' }, { id: 'promo', label: 'Texte promotionnel iOS (170)', type: 'text' }, { id: 'long', label: 'Description longue (4000)', type: 'textarea', rows: 4 },
  ],
  exemple: { nom: 'AdsAuto Runner', sous: 'Automatisez vos campagnes Ads', mots: 'publicité,google ads,marketing,audit,budget,seo,utm,campagne', court: 'Audit, budgets et créations publicitaires en quelques secondes.', promo: 'Nouveau : conformité Google 2026.', long: 'Application tout-en-un pour piloter vos campagnes publicitaires.' },
  run(i) {
    const lim = [['Nom', i.nom, 30], ['Sous-titre iOS', i.sous, 30], ['Mots-clés iOS', i.mots, 100], ['Description courte Play', i.court, 80], ['Texte promotionnel iOS', i.promo, 170], ['Description longue', i.long, 4000]];
    const R = lim.map(([n, v, l]) => [n, (v || '').length, l, (v || '').length <= l ? 'OK' : `+${(v || '').length - l}`]);
    const vus = new Set(mots(i.nom + ' ' + i.sous)), doub = (i.mots || '').split(',').map((x) => norm(x)).filter((x) => x && x.split(' ').every((w) => vus.has(w)));
    return { resume: [K('Champs hors limite', R.filter((r) => r[3] !== 'OK').length, R.some((r) => r[3] !== 'OK') ? 'bad' : 'ok'), K('Mots-clés redondants', doub.length, doub.length ? 'warn' : 'ok')], sections: [S.table('Limites', ['Champ', 'Longueur', 'Maximum', 'Résultat'], R), doub.length ? S.liste('Déjà présents dans le nom ou le sous-titre (à retirer du champ mots-clés)', doub) : null, S.texte('Astuce', 'Sur iOS, séparez les mots-clés par des virgules sans espaces et évitez de répéter ce qui figure déjà dans le nom et le sous-titre.')].filter(Boolean), exports: [] };
  },
};

const tt = (s) => { const m = String(s).match(/^(?:(\d+):)?(\d{1,2}):(\d{2})\s+(.+)$/); return m ? { t: (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3], txt: m[4].trim() } : null; };
const YT = {
  id: 'chapitres-youtube', cat: 'contenu', nom: 'Chapitres YouTube & titre', source: 'video-optimization-specialist',
  desc: 'Valide la liste de chapitres (départ 00:00, ≥ 3 chapitres, ≥ 10 s) et contrôle le titre de la vidéo.',
  champs: [{ id: 'titre', label: 'Titre de la vidéo', type: 'text' }, { id: 'chap', label: 'Chapitres (mm:ss Titre)', type: 'textarea', rows: 6 }],
  exemple: { titre: 'Comment réduire sa facture Google Ads de 30 % : méthode complète', chap: '00:00 Introduction\n00:45 Audit rapide\n03:10 Termes de recherche\n06:30 Négatifs\n09:05 Résultats' },
  run({ titre, chap }) {
    const C = lignes(chap).map(tt), pb = [];
    if (C.some((x) => !x)) pb.push('Ligne mal formatée (mm:ss Titre)');
    const V = C.filter(Boolean);
    if (!V.length || V[0].t !== 0) pb.push('Le premier chapitre doit commencer à 00:00');
    if (V.length < 3) pb.push('Au moins 3 chapitres sont nécessaires');
    V.forEach((c, k) => { if (k && c.t - V[k - 1].t < 10) pb.push(`Chapitre « ${c.txt} » à moins de 10 s du précédent`); if (k && c.t <= V[k - 1].t) pb.push(`Ordre non croissant à « ${c.txt} »`); });
    const tp = []; if (titre.length > 60) tp.push(`Titre de ${titre.length} car. : tronqué au-delà de ~60`); if (!/\d/.test(titre)) tp.push('Aucun chiffre : un chiffre améliore le clic'); if (/!{2,}|[A-Z]{6,}/.test(titre)) tp.push('Majuscules ou ponctuation excessives');
    return { resume: [K('Chapitres', V.length), K('Problèmes', pb.length + tp.length, pb.length + tp.length ? 'warn' : 'ok')], sections: [S.liste('Problèmes', [...pb, ...tp].map((t) => ({ txt: t, e: 'warn' }))), S.code('À coller dans la description', V.map((c) => `${String(Math.floor(c.t / 60)).padStart(2, '0')}:${String(c.t % 60).padStart(2, '0')} ${c.txt}`).join('\n'))], exports: [] };
  },
};

const HOOKS = {
  id: 'hooks-video-court', cat: 'contenu', nom: 'Scripts vidéo courte (Reels / TikTok / Shorts)', source: 'tiktok-strategist · instagram-curator · short-video-editing-coach',
  desc: 'Fabrique 6 accroches et un découpage minuté (hook, démonstration, preuve, appel à l\'action) selon la durée.',
  champs: [
    { id: 'produit', label: 'Produit / sujet', type: 'text' }, { id: 'public', label: 'Public', type: 'text' }, { id: 'benef', label: 'Bénéfice', type: 'text' }, { id: 'preuve', label: 'Preuve', type: 'text' },
    { id: 'duree', label: 'Durée', type: 'select', options: [['15', '15 s'], ['30', '30 s'], ['60', '60 s']], defaut: '30' },
  ],
  exemple: { produit: 'dépannage plomberie', public: 'propriétaires', benef: 'un plombier chez vous en 1 heure', preuve: 'note 4,8/5 sur 312 avis', duree: '30' },
  run(i) {
    const h = [`Stop : ${i.public}, vous faites cette erreur.`, `Ce que personne ne dit sur ${i.produit}.`, `En 30 secondes : ${i.benef}.`, `Pourquoi ${i.public} choisissent ${i.produit}.`, `Avant / après : ${i.produit}.`, `Vous pensiez que ${i.produit} coûtait cher ?`];
    const d = nz(num(i.duree), 30), a = Math.round(d * 0.1), b = Math.round(d * 0.55), c2 = Math.round(d * 0.85);
    const plan = [[`0–${Math.max(2, a)} s`, 'Accroche (texte à l\'écran + voix)', 'Promesse ou question qui arrête le défilement'], [`${Math.max(2, a)}–${b} s`, 'Démonstration', `Montrer ${i.benef} en situation réelle`], [`${b}–${c2} s`, 'Preuve', i.preuve], [`${c2}–${d} s`, 'Appel à l\'action', 'Une seule action : appeler / réserver / enregistrer']];
    return { resume: [K('Durée', d + ' s')], sections: [S.liste('Accroches (3 premières secondes)', h), S.table('Découpage', ['Temps', 'Séquence', 'Contenu'], plan), S.liste('Réglages', ['Format 9:16, sous-titres incrustés (lecture sans son).', 'Légende ≤ 150 caractères, 3 à 5 hashtags pertinents.', 'Publicité : mention « Publicité » / « Partenariat commercial » si applicable.'])], exports: [] };
  },
};

const ICE = {
  id: 'priorisation-ice-rice', cat: 'contenu', nom: 'Priorisation d\'expériences (ICE / RICE)', source: 'growth-hacker · experiment-tracker',
  desc: 'Classe vos idées de croissance par score ICE (impact × confiance × facilité) ou RICE (portée × impact × confiance ÷ effort).',
  champs: [{ id: 'csv', label: 'CSV : idée;impact(1-10);confiance(1-10);effort(1-10);portée (facultatif)', type: 'csv', rows: 7 }],
  exemple: { csv: 'idée;impact;confiance;effort;portée\nCampagne marque dédiée;6;9;2;500\nPage devis simplifiée;9;7;4;1200\nImport conversions hors ligne;8;8;5;300\nNouvelle audience Demand Gen;5;4;6;800' },
  run({ csv }) {
    const { rows } = parseCSV(csv, ['idee', 'impact', 'confiance']);
    const R = rows.map((r) => { const [im, co, ef, po] = [nz(num(r[1])), nz(num(r[2])), nz(num(r[3]), 1), nz(num(r[4]))]; return { n: r[0], ice: im * co * (11 - ef), rice: po ? (po * im * (co / 10)) / ef : 0 }; }).sort((a, b) => b.ice - a.ice);
    return { resume: [K('Idées', R.length), K('N°1 (ICE)', R[0]?.n || '—', 'ok')], sections: [S.table('Classement', ['Rang', 'Idée', 'ICE', 'RICE'], R.map((x, k) => [k + 1, x.n, Math.round(x.ice), x.rice ? r1(x.rice) : '—']))], exports: [exCSV('priorisation.csv', [['Rang', 'Idée', 'ICE', 'RICE'], ...R.map((x, k) => [k + 1, x.n, x.ice, x.rice])])] };
  },
};

const AARRR = {
  id: 'funnel-aarrr', cat: 'contenu', nom: 'Entonnoir AARRR & facteur viral', source: 'growth-hacker',
  desc: 'Calcule les taux entre étapes, repère le goulot d\'étranglement et le coefficient viral.',
  champs: [
    { id: 'csv', label: 'CSV : étape;volume (acquisition → recommandation)', type: 'csv', rows: 6 },
    { id: 'inv', label: 'Invitations envoyées par client', type: 'number', defaut: 2 }, { id: 'tx', label: 'Taux de conversion d\'une invitation (%)', type: 'number', defaut: 12 },
  ],
  exemple: { csv: 'étape;volume\nAcquisition;10000\nActivation;2800\nRétention;1100\nRevenu;420\nRecommandation;60', inv: 2, tx: 12 },
  run({ csv, inv, tx }) {
    const { rows } = parseCSV(csv, ['etape', 'volume']);
    const V = rows.map((r) => [r[0], nz(num(r[1]))]);
    const T = V.map((v, k) => [v[0], nb(v[1]), k ? pc(pct(v[1], V[k - 1][1])) : '—', pc(pct(v[1], V[0][1]), 2)]);
    const w = V.slice(1).map((v, k) => [v[0], pct(v[1], V[k][1])]).sort((a, b) => a[1] - b[1])[0];
    const kf = nz(num(inv)) * (nz(num(tx)) / 100);
    return { resume: [K('Goulot', w ? w[0] + ' (' + pc(w[1]) + ')' : '—', 'warn'), K('Facteur viral K', r2(kf), kf >= 1 ? 'ok' : 'info')], sections: [S.table('Entonnoir', ['Étape', 'Volume', 'Conversion vs étape précédente', 'Conversion vs acquisition'], T), S.texte('Lecture', `K = invitations × conversion = ${r2(kf)}. ${kf >= 1 ? 'Croissance auto-entretenue.' : 'K < 1 : la recommandation amplifie l\'acquisition payante sans la remplacer.'}`)], exports: [] };
  },
};

const AB = {
  id: 'significativite-ab', cat: 'contenu', nom: 'Significativité d\'un test A/B', source: 'experiment-tracker',
  desc: 'Test z de deux proportions, intervalle de confiance, verdict, contrôle de répartition (SRM) et puissance observée.',
  champs: [{ id: 'na', label: 'Visiteurs A', type: 'number', defaut: 5200 }, { id: 'ca', label: 'Conversions A', type: 'number', defaut: 156 }, { id: 'nb', label: 'Visiteurs B', type: 'number', defaut: 5150 }, { id: 'cb', label: 'Conversions B', type: 'number', defaut: 198 }, { id: 'conf', label: 'Confiance', type: 'select', options: [['0.95', '95 %'], ['0.9', '90 %'], ['0.99', '99 %']], defaut: '0.95' }],
  exemple: { na: 5200, ca: 156, nb: 5150, cb: 198, conf: '0.95' },
  run(i) {
    const [na, ca, nbb, cb] = [num(i.na), num(i.ca), num(i.nb), num(i.cb)], a = 1 - nz(num(i.conf), 0.95);
    const z = zTest(ca, na, cb, nbb), se = Math.sqrt((z.p1 * (1 - z.p1)) / na + (z.p2 * (1 - z.p2)) / nbb), zc = Math.abs(((x) => { let lo = -6, hi = 6; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; phi(m) < x ? (lo = m) : (hi = m); } return lo; })(1 - a / 2));
    const ic = [z.p2 - z.p1 - zc * se, z.p2 - z.p1 + zc * se];
    const tot = na + nbb, chi = ((na - tot / 2) ** 2 + (nbb - tot / 2) ** 2) / (tot / 2), srm = chi > 6.63;
    const ok = z.p < a;
    return { resume: [K('Verdict', ok ? (z.lift > 0 ? 'B gagne' : 'A gagne') : 'Non concluant', ok ? 'ok' : 'warn'), K('Écart relatif', pc(z.lift * 100)), K('p-valeur', z.p < 0.001 ? '< 0,001' : r2(z.p)), K('Répartition', srm ? 'Anormale (SRM)' : 'Conforme', srm ? 'bad' : 'ok')], sections: [S.table('Résultat', ['Variante', 'Visiteurs', 'Conversions', 'Taux'], [['A', nb(na), nb(ca), pc(z.p1 * 100, 2)], ['B', nb(nbb), nb(cb), pc(z.p2 * 100, 2)]]), S.texte('Lecture', `Différence B − A : ${pc((z.p2 - z.p1) * 100, 2)} (intervalle ${pc(ic[0] * 100, 2)} à ${pc(ic[1] * 100, 2)}). ${srm ? 'La répartition des visiteurs s\'écarte du 50/50 : vérifiez le découpage avant de conclure.' : ''}`)], exports: [] };
  },
};

const KPI = {
  id: 'kpi-calculateur', cat: 'contenu', nom: 'Calculateur de KPI marketing', source: 'analytics-reporter',
  desc: 'CTR, CPC, CPM, taux de conversion, CPA, ROAS, CAC, rapport LTV/CAC, délai de récupération à partir de vos totaux.',
  champs: [
    { id: 'dep', label: 'Dépense (€)', type: 'number', defaut: 3000 }, { id: 'imp', label: 'Impressions', type: 'number', defaut: 150000 }, { id: 'clk', label: 'Clics', type: 'number', defaut: 1900 },
    { id: 'cv', label: 'Conversions', type: 'number', defaut: 95 }, { id: 'val', label: 'Chiffre d\'affaires attribué (€)', type: 'number', defaut: 11500 }, { id: 'nc', label: 'Nouveaux clients', type: 'number', defaut: 70 },
    { id: 'marge', label: 'Marge brute (%)', type: 'number', defaut: 55 }, { id: 'ltv', label: 'Valeur vie client (€)', type: 'number', defaut: 320 },
  ],
  exemple: { dep: 3000, imp: 150000, clk: 1900, cv: 95, val: 11500, nc: 70, marge: 55, ltv: 320 },
  run(i) {
    const [d, im, ck, cv, va, nc, m, ltv] = ['dep', 'imp', 'clk', 'cv', 'val', 'nc', 'marge', 'ltv'].map((k) => nz(num(i[k])));
    const cac = nc ? d / nc : 0, mm = ltv * (m / 100), payback = mm && va && cv ? cac / ((va / cv) * (m / 100)) : 0;
    const R = [['CTR', pc(pct(ck, im), 2)], ['CPC', eur(ck ? d / ck : 0)], ['CPM', eur(im ? (d / im) * 1000 : 0)], ['Taux de conversion', pc(pct(cv, ck), 2)], ['CPA', eur(cv ? d / cv : 0)], ['ROAS', r2(d ? va / d : 0) + '×'], ['Marge après pub', eur(va * (m / 100) - d, 0)], ['CAC', eur(cac)], ['LTV / CAC', r2(cac ? mm / cac : 0)], ['Achats pour amortir le CAC', r1(payback)]];
    return { resume: [K('ROAS', r2(d ? va / d : 0) + '×'), K('CPA', eur(cv ? d / cv : 0)), K('LTV/CAC', r2(cac ? mm / cac : 0), cac && mm / cac >= 3 ? 'ok' : 'warn')], sections: [S.table('KPI', ['Indicateur', 'Valeur'], R)], exports: [exCSV('kpi.csv', [['KPI', 'Valeur'], ...R])] };
  },
};

const lum = (hex) => { const c = hex.replace('#', '').match(/.{2}/g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const CONTR = {
  id: 'contraste-couleurs', cat: 'contenu', nom: 'Contraste des couleurs (WCAG)', source: 'brand-guardian · accessibility-auditor',
  desc: 'Calcule le rapport de contraste texte/fond et indique la conformité AA/AAA pour vos visuels publicitaires.',
  champs: [{ id: 'paires', label: 'Paires texte/fond (#RRGGBB #RRGGBB, une par ligne)', type: 'textarea', rows: 5 }],
  exemple: { paires: '#39ff88 #070b12\n#ffffff #1d7bff\n#8da2bb #0e1f33\n#f4c430 #ffffff' },
  run({ paires }) {
    const R = lignes(paires).map((l) => { const [a, b] = l.split(/\s+/); if (!/^#[0-9a-f]{6}$/i.test(a || '') || !/^#[0-9a-f]{6}$/i.test(b || '')) return [l, '—', 'Format invalide', '']; const L1 = lum(a), L2 = lum(b), r = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); return [l, r2(r) + ' : 1', r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA grand texte seulement' : 'Insuffisant', '']; });
    return { resume: [K('Paires insuffisantes', R.filter((r) => r[2] === 'Insuffisant').length, R.some((r) => r[2] === 'Insuffisant') ? 'bad' : 'ok')], sections: [S.table('Contrastes', ['Paire', 'Ratio', 'Niveau'], R.map((r) => r.slice(0, 3)))], exports: [] };
  },
};

export default [SEO, SCHEMA, AEO, CAL, BRIEF, ASO, YT, HOOKS, ICE, AARRR, AB, KPI, CONTR];
