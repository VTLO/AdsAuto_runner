// Catégorie AUDIT — recodage des agents : paid-media-auditor, tracking-measurement-specialist, funnel/landing.
import { S, K, ex, exCSV, parseCSV, col, num, nz, r1, r2, pct, eur, nb, pc, sum, mots, norm, uniq, scoreChecks, sev, lignes, mean } from '../lib/util.js';
import { REGLES } from '../data/regles-google.js';

/* [domaine, gravité, contrôle, correctif] */
const T = [
  ['Structure', 'haute', 'Les campagnes sont séparées par objectif (marque / hors marque / concurrents / catalogue)', 'Isoler marque et hors marque pour piloter budgets et CPA séparément.'],
  ['Structure', 'moyenne', 'Une convention de nommage unique est appliquée (plateforme_objectif_cible_zone)', 'Appliquer le module « Structure & nommage ».'],
  ['Structure', 'haute', 'Ciblage géographique en « Présence » (et non « Présence ou intérêt ») pour une activité locale', 'Passer en « Présence » pour éviter les clics hors zone.'],
  ['Structure', 'moyenne', 'Planning (jours/heures) aligné sur la disponibilité commerciale réelle', 'Exclure les créneaux où personne ne répond (téléphone, chat).'],
  ['Structure', 'basse', 'Étiquettes utilisées pour classer campagnes, offres et tests', 'Créer des étiquettes test/offre/saison.'],
  ['Structure', 'moyenne', 'Chaque groupe d\'annonces a au moins 2 annonces actives', 'Ajouter une variante testable.'],
  ['Mesure', 'critique', 'Les conversions principales reflètent une valeur commerciale réelle (pas de simples vues de page)', 'Séparer conversions principales (achat, lead qualifié) et secondaires.'],
  ['Mesure', 'critique', 'Aucun doublon de comptage entre balise Google Ads et import GA4', 'Garder une seule source par action de conversion.'],
  ['Mesure', 'critique', 'Consent Mode v2 (4 paramètres) correctement implémenté avec une CMP', 'Utiliser le module « Consent Mode v2 ».'],
  ['Mesure', 'haute', 'Conversions optimisées activées (web et/ou leads) avec données hachées', 'Utiliser le module « Hachage conversions améliorées ».'],
  ['Mesure', 'haute', 'Import de conversions hors ligne (GCLID) pour les leads qualifiés ou ventes', 'Utiliser le module « Conversions hors ligne ».'],
  ['Mesure', 'haute', 'Modèle d\'attribution basé sur les données (ou justifié)', 'Passer à l\'attribution basée sur les données si volume suffisant.'],
  ['Mesure', 'moyenne', 'Fenêtres de conversion adaptées au cycle de vente', 'Allonger la fenêtre pour les cycles longs (B2B, devis).'],
  ['Mesure', 'moyenne', 'Écart plateforme / GA4 / CRM inférieur à 10 %', 'Utiliser le module « Écarts de suivi ».'],
  ['Mesure', 'haute', 'Balisage UTM cohérent (minuscules, sans espaces, nomenclature unique)', 'Utiliser les modules UTM.'],
  ['Enchères', 'haute', 'La stratégie d\'enchères correspond au volume de conversions (≥30 sur 30 jours pour tCPA/tROAS)', 'Utiliser « Choix de l\'enchère » ; rester en maximiser les conversions si volume faible.'],
  ['Enchères', 'haute', 'Aucune campagne limitée par le budget avec cible CPA/ROAS stricte (comportement 2026)', 'Augmenter le budget ou assouplir la cible par paliers de 5 à 20 %.'],
  ['Enchères', 'moyenne', 'Les cibles ne sont pas modifiées plus d\'une fois par semaine', 'Espacer les changements d\'une semaine.'],
  ['Enchères', 'haute', 'Les cibles CPA/ROAS sont dérivées de la marge réelle (seuil de rentabilité calculé)', 'Utiliser « Seuil de rentabilité & cibles ».'],
  ['Budget', 'haute', 'Rythme de dépense mensuel contrôlé (écart < 5 % du budget)', 'Utiliser « Rythme du budget ».'],
  ['Budget', 'moyenne', 'Budgets quotidiens alignés sur les cibles (≥ 3× le CPA cible, idéalement 10×, pour les enchères intelligentes)', 'Relever le budget ou regrouper les campagnes.'],
  ['Mots-clés', 'haute', 'Les termes de recherche sont examinés chaque semaine et les négatifs mis à jour', 'Utiliser « Analyse n-grammes » et « Générateur de négatifs ».'],
  ['Mots-clés', 'haute', 'Mots-clés négatifs au niveau campagne (obligatoire avec correspondance large / AI Max)', 'Déplacer les négatifs critiques au niveau campagne ou liste partagée.'],
  ['Mots-clés', 'moyenne', 'Correspondance large utilisée uniquement avec enchères intelligentes et conversions fiables', 'Revenir à expression/exacte si le suivi est fragile.'],
  ['Mots-clés', 'moyenne', 'Pas de conflits entre mots-clés positifs et négatifs', 'Contrôler avec le module « Générateur de négatifs ».'],
  ['Mots-clés', 'moyenne', 'Part de dépense sur Niveau de qualité ≥ 7 supérieure à 70 %', 'Améliorer pertinence annonce/page sur les mots-clés à faible NQ.'],
  ['Mots-clés', 'moyenne', 'Aucune fuite marque ↔ hors marque (requêtes marque dans les campagnes hors marque)', 'Ajouter la marque en négatif dans le hors marque.'],
  ['Créations', 'haute', 'Chaque RSA a ≥ 12 titres et 4 descriptions distincts', 'Utiliser « Constructeur RSA ».'],
  ['Créations', 'moyenne', 'Épinglage limité aux mentions légales indispensables', 'Réduire les épinglages.'],
  ['Créations', 'haute', 'Assets complets : liens annexes, accroches, extraits, appel, lieu, promotion, image', 'Compléter tous les types d\'assets éligibles.'],
  ['Créations', 'moyenne', 'Test créatif lancé toutes les 2 semaines sur les campagnes principales', 'Utiliser « Plan de test créatif ».'],
  ['Créations', 'haute', 'Force de l\'annonce « Bonne » ou « Excellente » sur ≥ 90 % des RSA', 'Diversifier titres et descriptions.'],
  ['Créations', 'moyenne', 'Assets générés ou modifiés par IA tracés dans un registre', 'Utiliser « Registre assets IA ».'],
  ['Audiences', 'haute', 'Listes clients (Customer Match) à jour et exclusions de clients existantes en acquisition', 'Alimenter et exclure les clients actuels.'],
  ['Audiences', 'moyenne', 'Signaux d\'audience renseignés dans PMax / Demand Gen', 'Ajouter listes clients et intentions personnalisées.'],
  ['Audiences', 'moyenne', 'Mode « Observation » sur la Recherche sauf cas précis', 'Passer en observation.'],
  ['PMax / Shopping', 'haute', 'Flux produits sans refus ; titres optimisés ; étiquettes personnalisées de marge', 'Corriger le flux dans Merchant Center.'],
  ['PMax / Shopping', 'haute', 'PMax avec exclusions de marque, termes de recherche et canaux contrôlés', 'Activer rapports par canal et exclusions.'],
  ['PMax / Shopping', 'moyenne', 'Groupes d\'assets complets (images 3 ratios, logo, vidéo, titres/longs titres/descriptions)', 'Utiliser « Assets Performance Max ».'],
  ['Concurrence', 'basse', 'Informations sur les enchères (parts d\'impressions, chevauchement) consultées chaque mois', 'Planifier une revue mensuelle.'],
  ['Landing', 'critique', 'La page de destination se charge en moins de 3 s en mobile', 'Compresser images, différer scripts.'],
  ['Landing', 'haute', 'La page reprend la promesse de l\'annonce (continuité message)', 'Utiliser « Audit landing & continuité ».'],
  ['Landing', 'haute', 'Une action principale visible au-dessus de la ligne de flottaison', 'Un seul appel à l\'action dominant.'],
  ['Landing', 'moyenne', 'Preuves sociales (avis, références, garanties) présentes', 'Ajouter avis vérifiables.'],
  ['Conformité', 'critique', 'Bandeau de consentement : « Refuser » aussi accessible que « Accepter »', 'Corriger la CMP.'],
  ['Conformité', 'haute', 'Nom d\'entreprise des assets = nom propre de l\'annonceur (politique 2026)', 'Corriger le nom d\'entreprise dans les assets.'],
  ['Conformité', 'haute', 'Promotions automatisées désactivées ou relues chaque semaine', 'Réglage au niveau du compte.'],
  ['Conformité', 'moyenne', 'Catégories sensibles non utilisées pour le ciblage/remarketing', 'Retirer les segments sensibles.'],
].map(([domaine, sevr, txt, fix], i) => ({ id: 'a' + i, domaine, sev: sevr, txt, fix }));

