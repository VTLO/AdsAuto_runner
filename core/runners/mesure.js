// Catégorie MESURE & CONFORMITÉ — recodage des agents : paid-media-tracking-specialist, legal-compliance-checker.
import { S, K, ex, exCSV, parseCSV, col, num, nz, r1, r2, pct, eur, nb, pc, sum, mean, norm, sans, uniq, lignes, cap, slug, jsonX, scoreChecks } from '../lib/util.js';

/* ---------- Consent Mode v2 ---------- */
const CM = {
  id: 'consent-mode', cat: 'mesure', nom: 'Consent Mode v2 : snippet & GTM', source: 'tracking-measurement-specialist',
  desc: 'Génère le code Consent Mode v2 (4 paramètres, refus par défaut EEE/UK/Suisse, mise à jour après choix) et la procédure GTM.',
  champs: [
    { id: 'gtm', label: 'ID du conteneur GTM (GTM-XXXXXXX)', type: 'text', defaut: 'GTM-XXXXXXX' },
    { id: 'region', label: 'Refus par défaut pour', type: 'select', options: [['eee', 'EEE + Royaume-Uni + Suisse'], ['all', 'Tous les visiteurs (le plus prudent)']], defaut: 'all' },
    { id: 'attente', label: 'wait_for_update (ms)', type: 'number', defaut: 500 },
    { id: 'redact', label: 'Masquer les données publicitaires si refus', type: 'select', options: [['oui', 'Oui (ads_data_redaction)'], ['non', 'Non']], defaut: 'oui' },
    { id: 'urlpass', label: 'Passer les identifiants de clic dans l\'URL si refus', type: 'select', options: [['non', 'Non'], ['oui', 'Oui (url_passthrough)']], defaut: 'non' },
  ],
  exemple: { gtm: 'GTM-ABC1234', region: 'all', attente: 500, redact: 'oui', urlpass: 'non' },
  run(i) {
    const EEA = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'];
    const regionLine = i.region === 'eee' ? `  region: ${JSON.stringify(EEA)},\n` : '';
    const denied = `{\n${regionLine}  ad_storage: 'denied',\n  ad_user_data: 'denied',\n  ad_personalization: 'denied',\n  analytics_storage: 'denied',\n  wait_for_update: ${nz(num(i.attente), 500)}\n}`;
    const head = `<!-- 1) AVANT le conteneur GTM : état par défaut (refus) -->
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){ dataLayer.push(arguments); }
gtag('consent', 'default', ${denied});
${i.redact === 'oui' ? "gtag('set', 'ads_data_redaction', true);\n" : ''}${i.urlpass === 'oui' ? "gtag('set', 'url_passthrough', true);\n" : ''}</script>

<!-- 2) Conteneur GTM -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${i.gtm}');</script>`;
    const maj = `// 3) À appeler par VOTRE bandeau (ou la CMP) après le choix du visiteur
function majConsentement(choix) {
  // choix = { pub: true|false, mesure: true|false }
  gtag('consent', 'update', {
    ad_storage:         choix.pub ? 'granted' : 'denied',
    ad_user_data:       choix.pub ? 'granted' : 'denied',
    ad_personalization: choix.pub ? 'granted' : 'denied',
    analytics_storage:  choix.mesure ? 'granted' : 'denied'
  });
}`;
    return {
      resume: [K('Paramètres', '4 / 4', 'ok'), K('Défaut', i.region === 'all' ? 'refus partout' : 'refus EEE+UK+CH', 'ok')],
      sections: [
        S.code('1 · Code à placer dans <head> (avant tout autre script)', head, 'html'), S.code('2 · Mise à jour après choix', maj, 'js'),
        S.liste('3 · Vérifications', ['Le bandeau propose « Refuser » aussi simplement qu\'« Accepter ».', 'ad_storage passe à « granted » uniquement après acceptation publicitaire active (depuis le 15 juin 2026, c\'est le signal unique des données publicitaires vers Google Ads).', 'Ne bloquez pas le chargement des balises Google avant le choix : laissez Consent Mode adapter leur comportement.', 'Contrôlez dans Tag Assistant : l\'état par défaut puis la mise à jour.', 'Préférez une CMP certifiée Google ; si TCF est publié, la CMP doit être à jour TCF v2.3.']),
      ],
      exports: [ex('consent-mode-v2.html', head + '\n\n<script>\n' + maj + '\n</script>', 'text/html')],
    };
  },
};

