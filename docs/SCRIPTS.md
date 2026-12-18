# Les 64 scripts

Chaque script est une fonction JavaScript déterministe (aucune IA, aucun réseau) recodée depuis un agent du dépôt `VTLO/agency-agents`.

## Audit & conformité

| Script | Recodé depuis | Rôle |
|---|---|---|
| Audit de compte Ads (48 contrôles) | paid-media-auditor | Questionnaire pondéré : note /100 par domaine, constats classés par gravité, plan d'action et enveloppe d'économie indicative. |
| Diagnostic campagnes (export CSV) | paid-media-auditor · ppc-strategist | Importez l'export Google Ads : détecte dépense sans conversion, CPA/ROAS hors cible, limité par budget, perte de classement, CTR bas. |
| Conformité aux règles Google 2026 | paid-media-auditor · tracking · compliance | Contrôle votre compte face aux règles Google en vigueur au 18/12/2026 (consentement, AI Max, nom d'entreprise, promotions auto, enchères, IA). |
| Audit landing & continuité du message | paid-media-auditor · creative-strategist | Mesure la reprise des mots de l'annonce sur la page (H1, titre, contenu) et note la page sur 13 contrôles. |
| Écarts de suivi plateforme / GA4 / CRM | tracking-measurement-specialist | Compare les conversions déclarées par chaque canal avec GA4 et le CRM ; signale les écarts supérieurs à 10 %. |

## Création publicitaire

| Script | Recodé depuis | Rôle |
|---|---|---|
| Constructeur RSA (15 titres / 4 descriptions) | paid-media-creative-strategist | Génère et valide des annonces responsives Search : limites 30/90, catégories variées, anti-doublons, règles éditoriales, export Google Ads Editor. |
| Assets Performance Max | paid-media-creative-strategist · ppc-strategist | Valide un groupe d'assets PMax : nombre et longueurs des textes, nom d'entreprise (25 car.), ratios d'images et logos, vidéo. |
| Textes Meta / LinkedIn / TikTok | paid-social-strategist · ad-creative-strategist | Applique PAS, AIDA, BAB, 4U, FAB à votre brief et contrôle les limites de chaque réseau. |
| Matrice de variantes (20+ annonces) | ad-creative-strategist | Croise accroches × bénéfices × appels à l'action et ne garde que les variantes qui tiennent dans la limite du réseau. |
| Plan de test créatif A/B | ad-creative-strategist · experiment-tracker | Calcule la taille d'échantillon et la durée, puis rédige hypothèse, règle d'arrêt et critères de décision. |
| Détecteur de fatigue créative | ad-creative-strategist · paid-social-strategist | Repère les annonces dont le CTR baisse alors que la fréquence monte, et classe les renouvellements par dépense. |
| Bibliothèque de formats publicitaires | design-ui-designer · paid-social-strategist | Ratios, dimensions et poids par plateforme, filtrables. À confirmer dans l'aide de la plateforme avant production. |
| Registre des assets générés par IA | compliance · ad-creative-strategist | Trace chaque asset (outil, rôle de l'IA, validation humaine) et liste ceux à étiqueter « contenu généré par IA ». |

## Mots-clés & requêtes

| Script | Recodé depuis | Rôle |
|---|---|---|
| Analyse n-grammes des termes de recherche | paid-media-search-query-analyst | Découpe les termes de recherche en 1, 2 et 3 mots, cumule coût et conversions, isole les modificateurs qui gaspillent et protège ceux qui convertissent. |
| Générateur de mots-clés négatifs | paid-media-search-query-analyst | Construit des listes négatives par niveau et type de correspondance, détecte les conflits avec vos mots-clés positifs, exporte pour Google Ads Editor. |
| Classement des requêtes par intention | paid-media-search-query-analyst | Classe chaque requête (transactionnelle, commerciale, informationnelle, navigationnelle), mesure la dépense par intention et repère la fuite de marque. |
| Regroupement de mots-clés en groupes d'annonces | ppc-strategist · search-query-analyst | Regroupe une liste de mots-clés par thème (≤ 20 par groupe), propose les noms de groupes et exporte vers Google Ads Editor. |
| Générateur de mots-clés locaux | ppc-strategist | Croise services, modificateurs et villes pour produire une liste de départ dédupliquée (maximum 500). |
| Score d'alignement requête → annonce → page | paid-media-search-query-analyst | Note de 0 à 100 la cohérence entre la requête, le titre de l'annonce et le H1 de la page. |

## Budget & enchères

| Script | Recodé depuis | Rôle |
|---|---|---|
| Seuil de rentabilité & cibles CPA / ROAS | ppc-strategist | Calcule le CPA et le ROAS de rentabilité, le CPA cible avec marge de profit, le CPC maximal et le budget quotidien minimal. |
| Choix de la stratégie d'enchères | ppc-strategist | Arbre de décision selon le volume de conversions, la valeur suivie, l'historique et le budget. Intègre le comportement 2026 des campagnes limitées par le budget. |
| Structure de compte & convention de nommage | ppc-strategist · paid-media-auditor | Propose les campagnes (marque, services, PMax, Demand Gen), leur budget et leur stratégie selon votre budget, valide vos noms existants, exporte pour Editor. |
| Répartition de budget par rendements décroissants | ppc-strategist · paid-social-strategist | Ajuste un modèle conversions = a × dépense^b par canal et répartit le budget pour égaliser le coût marginal. Variation limitée à ± 50 %. |
| Rythme du budget & prévision de fin de mois | ppc-strategist | Compare la dépense réelle au rythme attendu, prévoit la dépense de fin de mois et le budget quotidien à viser. |
| Prévisions de résultats (3 scénarios) | ppc-strategist | Projette clics, conversions, CPA et ROAS depuis un budget, un CPC et un taux de conversion, avec scénarios prudent / central / favorable. |
| Choix du type de campagne | ppc-strategist | Recommande Search, AI Max, PMax, Shopping, Demand Gen ou YouTube selon objectif, catalogue, budget, volume et assets. |

## Mesure & consentement

| Script | Recodé depuis | Rôle |
|---|---|---|
| Consent Mode v2 : snippet & GTM | tracking-measurement-specialist | Génère le code Consent Mode v2 (4 paramètres, refus par défaut EEE/UK/Suisse, mise à jour après choix) et la procédure GTM. |
| Générateur d'URL UTM en lot | tracking-measurement-specialist | Crée des URL balisées normalisées (minuscules, sans accents ni espaces) pour une liste de campagnes ou de créations. |
| Contrôle des URL balisées | tracking-measurement-specialist | Vérifie une liste d'URL : paramètres manquants, majuscules, espaces, doublons, valeurs non conformes à la convention. |
| dataLayer GA4 e-commerce | tracking-measurement-specialist | Produit les événements view_item, add_to_cart, begin_checkout, purchase au format GA4 pour vos produits, avec identifiant de transaction unique. |
| Import de conversions hors ligne (GCLID) | tracking-measurement-specialist | Valide et formate le fichier d'import Google Ads : GCLID, nom de conversion, date au bon format, valeur, devise. |
| Hachage SHA-256 (conversions optimisées / Customer Match) | tracking-measurement-specialist | Normalise puis hache e-mails et téléphones localement : aucune donnée brute ne quitte l'appareil. Réservé aux contacts ayant consenti. |
| Validateur d'événements GA4 | tracking-measurement-specialist | Contrôle noms d'événements et paramètres : snake_case, 40 caractères, lettres/chiffres/_, noms réservés, plafonds de paramètres. |
| Impact du refus de consentement | tracking-measurement-specialist | Estime les conversions non observées selon le taux de refus et la part récupérée par modélisation. |
| Conformité publicité & données (France / UE) | support-legal-compliance-checker | Checklist RGPD / CNIL / pratiques commerciales : cookies, données, annonces, avis, influence, secteurs encadrés. Aide à la préparation, ne remplace pas un avis juridique. |
| Dédoublonnage Pixel / API Conversions | paid-social-strategist · tracking-measurement-specialist | Compare les événements navigateur et serveur (event_id) : doublons, événements orphelins, taux de correspondance. |

## Social & programmatique

| Script | Recodé depuis | Rôle |
|---|---|---|
| Architecture social ads (entonnoir) | paid-social-strategist | Répartit le budget entre prospection, engagement et reciblage, fixe fréquences et exclusions par réseau. |
| Audit de placements Display / programmatique | programmatic-buyer | Repère les placements à exclure (dépense sans conversion, visibilité faible, trafic invalide) dans un export de placements. |
| Plafonds de fréquence | programmatic-buyer · paid-social-strategist | Propose un plafond de fréquence selon l'objectif, la durée du cycle et la taille de l'audience. |
| Hygiène de liste de comptes (ABM) | programmatic-buyer | Normalise les domaines, supprime les doublons et signale les adresses invalides dans une liste de comptes cibles. |

## Prospection & ventes

| Script | Recodé depuis | Rôle |
|---|---|---|
| Séquence de prospection multicanale | sales-outbound-strategist | Construit une cadence sur 21 jours (e-mail, LinkedIn, téléphone) avec messages personnalisables et rappel des règles d'opposition. |
| Scoring de leads (profil client idéal) | sales-outbound-strategist · pipeline-analyst | Note chaque lead selon taille, secteur, budget, urgence et engagement avec vos pondérations. |
| Santé du pipeline commercial | sales-pipeline-analyst | Mesure couverture, ancienneté des opportunités, conversion par étape et signale les affaires dormantes. |

## Contenu, SEO & croissance

| Script | Recodé depuis | Rôle |
|---|---|---|
| Contrôle SEO d'une page | seo-specialist | Note title, meta, H1, URL, densité du mot-clé, longueur et lisibilité (Kandel-Moles) ; liste les corrections. |
| Générateur de données structurées JSON-LD | seo-specialist · ai-citation-strategist | Produit le JSON-LD Schema.org : entreprise locale, FAQ, produit, article, organisation, fil d'Ariane. |
| Visibilité dans les réponses IA (llms.txt & AEO) | ai-citation-strategist | Génère un fichier llms.txt, des blocs de réponses courtes et la checklist de signaux d'entité pour être cité par les assistants IA. |
| Calendrier éditorial (4 à 12 semaines) | content-creator · social-media-strategist | Répartit piliers, formats et réseaux sur un calendrier daté, prêt à importer dans un tableur. |
| Brief de contenu SEO | content-creator · seo-specialist | Produit titres, plan H2/H3 selon l'intention, FAQ, longueur cible et checklist de rédaction. |
| Métadonnées App Store / Google Play | app-store-optimizer | Vérifie les limites de caractères (nom 30, sous-titre 30, mots-clés iOS 100, description courte Play 80) et les doublons de mots-clés. |
| Chapitres YouTube & titre | video-optimization-specialist | Valide la liste de chapitres (départ 00:00, ≥ 3 chapitres, ≥ 10 s) et contrôle le titre de la vidéo. |
| Scripts vidéo courte (Reels / TikTok / Shorts) | tiktok-strategist · instagram-curator · short-video-editing-coach | Fabrique 6 accroches et un découpage minuté (hook, démonstration, preuve, appel à l'action) selon la durée. |
| Priorisation d'expériences (ICE / RICE) | growth-hacker · experiment-tracker | Classe vos idées de croissance par score ICE (impact × confiance × facilité) ou RICE (portée × impact × confiance ÷ effort). |
| Entonnoir AARRR & facteur viral | growth-hacker | Calcule les taux entre étapes, repère le goulot d'étranglement et le coefficient viral. |
| Significativité d'un test A/B | experiment-tracker | Test z de deux proportions, intervalle de confiance, verdict, contrôle de répartition (SRM) et puissance observée. |
| Calculateur de KPI marketing | analytics-reporter | CTR, CPC, CPM, taux de conversion, CPA, ROAS, CAC, rapport LTV/CAC, délai de récupération à partir de vos totaux. |
| Contraste des couleurs (WCAG) | brand-guardian · accessibility-auditor | Calcule le rapport de contraste texte/fond et indique la conformité AA/AAA pour vos visuels publicitaires. |

## Automatisation & reporting

| Script | Recodé depuis | Rôle |
|---|---|---|
| Gouvernance d'une automatisation (go / no-go) | automation-governance-architect | Note une automatisation candidate (valeur, risque, réversibilité, supervision) et rend un verdict : automatiser, automatiser avec validation humaine, ou ne pas automatiser. |
| Cartographie de workflow (Mermaid) | workflow-architect | Transforme une liste d'étapes en diagramme Mermaid avec décisions et boucles d'erreur ; le code se colle dans tout éditeur compatible. |
| Modèle de workflow n8n (JSON importable) | workflow-architect · devops-automator | Génère un workflow n8n : déclencheur (planifié ou webhook) → nœuds HTTP / Code → notification, importable via « Import from file ». |
| Scripts Google Ads (alertes et contrôles) | autonomous-optimization-architect · ppc-strategist | Génère des scripts Google Ads (JavaScript) lisibles : alerte de budget, anomalies de coût, URL cassées, ajout de négatifs. Lecture seule par défaut. |
| Consolidation de données multi-sources | data-consolidation-agent · sales-data-extraction-agent | Fusionne deux à trois exports CSV (Google Ads, Meta, GA4…) par date ou par clé et calcule les totaux par source. |
| Rapport hebdomadaire de performance | analytics-reporter · report-distribution-agent | Compare deux périodes (dépense, clics, conversions, CA) et rédige variations, causes à vérifier et actions. |
| Résumé exécutif (SCQA) | executive-summary-generator | Met en forme situation, complication, question, réponse en moins de 200 mots, avec décision demandée. |
| Runbook de lancement de campagne | strategy/runbooks (scénario campagne marketing) | Calendrier de lancement J-14 → J+30 avec responsables, livrables et critères de passage (go / no-go). |

## Workflows

- **Lancement de campagne Search** : Conformité, mesure, structure, budget, annonces et runbook. (7 scripts)
- **Audit complet de compte** : Checklist, campagnes, termes, tracking et page de destination. (6 scripts)
- **Mise en conformité mesure** : Consent Mode v2, UTM, dataLayer, conversions hors ligne, hachage. (6 scripts)
- **Atelier créatif** : Annonces, PMax, social, matrice de variantes, plan de test. (6 scripts)
- **Contenu & croissance** : Brief SEO, JSON-LD, llms.txt, calendrier éditorial, priorisation. (6 scripts)