const REPONSES_EX = Object.fromEntries(T.map((t, i) => [t.id, i % 4 === 1 || i % 9 === 0 ? 'n' : 'o']));

const AUDIT_CHECKLIST = {
  id: 'audit-checklist', cat: 'audit', nom: `Audit de compte Ads (${T.length} contrôles)`, source: 'paid-media-auditor',
  desc: 'Questionnaire pondéré : note /100 par domaine, constats classés par gravité, plan d\'action et enveloppe d\'économie indicative.',
  champs: [
    { id: 'budget', label: 'Budget mensuel Ads (€)', type: 'number', defaut: 3000, depuis: 'budget_mensuel' },
    { id: 'rep', label: 'Contrôles (Oui = conforme, Non = à corriger, S.O. = sans objet)', type: 'checks', items: T },
  ],
  exemple: { budget: 3000, rep: REPONSES_EX },
  run({ budget, rep }) {
    const r = scoreChecks(T, rep);
    const poidsEco = { critique: 0.05, haute: 0.03, moyenne: 0.015, basse: 0.005 };
    const eco = Math.min(0.3, sum(r.constats.map((c) => poidsEco[c.sev] ?? 0))) * nz(num(budget));
    const doms = Object.entries(r.dom).map(([d, v]) => [d, Math.round((v.got / v.tot) * 100) + ' / 100', v.tot - v.got]);
    return {
      resume: [K('Note globale', r.note + ' / 100', r.note >= 80 ? 'ok' : r.note >= 60 ? 'warn' : 'bad'),
        K('Constats', r.constats.length, r.constats.length ? 'warn' : 'ok'),
        K('Critiques', r.constats.filter((c) => c.sev === 'critique').length, r.constats.some((c) => c.sev === 'critique') ? 'bad' : 'ok'),
        K('Enveloppe d\'économie indicative / mois', eur(eco, 0), 'info')],
      sections: [
        S.score('Note par domaine', r.note, 100, Object.entries(r.dom).map(([l, v]) => ({ l, v: v.got, max: v.tot }))),
        S.table('Domaines', ['Domaine', 'Note', 'Points perdus'], doms),
        S.table('Plan d\'action priorisé', ['#', 'Gravité', 'Domaine', 'Constat', 'Correctif'], r.constats.map((c, i) => [i + 1, c.sev, c.domaine, c.txt, c.fix])),
        S.texte('Lecture', 'L\'enveloppe d\'économie est un ordre de grandeur calculé à partir de la gravité des constats (plafonnée à 30 % du budget). Elle sert à prioriser, pas à promettre un gain.'),
      ],
      exports: [exCSV('plan-action-audit.csv', [['Gravité', 'Domaine', 'Constat', 'Correctif'], ...r.constats.map((c) => [c.sev, c.domaine, c.txt, c.fix])])],
    };
  },
};