/* ---------- UTM ---------- */
const ok = (s) => sans(String(s ?? '')).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const UTM = {
  id: 'utm-builder', cat: 'mesure', nom: 'Générateur d\'URL UTM en lot', source: 'tracking-measurement-specialist',
  desc: 'Crée des URL balisées normalisées (minuscules, sans accents ni espaces) pour une liste de campagnes ou de créations.',
  champs: [
    { id: 'url', label: 'URL de destination', type: 'text', depuis: 'site' },
    { id: 'csv', label: 'CSV : source;medium;campagne;contenu;terme', type: 'csv', rows: 6 },
  ],
  exemple: { url: 'https://example.fr/plombier-grenoble', csv: 'source;medium;campagne;contenu;terme\ngoogle;cpc;Search Plombier Grenoble;RSA A;plombier urgence\nfacebook;paid-social;Retargeting Déc 2026;Carrousel 1;\nnewsletter;email;Offre hiver;Bouton haut;' },
  run({ url, csv }) {
    const { rows } = parseCSV(csv, ['source', 'medium', 'campagne']);
    const out = rows.map((r) => {
      let u; try { u = new URL(url); } catch { return [url, 'URL invalide']; }
      const p = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
      r.slice(0, 5).forEach((v, k) => { if (String(v).trim()) u.searchParams.set(p[k], ok(v).replace(/-/g, '_')); });
      return [u.toString(), r.slice(0, 5).map((v, k) => (String(v).trim() && ok(v).replace(/-/g, '_') !== String(v).trim() && k < 5 ? 'normalisé' : '')).filter(Boolean).length ? 'Valeurs normalisées' : 'OK'];
    });
    return { resume: [K('URL créées', out.length)], sections: [S.table('URL balisées', ['URL', 'Contrôle'], out)], exports: [exCSV('urls-utm.csv', [['URL'], ...out.map((o) => [o[0]])])] };
  },
};

const UTMC = {
  id: 'utm-controle', cat: 'mesure', nom: 'Contrôle des URL balisées', source: 'tracking-measurement-specialist',
  desc: 'Vérifie une liste d\'URL : paramètres manquants, majuscules, espaces, doublons, valeurs non conformes à la convention.',
  champs: [{ id: 'urls', label: 'URL (une par ligne)', type: 'textarea', rows: 8 }],
  exemple: { urls: 'https://example.fr/?utm_source=google&utm_medium=cpc&utm_campaign=search_plombier\nhttps://example.fr/?utm_source=Facebook&utm_medium=Paid Social&utm_campaign=Retargeting\nhttps://example.fr/?utm_source=newsletter&utm_campaign=hiver\nhttps://example.fr/?utm_source=google&utm_medium=cpc&utm_campaign=search_plombier' },
  run({ urls }) {
    const seen = new Set();
    const R = lignes(urls).map((l) => {
      const pb = [];
      let q; try { q = new URL(l.replace(/ /g, '%20')).searchParams; } catch { return [l, 'URL invalide']; }
      ['utm_source', 'utm_medium', 'utm_campaign'].forEach((k) => { if (!q.get(k)) pb.push('manque ' + k); });
      for (const [k, v] of q.entries()) if (k.startsWith('utm_')) { if (/[A-Z]/.test(v)) pb.push(`${k} avec majuscules`); if (/\s/.test(v)) pb.push(`${k} avec espaces`); if (/[éèêàùç]/i.test(v)) pb.push(`${k} avec accents`); }
      if (seen.has(l)) pb.push('doublon'); seen.add(l);
      return [l, pb.join(' ; ') || 'OK'];
    });
    return { resume: [K('URL en erreur', R.filter((r) => r[1] !== 'OK').length + ' / ' + R.length, R.some((r) => r[1] !== 'OK') ? 'bad' : 'ok')], sections: [S.table('Contrôle', ['URL', 'Résultat'], R)], exports: [exCSV('controle-utm.csv', [['URL', 'Résultat'], ...R])] };
  },
};

