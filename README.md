<img width="1399" height="350" alt="gmp_certs-1024x661_0~3" src="https://github.com/user-attachments/assets/180894f1-7349-4801-bb1b-8fd50bee5706" />

Fin de parcours Google Marketing Platform (SA360 / DV360) 98/100 RÉSULTATS Ads/Analytics/Marketing avec un pipeline fonctionnel où chaque script applique le cadre de travail de l'agent (contrôles, formules, limites de caractères, règles Google) sans IA, sans compte et sans réseau. Le résultat est instantané, reproductible et ne transmet aucune donnée.

<p align="center"><img src="assets/banner.svg" alt="AdsAuto_runner : tous les scripts" width="100%"></p>

# AdsAuto_runner

**64 scripts d'automatisation publicitaire et marketing, recodés en JavaScript déterministe, conformes aux règles Google 2026, en une seule application hors ligne pour Android et Windows.**

**Une ligne suffit** : décrivez votre projet (« Plomberie Alpes, plombier à Grenoble, plomberie-alpes.fr, 1 500 €/mois, CPA cible 30 € »). L'application en extrait localement l'entreprise, la ville, le site, le budget et les cibles, puis exécute les 64 scripts en direct dans une scène 3D temps réel (un métier par nœud, un satellite par script) et rend un bilan avec pack ZIP complet.

<p align="center"><img src="assets/guide.svg" alt="Guide de démarrage" width="100%"></p>

## Contenu

| Métier | Scripts |
|---|---|
| Audit & conformité | 5 |
| Création publicitaire | 8 |
| Mots-clés & requêtes | 6 |
| Budget & enchères | 7 |
| Mesure & consentement | 10 |
| Social & programmatique | 4 |
| Prospection & ventes | 3 |
| Contenu, SEO & croissance | 13 |
| Automatisation & reporting | 8 |

Liste détaillée : [docs/SCRIPTS.md](docs/SCRIPTS.md). Cinq workflows enchaînent plusieurs scripts et exportent un pack ZIP (lancement de campagne, audit complet, conformité mesure, atelier créatif, contenu & croissance).

## Règles Google 2026

Consent Mode v2, `ad_storage` comme signal unique des données publicitaires (15 juin 2026), exigences UE sur le consentement, AI Max, réglages de langue, promotions automatiques, nom d'entreprise, contrôles Performance Max, enchères, éditorial des annonces. Chaque règle porte sa date, sa source et un niveau de fiabilité : [docs/GUIDELINES_GOOGLE.md](docs/GUIDELINES_GOOGLE.md). Les règles issues de sources secondaires sont signalées « secondaire » ou « à confirmer » : vérifiez-les dans l'aide Google.

## Utilisation

Au premier lancement, le guide détaillé s'affiche (8 étapes) ; le bouton **Guide** le rouvre à tout moment. La ligne de projet pré-remplit les champs communs (le profil **Projet** les affiche et les modifie). Thèmes clair et vert profond, vitesse du pipeline réglable. « Charger l'exemple » montre chaque script avec des données réalistes.

### Windows
1. `npm install && npm run build`
2. Double-clic sur `windows/Lancer-AdsAuto_runner.bat` (ouvre l'application dans une fenêtre dédiée Edge ou Chrome).

Le fichier unique `dist/AdsAuto_runner.html` fonctionne aussi tel quel dans n'importe quel navigateur.

### Android
L'action GitHub **AdsAuto_runner APK** compile l'APK (artefact téléchargeable). En local : `npm run build`, puis `cd android && ./gradlew assembleDebug` (JDK 17, SDK Android 35). L'application n'a aucune permission réseau ; les exports vont dans *Téléchargements/AdsAuto_runner*.

## Développement

```sh
npm install
npm test          # exécute chaque script sur ses données d'exemple
npm run build     # produit dist/AdsAuto_runner.html (+ copies Android et Windows)
node scripts/banners.mjs   # régénère les bannières
node scripts/docs.mjs      # régénère les documents
```

Structure : `core/runners/*.js` (scripts), `core/lib/util.js` (outils communs), `core/data/regles-google.js` (règles), `core/registry.js` (catégories, workflows), `app/` (interface), `android/` (coque WebView).

## Outils VTLO associés

[VTLO_REcod3r](https://github.com/VTLO/VTLO_REcod3r), [VTLOlit3r](https://github.com/VTLO/VTLOlit3r), [VTLO-visutool](https://github.com/VTLO/VTLO-visutool) et d'autres sont référencés en sous-modules dans `vtlo-tools/`, à titre optionnel : le projet ne les exécute pas. Voir [vtlo-tools/README.md](vtlo-tools/README.md).

## Licence

GPL-3.0 : voir [LICENSE](LICENSE). Auteur : **VTLO**.