const EX_CAMP = `Campagne;Budget;Coût;Clics;Impressions;Conversions;Valeur de conv.;Part d'impressions perdue (budget);Part d'impressions perdue (classement)
Search_Marque_FR;20;412,50;380;1650;41;4920;2%;4%
Search_Plomberie_Grenoble;60;1620,00;540;19800;14;2100;31%;22%
PMax_Services;40;1198,00;610;41000;9;890;18%;0%
Search_Dépannage_Urgence;35;980,00;190;5200;0;0;12%;45%
Demand_Gen_Retargeting;15;310,00;220;38000;6;720;0%;0%`;

const AUDIT_CAMP = {
  id: 'audit-campagnes-csv', cat: 'audit', nom: 'Diagnostic campagnes (export CSV)', source: 'paid-media-auditor · ppc-strategist',
  desc: 'Importez l\'export Google Ads : détecte dépense sans conversion, CPA/ROAS hors cible, limité par budget, perte de classement, CTR bas.',
  champs: [
    { id: 'csv', label: 'Export campagnes (CSV Google Ads, FR ou EN)', type: 'csv', rows: 8 },
    { id: 'cpa', label: 'CPA cible (€)', type: 'number', defaut: 60, depuis: 'cpa_cible' },
    { id: 'jours', label: 'Jours couverts par l\'export', type: 'number', defaut: 30 },
  ],
  exemple: { csv: EX_CAMP, cpa: 60, jours: 30 },
  run({ csv, cpa, jours }) {
    const { head, rows } = parseCSV(csv, ['campagne', 'campaign', 'cout', 'cost']);
    if (!rows.length) return { resume: [K('Erreur', 'CSV vide ou illisible', 'bad')], sections: [], exports: [] };
    const c = {
      nom: col(head, 'campagne', 'campaign'), bud: col(head, 'budget'), cout: col(head, 'cout', 'coût', 'cost', 'depense'),
      clics: col(head, 'clics', 'clicks'), imp: col(head, 'impressions', 'impr'), conv: col(head, 'conversions', 'conv.'),
      val: col(head, 'valeur de conv', 'conv. value', 'valeur de conversion'),
      lb: col(head, 'perdue (budget)', 'lost is (budget)', 'lost (budget)'), lr: col(head, 'perdue (classement)', 'lost is (rank)', 'lost (rank)'),
    };
    const cible = nz(num(cpa), 60), J = nz(num(jours), 30);
    const L = rows.map((r) => {
      const g = (i) => (i > -1 ? num(r[i]) : NaN);
      const cout = nz(g(c.cout)), clics = nz(g(c.clics)), imp = nz(g(c.imp)), conv = nz(g(c.conv)), val = nz(g(c.val));
      return { nom: r[c.nom] || '?', bud: g(c.bud), cout, clics, imp, conv, val, lb: g(c.lb), lr: g(c.lr),
        ctr: pct(clics, imp), cpc: clics ? cout / clics : 0, cpa: conv ? cout / conv : NaN, roas: cout ? val / cout : 0 };
    });
    const tot = { cout: sum(L.map((x) => x.cout)), conv: sum(L.map((x) => x.conv)), val: sum(L.map((x) => x.val)), clics: sum(L.map((x) => x.clics)), imp: sum(L.map((x) => x.imp)) };
    const cpcMoy = tot.clics ? tot.cout / tot.clics : 0;
    let gaspillage = 0;
    const out = L.map((x) => {
      const f = [];
      if (x.cout > cible * 1.5 && x.conv === 0) { f.push('Dépense sans conversion → pause / restructurer'); gaspillage += x.cout; }
      else if (x.conv > 0 && x.cpa > cible * 1.3) { f.push(`CPA ${eur(x.cpa, 0)} > cible +30 % → resserrer termes, cible tCPA`); gaspillage += Math.max(0, x.cout - x.conv * cible); }
      if (x.lb > 20 && x.cpa <= cible) f.push(`Perd ${x.lb} % d'impressions (budget) avec CPA OK → augmenter le budget`);
      else if (x.lb > 20) f.push(`Perd ${x.lb} % d'impressions (budget) mais CPA hors cible → ne pas augmenter avant correction`);
      if (x.lr > 30) f.push(`Perd ${x.lr} % d'impressions (classement) → pertinence annonce/page, enchères`);
      if (x.imp > 1000 && x.ctr < 1.5) f.push(`CTR ${pc(x.ctr)} faible → créations, requêtes`);
      if (cpcMoy && x.cpc > cpcMoy * 2) f.push(`CPC ${eur(x.cpc)} > 2× la moyenne du compte`);
      if (x.bud && J && x.cout > x.bud * J * 1.05) f.push('Dépense supérieure au budget × jours (vérifier dépassements autorisés)');
      return { ...x, f };
    });
    const verdict = (x) => (x.f.length === 0 ? 'OK' : x.f.some((s) => /sans conversion|hors cible|CPA \d/.test(s)) ? 'À corriger' : 'À surveiller');
    return {
      resume: [K('Dépense totale', eur(tot.cout, 0)), K('Conversions', nb(tot.conv, 1)), K('CPA global', tot.conv ? eur(tot.cout / tot.conv, 0) : '—', tot.conv && tot.cout / tot.conv <= cible ? 'ok' : 'warn'),
        K('ROAS global', tot.cout ? r2(tot.val / tot.cout) + '×' : '—'), K('Gaspillage estimé', eur(gaspillage, 0), gaspillage > tot.cout * 0.15 ? 'bad' : 'warn')],
      sections: [
        S.table('Campagnes', ['Campagne', 'Coût', 'Conv.', 'CPA', 'ROAS', 'CTR', 'Perte budget', 'Perte classement', 'Verdict'],
          out.map((x) => [x.nom, eur(x.cout, 0), nb(x.conv, 1), isFinite(x.cpa) ? eur(x.cpa, 0) : '—', r2(x.roas) + '×', pc(x.ctr), Number.isFinite(x.lb) ? x.lb + ' %' : '—', Number.isFinite(x.lr) ? x.lr + ' %' : '—', verdict(x)])),
        S.liste('Actions recommandées', out.filter((x) => x.f.length).flatMap((x) => x.f.map((t) => ({ txt: `${x.nom} — ${t}`, e: /sans conversion|hors cible|CPA \d/.test(t) ? 'bad' : 'warn' })))),
      ],
      exports: [exCSV('diagnostic-campagnes.csv', [['Campagne', 'Coût', 'Conversions', 'CPA', 'ROAS', 'CTR %', 'Verdict', 'Actions'], ...out.map((x) => [x.nom, x.cout, x.conv, isFinite(x.cpa) ? r2(x.cpa) : '', r2(x.roas), r2(x.ctr), verdict(x), x.f.join(' | ')])])],
    };
  },
};