/* ---------- dataLayer ecommerce ---------- */
const DL = {
  id: 'datalayer-ecommerce', cat: 'mesure', nom: 'dataLayer GA4 e-commerce', source: 'tracking-measurement-specialist',
  desc: 'Produit les événements view_item, add_to_cart, begin_checkout, purchase au format GA4 pour vos produits, avec identifiant de transaction unique.',
  champs: [
    { id: 'csv', label: 'CSV produits : id;nom;catégorie;prix;quantité', type: 'csv', rows: 5 },
    { id: 'devise', label: 'Devise', type: 'text', defaut: 'EUR' },
    { id: 'tva', label: 'Taux de TVA (%) pour tax', type: 'number', defaut: 20 },
  ],
  exemple: { csv: 'id;nom;catégorie;prix;quantité\nSKU-001;Bague argent;Bagues;89,00;1\nSKU-014;Collier perles;Colliers;129,00;2', devise: 'EUR', tva: 20 },
  run({ csv, devise, tva }) {
    const { rows } = parseCSV(csv, ['id', 'nom', 'prix']);
    const items = rows.map((r, k) => ({ item_id: r[0], item_name: r[1], item_category: r[2], price: r2(nz(num(r[3]))), quantity: nz(num(r[4]), 1), index: k }));
    const value = r2(sum(items.map((x) => x.price * x.quantity)));
    const tax = r2(value - value / (1 + nz(num(tva)) / 100));
    const ev = (n, extra = {}) => `dataLayer.push({ ecommerce: null });\ndataLayer.push(${JSON.stringify({ event: n, ecommerce: { currency: devise, value, ...extra, items } }, null, 2)});`;
    const code = [`// view_item\n` + ev('view_item'), `// add_to_cart\n` + ev('add_to_cart'), `// begin_checkout\n` + ev('begin_checkout'), `// purchase — transaction_id UNIQUE par commande (évite les doublons)\n` + ev('purchase', { transaction_id: 'T-' + '{{ID_COMMANDE}}', tax, shipping: 0 })].join('\n\n');
    return { resume: [K('Produits', items.length), K('Valeur', eur(value))], sections: [S.code('Événements GA4', code, 'js'), S.liste('Bonnes pratiques', ['Vider ecommerce (null) avant chaque push.', 'transaction_id dynamique et unique ; ne déclencher purchase qu\'une fois (page de confirmation rechargée = doublon).', 'Envoyer item_id identique à celui du flux Merchant Center.'])], exports: [ex('datalayer-ecommerce.js', code, 'text/javascript')] };
  },
};

