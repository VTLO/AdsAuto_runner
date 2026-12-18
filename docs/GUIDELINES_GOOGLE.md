# Règles Google intégrées

Mise à jour : 2026-12-18. La colonne **Fiabilité** distingue les règles confirmées par la documentation Google (« officiel ») de celles relevées via des sources secondaires (« secondaire », « à confirmer ») : vérifiez ces dernières dans l'aide Google avant d'agir.

## Consent Mode v2 (EEE, Royaume-Uni, Suisse)

- Domaine : Mesure & consentement
- Statut : en vigueur · depuis 2024-03
- Fiabilité : officiel
- Les 4 paramètres sont attendus : ad_storage, analytics_storage, ad_user_data, ad_personalization. Sans signaux de consentement valides, la personnalisation (remarketing) et la mesure sont limitées.
- **Action** : Utiliser une CMP certifiée Google ou un déploiement manuel complet ; ne pas bloquer le chargement des balises Google avant interaction avec le bandeau.
- Source : https://support.google.com/google-ads/answer/13695607

## ad_storage : signal unique pour les données publicitaires (15 juin 2026)

- Domaine : Mesure & consentement
- Statut : en vigueur · depuis 2026-06-15
- Fiabilité : secondaire
- Les données publicitaires envoyées à Google Ads dépendent uniquement d'ad_storage ; le réglage Google Signals de GA4 ne les bloque plus. Par défaut ad_storage doit être « denied » pour l'EEE, le Royaume-Uni et la Suisse jusqu'à acceptation active.
- **Action** : Vérifier les valeurs par défaut par région et le passage à « granted » uniquement après acceptation publicitaire explicite.
- Source : https://www.onetrust.com/blog/what-googles-june-2026-consent-mode-changes-mean-for-google-ads/

## Politique de consentement des utilisateurs de l'UE (audits)

- Domaine : Mesure & consentement
- Statut : en vigueur · depuis 2015
- Fiabilité : officiel
- Google audite périodiquement les sites et applications. Le retrait du consentement doit être aussi simple que son octroi ; aucun cookie publicitaire avant consentement.
- **Action** : Bandeau avec « Refuser » aussi visible que « Accepter », cookies publicitaires posés après acceptation uniquement, lien de gestion du consentement permanent.
- Source : https://www.google.com/about/company/user-consent-policy-help.html

## IAB TCF v2.3

- Domaine : Mesure & consentement
- Statut : en vigueur · depuis 2026
- Fiabilité : officiel
- Les messages réglementaires européens de Google prennent en charge TCF v2.3 (éditeurs et technologies publicitaires).
- **Action** : Vérifier que la CMP est à jour TCF v2.3 si elle publie le TCF.
- Source : https://support.google.com/admanager/answer/10076805

## AI Max pour la Recherche remplace les annonces dynamiques (DSA)

- Domaine : Campagnes
- Statut : à venir · depuis 2027-02
- Fiabilité : secondaire
- Création de nouvelles campagnes DSA stoppée en janvier 2027 ; migration automatique des DSA restantes en février 2027 ; campagnes avec assets automatiques ou correspondance large au niveau campagne migrées dès septembre 2026.
- **Action** : Avant migration : contrôles d'URL, marque, mots-clés négatifs AU NIVEAU CAMPAGNE (les négatifs de groupe n'arrêtent pas les requêtes sans mots-clés) ; revue hebdomadaire des termes de recherche le premier mois.
- Source : https://keywordninja.com/blog/google-ads-updates-october-2026

## Paramètre de langue supprimé pour la Recherche

- Domaine : Campagnes
- Statut : en vigueur · depuis 2026-09
- Fiabilité : secondaire
- La mise en correspondance repose sur la langue de l'annonce et de la page de destination, la requête et les langues de l'utilisateur (Recherche, AI Max, partie Recherche de PMax).
- **Action** : Une campagne ou un groupe par langue avec pages de destination dans la même langue ; contrôler les termes de recherche par langue.
- Source : https://keywordninja.com/blog/google-ads-updates-october-2026

## Promotions automatisées activées par défaut

- Domaine : Assets
- Statut : en vigueur · depuis 2026-10-12
- Fiabilité : secondaire
- Recherche et PMax avec assets de lieu liés et sans asset promotion : promotions générées automatiquement.
- **Action** : Désactiver au niveau du compte, créer ses propres assets promotion, ou relire chaque semaine les promotions générées (exactitude des prix et conditions).
- Source : https://keywordninja.com/blog/google-ads-updates-october-2026

## Politique du nom d'entreprise