const CONF = [
  ['cm-v2', 'critique', 'Les 4 paramètres Consent Mode v2 sont transmis (ad_storage, analytics_storage, ad_user_data, ad_personalization)'],
  ['cm-adstorage', 'critique', 'ad_storage est « denied » par défaut pour EEE/UK/Suisse et passe à « granted » après acceptation publicitaire active'],
  ['eu-ucp', 'critique', 'Le bandeau propose « Refuser » aussi simplement que « Accepter » et le retrait du consentement est aussi simple'],
  ['eu-ucp', 'haute', 'Aucun cookie publicitaire n\'est posé avant le consentement'],
  ['tcf', 'basse', 'La CMP est à jour TCF v2.3 si elle publie le TCF'],
  ['ai-max', 'haute', 'Les campagnes DSA ont un plan de migration vers AI Max (URL, marque, négatifs campagne)'],
  ['langue', 'moyenne', 'Une langue = une campagne/groupe avec pages de destination dans cette langue'],
  ['promo-auto', 'moyenne', 'Promotions automatisées désactivées ou relues chaque semaine'],
  ['nom-entreprise', 'haute', 'Le nom d\'entreprise des assets est le nom propre de l\'annonceur'],
  ['pmax-controles', 'moyenne', 'Consignes de marque, exclusions de clients et rapports par canal PMax configurés'],
  ['encheres', 'haute', 'Aucune campagne « Limité par le budget » en tCPA/tROAS sans plan d\'ajustement par paliers'],
  ['label-ia', 'moyenne', 'Un registre des assets IA est tenu et l\'exigence d\'étiquetage est vérifiée dans le compte'],
  ['rsa', 'moyenne', 'RSA : 15 titres ≤ 30 car., 4 descriptions ≤ 90 car., combinaisons cohérentes'],
  ['editorial', 'haute', 'Aucune majuscule abusive, ponctuation répétée ou promesse invérifiable dans les annonces'],
  ['donnees-perso', 'haute', 'Customer Match : base légale documentée, hachage SHA-256, aucun segment sensible'],
  ['lookalike', 'basse', 'Les audiences similaires sont remplacées par des signaux d\'audience'],
].map(([rid, sevr, txt], i) => {
  const r = REGLES.find((x) => x.id === rid);
  return { id: 'g' + i, domaine: r.domaine, sev: sevr, txt, fix: r.action, regle: r.titre, statut: r.statut, fiabilite: r.fiabilite };
});