/* ---------- Conversions hors ligne ---------- */
const OFFL = {
  id: 'conversions-hors-ligne', cat: 'mesure', nom: 'Import de conversions hors ligne (GCLID)', source: 'tracking-measurement-specialist',
  desc: 'Valide et formate le fichier d\'import Google Ads : GCLID, nom de conversion, date au bon format, valeur, devise.',
  champs: [
    { id: 'csv', label: 'CSV : gclid;nom;date (AAAA-MM-JJ HH:MM);valeur', type: 'csv', rows: 6 },
    { id: 'tz', label: 'Fuseau (ex. +01:00)', type: 'text', defaut: '+01:00' },
    { id: 'devise', label: 'Devise', type: 'text', defaut: 'EUR' },
  ],
  exemple: { csv: 'gclid;nom;date;valeur\nCj0KCQiA-example-1;Devis signé;2026-12-10 14:30;1850\nCj0KCQiA-example-2;Devis signé;2026-12-11;920,50\n;Devis signé;2026-12-12 09:00;300', tz: '+01:00', devise: 'EUR' },
  run({ csv, tz, devise }) {
    const { rows } = parseCSV(csv, ['gclid', 'nom', 'date']);
    const ko = [], good = [];
    rows.forEach((r, k) => {
      const [g, n, d, v] = r; const p = [];
      if (!String(g).trim()) p.push('GCLID manquant');
      if (!String(n).trim()) p.push('nom de conversion manquant');
      const m = String(d).trim().match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2})(?::(\d{2}))?)?$/);
      if (!m) p.push('date invalide (AAAA-MM-JJ HH:MM)');
      if (p.length) ko.push([k + 2, ...p]); else good.push(['Google Click ID', 'Conversion Name', 'Conversion Time', 'Conversion Value', 'Conversion Currency'].length && [g.trim(), n.trim(), `${m[1]} ${m[2] || '12:00'}:${m[3] || '00'}${tz}`, r2(nz(num(v))), devise]);
    });
    const dernier = 'Parameters:TimeZone=' + tz;
    return { resume: [K('Lignes valides', `${good.length} / ${rows.length}`, ko.length ? 'warn' : 'ok')], sections: [ko.length ? S.table('Lignes rejetées', ['Ligne', 'Problème'], ko) : S.texte('Contrôle', 'Toutes les lignes sont valides.'), S.table('Fichier d\'import', ['Google Click ID', 'Conversion Name', 'Conversion Time', 'Conversion Value', 'Conversion Currency'], good), S.liste('Rappels', ['Importer dans les 90 jours suivant le clic.', 'Capturer le GCLID à l\'arrivée (champ caché du formulaire) et le conserver dans le CRM.', 'Conversions optimisées pour les leads : à activer en complément.'])], exports: [exCSV('import-conversions-hors-ligne.csv', [['Parameters:TimeZone=' + tz], ['Google Click ID', 'Conversion Name', 'Conversion Time', 'Conversion Value', 'Conversion Currency'], ...good])] };
  },
};