- Domaine : Assets
- Statut : en vigueur · depuis 2026-10-01
- Fiabilité : secondaire
- Le nom d'entreprise peut différer du domaine seulement s'il s'agit de la marque reconnue, avec relation directe vérifiée avec le propriétaire du domaine et produits proposés sur ce domaine. Revendeurs, intermédiaires de réservation, affiliés exclus. Refus d'assets, suspension en cas de récidive avec au moins 7 jours de préavis.
- **Action** : Utiliser le nom propre du client ; vérifier la relation de marque si le nom diffère du domaine.
- Source : https://keywordninja.com/blog/google-ads-updates-october-2026

## Performance Max : contrôles et rapports

- Domaine : Campagnes
- Statut : en vigueur · depuis 2026-03
- Fiabilité : secondaire
- Exclusions par liste de clients, rapport de budget, rapports par canal, termes de recherche natifs, priorité de canal (Recherche partenaires / Display à priorité basse, plafonnés en part du budget quotidien, au mieux), jusqu'à 10 000 mots-clés négatifs, listes partagées. Consignes de marque : nom d'entreprise et logos requis.
- **Action** : Renseigner les consignes de marque, les exclusions de clients existants pour l'acquisition, les négatifs de marque concurrente et suivre le rapport par canal.
- Source : https://keywordninja.com/blog/google-ads-updates-october-2026

## Campagnes « Limité par le budget » avec tCPA / tROAS

- Domaine : Enchères
- Statut : en vigueur · depuis 2026-08-17
- Fiabilité : secondaire
- Les campagnes limitées par le budget avec cible CPA/ROAS se rapprochent de leur cible et peuvent coûter plus cher par conversion. Outil d'ajustement des cibles ajouté en juillet 2026. Exploration Smart Bidding par défaut pour tCPA/tROAS.
- **Action** : Fixer des cibles acceptables, comparer CPA/ROAS avec juillet 2026, modifier par paliers (5 à 20 % puis attente d'une semaine).
- Source : https://keywordninja.com/blog/google-ads-updates-october-2026

## Étiquetage des contenus générés ou modifiés par IA

- Domaine : Créations
- Statut : à confirmer · depuis 2026
- Fiabilité : secondaire
- Une source tierce indique une case « contenu généré par IA » à cocher au niveau de l'asset pour les créations générées ou substantiellement modifiées (titres, descriptions, images, vidéos).
- **Action** : Tenir un registre des assets IA (module dédié) et confirmer l'exigence exacte dans l'interface et l'aide Google Ads de votre compte.
- Source : https://groas.com/post/ga4-google-ads-tracking-updates-2026-ai-generated-label-requirement

## Annonces responsives Search (RSA)

- Domaine : Créations
- Statut : en vigueur · depuis —
- Fiabilité : officiel
- Jusqu'à 15 titres de 30 caractères et 4 descriptions de 90 caractères ; minimum 3 titres et 2 descriptions ; titres et descriptions doivent rester cohérents dans toutes les combinaisons.
- **Action** : Titres variés (marque, bénéfice, preuve, appel à l'action), épinglage minimal.
- Source : https://support.google.com/google-ads/answer/7684791

## Règles éditoriales

- Domaine : Créations
- Statut : en vigueur · depuis —
- Fiabilité : officiel
- Pas de majuscules abusives, de ponctuation ou symboles répétés, de promesses invérifiables, de superlatifs sans preuve, de marques tierces sans autorisation ; destination fonctionnelle et cohérente avec l'annonce.
- **Action** : Contrôle automatique des créations dans les modules RSA et PMax.
- Source : https://support.google.com/adspolicy/answer/6008942

## Données personnelles, Customer Match et catégories sensibles

- Domaine : Confidentialité
- Statut : en vigueur · depuis —
- Fiabilité : officiel
- Pas de ciblage ni de remarketing fondé sur des catégories sensibles (santé, orientation, situation financière difficile…). Customer Match exige un consentement valide ; les listes sont hachées (SHA-256).
- **Action** : Documenter la base légale, hacher côté client, ne jamais envoyer de données brutes.
- Source : https://support.google.com/adspolicy/answer/143465

## Audiences similaires (lookalike) retirées

- Domaine : Audiences
- Statut : en vigueur · depuis 2026
- Fiabilité : secondaire
- Les audiences similaires sont dépréciées au profit de signaux d'audience et de l'optimisation de l'audience.
- **Action** : Passer aux signaux d'audience (listes clients, intentions personnalisées) dans PMax et Demand Gen.
- Source : https://taikundigital.com/insights/industry-updates-for-google

## Sources principales

- [Aide Google Ads — consentement EEE](https://support.google.com/google-ads/answer/13695607)
- [Politique de consentement UE (aide)](https://www.google.com/about/company/user-consent-policy-help.html)
- [Règles Google Ads — publicités](https://support.google.com/adspolicy/)
- [Consent Mode — documentation développeur](https://developers.google.com/tag-platform/security/guides/consent)