const AUDIT_CONF = {
  id: 'audit-conformite-google', cat: 'audit', nom: 'Conformité aux règles Google 2026', source: 'paid-media-auditor · tracking · compliance',
  desc: 'Contrôle votre compte face aux règles Google en vigueur au 18/12/2026 (consentement, AI Max, nom d\'entreprise, promotions auto, enchères, IA).',
  champs: [{ id: 'rep', label: 'Contrôles', type: 'checks', items: CONF }],
  exemple: { rep: Object.fromEntries(CONF.map((c, i) => [c.id, i % 3 === 0 ? 'n' : 'o'])) },
  run({ rep }) {
    const r = scoreChecks(CONF, rep);
    return {
      resume: [K('Conformité', r.note + ' / 100', r.note >= 85 ? 'ok' : r.note >= 65 ? 'warn' : 'bad'), K('Écarts', r.constats.length, r.constats.length ? 'warn' : 'ok'),
        K('Règles à confirmer', r.constats.filter((c) => c.fiabilite !== 'officiel').length, 'info')],
      sections: [
        S.table('Écarts à corriger', ['Gravité', 'Contrôle', 'Règle', 'Statut', 'Source', 'Action'],
          r.constats.map((c) => [c.sev, c.txt, c.regle, c.statut, c.fiabilite === 'officiel' ? 'Google (officiel)' : 'Source secondaire — à confirmer', c.fix])),
        S.liste('Règles à venir', REGLES.filter((x) => x.statut === 'à venir').map((x) => `${x.titre} — ${x.depuis}`)),
      ],
      exports: [exCSV('conformite-google.csv', [['Gravité', 'Contrôle', 'Règle', 'Action'], ...r.constats.map((c) => [c.sev, c.txt, c.regle, c.fix])])],
    };
  },
};