/* ---------- Hachage conversions améliorées ---------- */
async function sha256(s) {
  const b = new TextEncoder().encode(s);
  const h = await crypto.subtle.digest('SHA-256', b);
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const normEmail = (e) => { e = String(e).trim().toLowerCase(); const [l, d] = e.split('@'); if (!d) return e; return (d === 'gmail.com' || d === 'googlemail.com' ? l.replace(/\./g, '').split('+')[0] : l) + '@' + (d === 'googlemail.com' ? 'gmail.com' : d); };
const normTel = (t, ind = '33') => { let x = String(t).replace(/[^\d+]/g, ''); if (x.startsWith('00')) x = '+' + x.slice(2); if (!x.startsWith('+')) x = '+' + ind + x.replace(/^0/, ''); return x; };
const HASH = {
  id: 'hash-conversions', cat: 'mesure', nom: 'Hachage SHA-256 (conversions optimisées / Customer Match)', source: 'tracking-measurement-specialist',
  desc: 'Normalise puis hache e-mails et téléphones localement : aucune donnée brute ne quitte l\'appareil. Réservé aux contacts ayant consenti.',
  champs: [
    { id: 'csv', label: 'CSV : email;téléphone', type: 'csv', rows: 5 },
    { id: 'ind', label: 'Indicatif pays (sans +)', type: 'text', defaut: '33' },
  ],
  exemple: { csv: 'email;téléphone\nJean.Dupont@Gmail.com;06 12 34 56 78\nmarie@entreprise.fr;+33 4 76 00 00 00', ind: '33' },
  async run({ csv, ind }) {
    const { rows } = parseCSV(csv, ['email', 'telephone', 'tel']);
    const out = [];
    for (const r of rows) { const e = r[0] ? normEmail(r[0]) : '', t = r[1] ? normTel(r[1], ind) : ''; out.push([e ? await sha256(e) : '', t ? await sha256(t) : '']); }
    return { resume: [K('Lignes hachées', out.length, 'ok')], sections: [S.table('Aperçu (valeurs hachées)', ['Email (SHA-256)', 'Téléphone (SHA-256)'], out.map((o) => [o[0].slice(0, 20) + '…', o[1].slice(0, 20) + '…'])), S.liste('Règles appliquées', ['E-mail : espaces retirés, minuscules ; Gmail : points et « +alias » retirés.', 'Téléphone : format E.164 (+33…), sans espaces ni zéro initial.', 'Hachage SHA-256 hexadécimal en minuscules.', 'Base légale et consentement documentés avant tout envoi à Google.'])], exports: [exCSV('hash-customer-match.csv', [['Email', 'Phone'], ...out])] };
  },
};

/* ---------- GA4 noms d'événements ---------- */
const RESERVES = new Set(['ad_activeview', 'ad_click', 'ad_exposure', 'ad_impression', 'ad_query', 'adunit_exposure', 'app_clear_data', 'app_exception', 'app_install', 'app_remove', 'app_store_refund', 'app_store_subscription_cancel', 'app_store_subscription_convert', 'app_store_subscription_renew', 'app_update', 'app_upgrade', 'dynamic_link_app_open', 'dynamic_link_app_update', 'dynamic_link_first_open', 'error', 'first_open', 'first_visit', 'in_app_purchase', 'notification_dismiss', 'notification_foreground', 'notification_open', 'notification_receive', 'os_update', 'screen_view', 'session_start', 'user_engagement']);
const GA4 = {
  id: 'ga4-evenements', cat: 'mesure', nom: 'Validateur d\'événements GA4', source: 'tracking-measurement-specialist',
  desc: 'Contrôle noms d\'événements et paramètres : snake_case, 40 caractères, lettres/chiffres/_, noms réservés, plafonds de paramètres.',
  champs: [{ id: 'ev', label: 'Événements (un par ligne ; paramètres après « : » séparés par des virgules)', type: 'textarea', rows: 7 }],
  exemple: { ev: 'generate_lead: form_id, value\nClick Bouton Devis: position\nsession_start\npurchase: transaction_id, value, currency, items\nformulaire_envoye_page_contact_trop_long_nom_dépassant_quarante: a' },
  run({ ev }) {
    const R = lignes(ev).map((l) => {
      const [n, p = ''] = l.split(':'); const name = n.trim(), P = p.split(',').map((x) => x.trim()).filter(Boolean), pb = [];
      if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(name)) pb.push('caractères non autorisés (lettres, chiffres, _ ; commence par une lettre)');
      if (name.length > 40) pb.push('plus de 40 caractères');
      if (/[A-Z]/.test(name)) pb.push('préférer snake_case minuscule');
      if (RESERVES.has(name)) pb.push('nom réservé par Google');
      if (/^(google_|ga_|firebase_)/.test(name)) pb.push('préfixe réservé');
      if (P.length > 25) pb.push('plus de 25 paramètres par événement');
      P.forEach((x) => { if (x.length > 40) pb.push(`paramètre trop long : ${x.slice(0, 20)}…`); });
      return [name, P.length, pb.join(' ; ') || 'OK'];
    });
    return { resume: [K('Événements en erreur', R.filter((r) => r[2] !== 'OK').length + ' / ' + R.length, R.some((r) => r[2] !== 'OK') ? 'bad' : 'ok')], sections: [S.table('Contrôle', ['Événement', 'Paramètres', 'Résultat'], R)], exports: [exCSV('ga4-evenements.csv', [['Evénement', 'Paramètres', 'Résultat'], ...R])] };
  },
};

/* ---------- Impact du consentement ---------- */
const IMPACT = {
  id: 'impact-consentement', cat: 'mesure', nom: 'Impact du refus de consentement', source: 'tracking-measurement-specialist',
  desc: 'Estime les conversions non observées selon le taux de refus et la part récupérée par modélisation.',
  champs: [
    { id: 'conv', label: 'Conversions observées / mois', type: 'number', defaut: 120 },
    { id: 'refus', label: 'Taux de refus (%)', type: 'number', defaut: 45 },
    { id: 'modele', label: 'Part récupérée par modélisation (%)', type: 'number', defaut: 60 },
    { id: 'cpa', label: 'CPA affiché (€)', type: 'number', defaut: 60 },
  ],
  exemple: { conv: 120, refus: 45, modele: 60, cpa: 60 },
  run(i) {
    const c = nz(num(i.conv)), r = nz(num(i.refus)) / 100, m = nz(num(i.modele)) / 100, cpa = nz(num(i.cpa));
    const reelles = c / (1 - r * (1 - m)), perdues = reelles - c, cpaReel = cpa * c / reelles;
    return { resume: [K('Conversions réelles estimées', nb(reelles, 0)), K('Non observées', nb(perdues, 0), 'warn'), K('CPA réel estimé', eur(cpaReel, 0), 'info')], sections: [S.texte('Lecture', `Avec ${Math.round(r * 100)} % de refus et ${Math.round(m * 100)} % récupérés par modélisation, environ ${nb(perdues, 0)} conversions ne sont pas observées. Ne pas pousser les enchères à la baisse sur la seule base du CPA affiché : le CPA réel serait plus proche de ${eur(cpaReel, 0)}. Modèle indicatif : comparez avec vos ventes réelles (CRM).`)], exports: [] };
  },
};

/* ---------- Conformité pub FR ---------- */
const FR = [
  ['Cookies', 'critique', 'Consentement préalable pour les traceurs publicitaires ; refus aussi simple que l\'acceptation (recommandations CNIL)'],
  ['Cookies', 'haute', 'Information claire sur les finalités et la liste des partenaires ; retrait du consentement possible à tout moment'],
  ['Données', 'critique', 'Base légale documentée pour chaque traitement (consentement pour le ciblage publicitaire)'],
  ['Données', 'haute', 'Listes clients (Customer Match) : consentement valide, hachage, durée de conservation définie'],
  ['Données', 'haute', 'Registre des traitements à jour et contrats de sous-traitance (DPA) avec les prestataires'],
  ['Annonces', 'critique', 'Publicité identifiable comme telle ; pas de pratique commerciale trompeuse (allégations vérifiables)'],
  ['Annonces', 'haute', 'Prix TTC clairs ; conditions des promotions indiquées ; prix de référence réel pour les réductions'],
  ['Annonces', 'haute', 'Avis clients : origine et modalités de collecte indiquées ; pas d\'avis fabriqués'],
  ['Annonces', 'haute', 'Influenceurs / partenariats : mention claire « Publicité » ou « Partenariat commercial »'],
  ['Annonces', 'moyenne', 'Mentions légales visibles (identité, SIREN, adresse) sur le site de destination'],
  ['Secteurs', 'haute', 'Secteurs encadrés (santé, finance, alcool, jeux, immobilier…) : règles sectorielles et politiques Google spécifiques vérifiées'],
  ['Prospection', 'haute', 'Prospection B2B/B2C : opposition simple, information à la collecte, règles propres à chaque canal (e-mail, SMS, téléphone)'],
  ['Marques', 'moyenne', 'Pas d\'usage de marques tierces dans les textes sans droit ; ciblage de mots-clés concurrents encadré'],
].map(([domaine, sevr, txt], k) => ({ id: 'f' + k, domaine, sev: sevr, txt, fix: 'À corriger avec votre juriste / DPO' }));
const CONFFR = {
  id: 'conformite-pub-fr', cat: 'mesure', nom: 'Conformité publicité & données (France / UE)', source: 'support-legal-compliance-checker',
  desc: 'Checklist RGPD / CNIL / pratiques commerciales : cookies, données, annonces, avis, influence, secteurs encadrés. Aide à la préparation, ne remplace pas un avis juridique.',
  champs: [{ id: 'rep', label: 'Contrôles', type: 'checks', items: FR }],
  exemple: { rep: Object.fromEntries(FR.map((f, k) => [f.id, k % 4 === 2 ? 'n' : 'o'])) },
  run({ rep }) {
    const r = scoreChecks(FR, rep);
    return { resume: [K('Préparation', r.note + ' / 100', r.note >= 80 ? 'ok' : 'warn'), K('Points ouverts', r.constats.length, r.constats.length ? 'warn' : 'ok')], sections: [S.table('Points à traiter', ['Gravité', 'Domaine', 'Point'], r.constats.map((c) => [c.sev, c.domaine, c.txt])), S.texte('Avertissement', 'Outil de préparation. Les obligations dépendent de votre situation : faites valider par un juriste ou votre DPO.')], exports: [exCSV('conformite-fr.csv', [['Gravité', 'Domaine', 'Point'], ...r.constats.map((c) => [c.sev, c.domaine, c.txt])])] };
  },
};