const LAND = [
  ['Message', 'haute', 'Le titre principal (H1) reprend la promesse du titre de l\'annonce'],
  ['Message', 'haute', 'L\'offre ou le prix mentionné dans l\'annonce apparaît sur la page'],
  ['Message', 'moyenne', 'Le mot-clé principal figure dans le H1 ou le premier paragraphe'],
  ['Conversion', 'critique', 'Un seul appel à l\'action principal est visible sans défilement (mobile)'],
  ['Conversion', 'haute', 'Formulaire court (≤ 5 champs) ou numéro cliquable'],
  ['Conversion', 'moyenne', 'Le temps de réponse promis est indiqué'],
  ['Confiance', 'haute', 'Avis clients vérifiables, références ou certifications visibles'],
  ['Confiance', 'haute', 'Mentions légales, politique de confidentialité, adresse et SIREN accessibles'],
  ['Technique', 'critique', 'Chargement < 3 s en 4G, LCP < 2,5 s'],
  ['Technique', 'haute', 'Mise en page mobile sans défilement horizontal, boutons ≥ 44 px'],
  ['Technique', 'haute', 'Pas de redirections en chaîne entre l\'annonce et la page'],
  ['Technique', 'moyenne', 'Balises de suivi déclenchées après consentement'],
  ['Conformité', 'haute', 'Prix TTC affichés ; conditions des promotions (dates, réduction de référence) précisées'],
].map(([domaine, sevr, txt], i) => ({ id: 'l' + i, domaine, sev: sevr, txt, fix: 'À corriger sur la page' }));