/* ---------- CAPI dédoublonnage ---------- */
const CAPI = {
  id: 'capi-dedup', cat: 'mesure', nom: 'Dédoublonnage Pixel / API Conversions', source: 'paid-social-strategist · tracking-measurement-specialist',
  desc: 'Compare les événements navigateur et serveur (event_id) : doublons, événements orphelins, taux de correspondance.',
  champs: [{ id: 'nav', label: 'event_id navigateur (un par ligne)', type: 'textarea', rows: 5 }, { id: 'srv', label: 'event_id serveur (un par ligne)', type: 'textarea', rows: 5 }],
  exemple: { nav: 'e-1001\ne-1002\ne-1003\ne-1004', srv: 'e-1001\ne-1002\ne-1005\ne-1006\ne-1003' },
  run({ nav, srv }) {
    const N = lignes(nav), V = lignes(srv), sn = new Set(N), ss = new Set(V);
    const both = [...sn].filter((x) => ss.has(x)), seulNav = [...sn].filter((x) => !ss.has(x)), seulSrv = [...ss].filter((x) => sn.has(x) === false);
    const dupN = N.length - sn.size, dupS = V.length - ss.size, taux = Math.round(pct(both.length, Math.max(sn.size, ss.size)));
    return { resume: [K('Correspondance', taux + ' %', taux >= 90 ? 'ok' : taux >= 70 ? 'warn' : 'bad'), K('Événements envoyés une seule fois', both.length === 0 ? '0' : seulNav.length + seulSrv.length, 'info'), K('Doublons internes', dupN + dupS, dupN + dupS ? 'bad' : 'ok')], sections: [S.table('Détail', ['Cas', 'Nombre', 'Interprétation'], [['Dédoublonnés (navigateur + serveur)', both.length, 'Correct : Meta compte une seule fois'], ['Navigateur seulement', seulNav.length, 'Serveur manquant : vérifier l\'envoi API Conversions'], ['Serveur seulement', seulSrv.length, 'Navigateur manquant (bloqueurs, refus de consentement) : normal en partie'], ['Doublons navigateur', dupN, 'Même event_id envoyé plusieurs fois'], ['Doublons serveur', dupS, 'Même event_id envoyé plusieurs fois']])], exports: [] };
  },
};

export default [CM, UTM, UTMC, DL, OFFL, HASH, GA4, IMPACT, CONFFR, CAPI];