const AUDIT_LAND = {
  id: 'audit-landing', cat: 'audit', nom: 'Audit landing & continuité du message', source: 'paid-media-auditor · creative-strategist',
  desc: 'Mesure la reprise des mots de l\'annonce sur la page (H1, titre, contenu) et note la page sur 13 contrôles.',
  champs: [
    { id: 'titres', label: 'Titres de l\'annonce (un par ligne)', type: 'textarea', rows: 4 },
    { id: 'h1', label: 'H1 de la page', type: 'text' },
    { id: 'contenu', label: 'Texte de la page (collez le contenu)', type: 'textarea', rows: 6 },
    { id: 'rep', label: 'Contrôles manuels', type: 'checks', items: LAND },
  ],
  exemple: { titres: 'Plombier à Grenoble 7j/7\nDépannage en 1 heure\nDevis gratuit sous 24 h', h1: 'Plombier à Grenoble : intervention en 1 heure', contenu: 'Votre plombier à Grenoble intervient 7j/7. Dépannage rapide en 1 heure, devis gratuit sous 24 h. Appelez-nous.', rep: Object.fromEntries(LAND.map((l, i) => [l.id, i % 4 === 3 ? 'n' : 'o'])) },
  run({ titres, h1, contenu, rep }) {
    const stop = new Set(['de', 'du', 'la', 'le', 'les', 'un', 'une', 'des', 'a', 'et', 'en', 'au', 'aux', 'pour', 'sur', 'sous', 'avec', 'par']);
    const cible = new Set(mots(h1 + ' ' + contenu));
    const rows = lignes(titres).map((t) => {
      const w = mots(t).filter((x) => !stop.has(x) && x.length > 2);
      const hit = w.filter((x) => cible.has(x));
      const inH1 = w.filter((x) => mots(h1).includes(x));
      return [t, w.length ? Math.round((hit.length / w.length) * 100) + ' %' : '—', w.length ? Math.round((inH1.length / w.length) * 100) + ' %' : '—', w.filter((x) => !cible.has(x)).join(', ') || '—'];
    });
    const mm = rows.length ? Math.round(mean(rows.map((r) => parseInt(r[1]) || 0))) : 0;
    const r = scoreChecks(LAND, rep);
    return {
      resume: [K('Continuité du message', mm + ' %', mm >= 70 ? 'ok' : mm >= 50 ? 'warn' : 'bad'), K('Note page', r.note + ' / 100', r.note >= 80 ? 'ok' : 'warn')],
      sections: [
        S.table('Reprise des mots de l\'annonce', ['Titre d\'annonce', 'Présent sur la page', 'Présent dans le H1', 'Mots absents de la page'], rows),
        S.table('À corriger', ['Gravité', 'Domaine', 'Contrôle'], r.constats.map((c) => [c.sev, c.domaine, c.txt])),
      ],
      exports: [],
    };
  },
};

const ECART = {
  id: 'ecart-tracking', cat: 'audit', nom: 'Écarts de suivi plateforme / GA4 / CRM', source: 'tracking-measurement-specialist',
  desc: 'Compare les conversions déclarées par chaque canal avec GA4 et le CRM ; signale les écarts supérieurs à 10 %.',
  champs: [
    { id: 'csv', label: 'Canal;Plateforme;GA4;CRM (un canal par ligne)', type: 'csv', rows: 6 },
    { id: 'seuil', label: 'Seuil d\'alerte (%)', type: 'number', defaut: 10 },
  ],
  exemple: { csv: 'Canal;Plateforme;GA4;CRM\nGoogle Ads Search;120;98;81\nMeta Ads;85;40;37\nLinkedIn Ads;22;19;18', seuil: 10 },
  run({ csv, seuil }) {
    const { head, rows } = parseCSV(csv, ['canal', 'plateforme', 'ga4', 'crm']);
    const s = nz(num(seuil), 10);
    const R = rows.map((r) => {
      const [p, g, c] = [num(r[1]), num(r[2]), num(r[3])];
      const ep = g ? ((p - g) / g) * 100 : NaN, ec = c ? ((g - c) / c) * 100 : NaN;
      const causes = [];
      if (ep > s) causes.push('Fenêtre d\'attribution plateforme plus large, conversions view-through, doublons balise/import');
      if (ep < -s) causes.push('Consentement refusé / conversions modélisées absentes, UTM manquants, balise non déclenchée');
      if (ec > s) causes.push('Leads non qualifiés, import hors ligne manquant, délai de qualification');
      return [r[0], p, g, c, Number.isFinite(ep) ? r1(ep) + ' %' : '—', Number.isFinite(ec) ? r1(ec) + ' %' : '—', Math.abs(ep) > s || Math.abs(ec) > s ? 'Écart' : 'OK', causes.join(' ; ')];
    });
    const n = R.filter((x) => x[6] === 'Écart').length;
    return { resume: [K('Canaux en écart', n + ' / ' + R.length, n ? 'bad' : 'ok'), K('Seuil', s + ' %')], sections: [S.table('Comparaison', ['Canal', 'Plateforme', 'GA4', 'CRM', 'Écart plateforme/GA4', 'Écart GA4/CRM', 'Verdict', 'Causes probables'], R)], exports: [exCSV('ecarts-suivi.csv', [['Canal', 'Plateforme', 'GA4', 'CRM', 'Écart P/GA4', 'Écart GA4/CRM', 'Verdict'], ...R.map((r) => r.slice(0, 7))])] };
  },
};

export default [AUDIT_CHECKLIST, AUDIT_CAMP, AUDIT_CONF, AUDIT_LAND, ECART];
