# Changelog

Toutes les évolutions notables de **L’Épi d’Ambre (`mill-harvest`)** sont consignées dans ce fichier.

Le format suit [Keep a Changelog 1.1.0](https://keepachangelog.com/fr/1.1.0/) et le projet adhère au [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Ajouté
- **Points de départ** (outil de développement) : le panneau DEV fait jouer le robot jusqu’avant ou après un Boss, puis ouvre cette partie. La vraie partie est mise de côté et se reprend d’un appui.
- **Nombres plus lisibles** : écrits en entier jusqu’aux millions (1 000 000), puis 1,23b, 1,23t, 1,23q, 1,23qi et ainsi de suite. Toujours arrondis vers le bas.
- **Établi plus court** : les améliorations en Blé passent de 25 à 50 niveaux à 15 (10 pour la Chance de Papillon), avec des premiers niveaux rapides à obtenir.
- **Boss plus résistants**, surtout à partir du 6 : chaque système a le temps d’être découvert avant le suivant, sans bloquer le premier Prestige.
- **Début de partie plus fluide** : le Boss 1 est un peu moins résistant et tombe dès la Faux niveau 6.
- **Moulin plus long à finir** : 36 Blé par Farine. Le Blé garde son intérêt après l’arrivée des Pommes.
- **Chausson de Braise** au Moulin (1 Pain + 1 Compote) : il paie les derniers niveaux de cinq améliorations, qui demandent donc du Blé **et** des Pommes.
- **Abeilles plus faibles au départ, aussi fortes à la fin** : elles prennent le relais une fois améliorées avec l’Or des Pommes.
- **La Pomme se vend 100 Or** et la Baie 400 : elles deviennent les cultures qui rapportent. Prix de la Ruche, de la Lame Dorée et de la Récolte du Verger recalés.
- **Barre du bas repensée** : Établi et Menu deviennent de petits boutons fixes, les objets prennent place au centre et ne couvrent plus le champ. Dans un menu ou face à un Boss, un bouton **Champ** ramène à la récolte.
- La pastille verte du **Marché** disparaît : elle restait allumée en permanence.
- **Menu** : les améliorations du cycle (Établi) et les lieux permanents (Prestige, Boutique, Ruche, Moulin, Marché) sont séparés.
- **Boss 8, le Blaireau Colporteur**, ouvre le **Marché** : vends tes récoltes contre de l’Or et améliore tes Abeilles. Les anciens Contrats sont retirés : les objets ne viennent plus que des Papillons.
- **Établi** : **Lame Dorée** et **Récolte du Verger** (en Or) s’ouvrent avec le Marché, ainsi que **Sens du commerce** (Niv. 50, jusqu’à +50 % d’Or à la vente).
- **Boss 7, le Crapaud de Rosée**, amène l’**Abeille Arroseuse** : elle arrose seule la case la plus sèche, en jeu comme hors ligne. Elle s’améliore à la Ruche, en Or.
- **Terre humide** (Établi, Niv. 55) : le sol reste mouillé jusqu’à deux fois plus longtemps.
- **Boss 6, le Hérisson des Ronces**, ouvre le **Palier 2 du Prestige** : quatre cases de plus (carré 3×3), une Faux jusqu’à 50 % plus large, plus d’Éclaboussure et de Papillons.
- **Zone 2, vagues 11 à 20** : le Grand Verger ne donne que des Pommes, puis la **Baie de Rosée** arrive aux vagues 18 à 20. C’est le premier vrai mur du jeu.
- **Ruche en deux onglets** :
  - **Améliorations** : Dégâts (20 → 200 % de la Faux) et Cadence (4 → 0,5 s) de l’Abeille Faucheuse, en 10 niveaux, permanentes et payées en Or. Elles s’ouvrent avec le Marché.
  - **XP** : verrouillé pour l’instant. L’Abeille ne gagne plus d’XP et garde sa force de départ.
- **Compote et Tarte au Moulin** : deux nouveaux postes, le Chaudron (4 Pommes → 1 Compote) et le Four à Tartes (3 Compotes → 1 Tarte), visibles dès la première Pomme récoltée.
- **Huit améliorations permanentes du Moulin**, dont quatre au prix mélangeant plusieurs produits :
  - **Meule économe** (36 → 20 Blé par Farine), **Terreau riche** (pousse jusqu’à +50 %), **Long dard** (jusqu’à 25 % de chance que l’Abeille touche aussi une voisine), **Géantes généreuses** (récolte ×5 → ×7,5).
  - **Provisions** (hors ligne 8 → 12 h), **Conserves** (objets jusqu’à +25 % plus longs), **Double fournée** (jusqu’à 20 % de chance de produire en double), **Banquet** (jusqu’à +20 % d’Ambre au Prestige).
- **Améliorations d’Établi en Pommes** : six nouvelles, tous les 5 niveaux de 20 à 45, visibles dès la première Pomme récoltée et remises à zéro au Prestige.
  - **Gain d’XP** (Niv. 20, jusqu’à +100 %) et **Verger aux Papillons** (Niv. 25, jusqu’à +2 % de chance de Papillon).
  - **Fil tranchant** (Niv. 30, après le Coup Critique du Moulin) : jusqu’à +10 % de chance et +50 % de dégâts critiques.
  - **Acharnement** (Niv. 35) : chaque coup sur la même cible ajoute 1 % de dégâts, jusqu’à +15 %, Boss compris.
  - **Taille large** (Niv. 40) : jusqu’à 10 % de chance de toucher aussi une culture mûre voisine.
  - **Élan** (Niv. 45, après le Combo du Prestige) : le Combo dure jusqu’à 3,6 s au lieu de 2,4 s.
- **Barre d’objets rapide en bas d’écran & Écran Statistiques** :
  - Suppression du menu Besace : les 4 objets consommables sont directement accessibles en bas du champ (et en haut de l’arène Boss) sous forme d’icônes compactes.
  - Nouvel écran **Stats** (`StatsScreen.tsx`) dans le menu *Divers*, affichant en temps réel tous les pourcentages et multiplicateurs débloqués (Dégâts, Critiques, Arrosage, Éclaboussure, Récolte, Géantes, XP, Combo, Abeille, Moulin, bilan global).
- **La Ruche (Boss #4 — Le Corbeau Doré)** : remplace temporairement le Marché (décalé en Zone 2) pour introduire les **Abeilles** :
  - **Abeille Faucheuse** active dès l’ouverture de la Ruche : elle fauche seule, en jeu comme hors ligne.
  - Les 3 anciennes lignes d’abeille de la Boutique de Rosée disparaissent.
- **Papillons de champ & compteur de vague chiffré** :
  - Dès la Besace débloquée (Boss #3), chaque culture fauchée a une petite chance (**0,5 %** au départ) de faire apparaître un **Papillon** sur le champ — un tap l’attrape et offre **+1 objet Tier 1** dans la Besace.
  - Le rail de vagues (`WaveRail.tsx`) affiche désormais le compteur exact **`récoltes/quota`** (ex. `34/70`) au lieu d’une simple barre verte.
  - Sauvegarde **v216** avec migration automatique des anciens niveaux d’abeille Boutique vers la Ruche.
- **Boss #5 — Le Rat-Roi du Grenier & Le Moulin** :
  - Nouveau Boss #5 (V.9, 4 600 PV) avec sprite pixel-art 32×32 dédié débloquant **Le Moulin**.
  - **HUD de crafting animé** (`MillCraftStage.tsx` + `MillScreen.tsx`) : Meule à Grain rotative (**20 Blés → 1 Farine Dorée**) et Four du Moulin crépitant (**3 Farines → 1 Pain Doré**), également actifs en Mode Hors Ligne.
  - **Améliorations permanentes du Moulin** (conservées au Prestige, tandis que Farine & Pain repartent à 0) : **Coup Critique** (0 % → 25 % en 10 niveaux, 100 % Farine, base ×2 dégâts sur champ & Boss), **Puissance Critique** (×2,0 → ×3,5 en 10 niveaux, 100 % Pain), et **Vitesse de Meule** (×1,0 → ×2,6 en 8 niveaux, 100 % Farine).
  - Sauvegarde **v215** avec migration transparente.
- **Marché — Contrats du Village** : 2 contrats actifs simultanés offrant **50 % de la valeur en Or** des récoltes livrées + **1 objet consommable Tier 1** (remplacés immédiatement après livraison, à côté de la vente directe à 100 % Or).
- **Besace consommable & 4 objets Tier 1** (façon *Obelisk Miner*) : suppression de la recharge automatique au profit d’un stock consommable **conservé au Prestige** et **cumulable en durée** :
  - **Lame Élargie** (15 s) : portée ×2,2 et dégâts de faux +50 %.
  - **Sablier Solaire** (20 s) : vitesse de pousse naturelle et arrosage ×3.
  - **Rosée d’Abondance** (25 s) : +25 % de chance de Culture Géante.
  - **Nectar Royal** (30 s) : vitesse de l’Abeille ×2 et fenêtre de Combo ×2,5 (+50 % arrosage sans Abeille).
  - Vaincre **Le Renard de Cuivre** (Boss #3) offre un pack de départ (`2× Lame Élargie` et `1× Sablier Solaire`).
- **Mode Hors Ligne** : débloqué dès l’accès à la goutte de rosée (Boss #1 — La Marmotte d’Ambre) avec un bilan à partir de **1 minute** d’absence (`OFFLINE_REPORT_MIN_SECONDS = 60`, plafonné à 8 h).
  - Empile automatiquement les **Perles de Rosée** dans la fiole jusqu’à sa capacité actuelle (1 à 5 charges via *Réserve de Rosée*).
  - Simule l’**Abeille Butineuse** hors ligne (arrosage, récoltes Blé/Pommes, XP, montée de niveaux et progression des vagues) et fait mûrir les cultures naturellement.
  - Nouvelle modale récapitulative **Mode Hors Ligne** (`OfflineModal.tsx`) avec récolte directe de la Rosée empilée ou retour au champ, et raccourcis de simulation hors ligne dans les outils Dev.
- **Export & import de sauvegarde** dans les Options, et copie de secours automatique : une sauvegarde illisible ou issue d’une autre version n’est plus écrasée sans recours.

### Modifié
- **Haut du champ** : seules les cultures de la vague en cours sont affichées. Les menus montrent toutes les ressources.
- **Les parties en cours sont remises à zéro** : les sauvegardes des versions précédentes ne sont plus lues. Une copie de l’ancienne reste téléchargeable dans les Options.
- **Nettoyage complet du champ** : les cases récoltées restent fauchées (`stubble`) tant que toutes les cases débloquées du champ n’ont pas été récoltées ; dès que la dernière tombe, tout le champ se replante d’un coup (empêche le camping sur une seule case).
- **Équilibrage & réétalement V.1–V.10** : Boss #2 (Sanglier-Braise), Boss #3 (Renard de Cuivre) et Boss #4 (Corbeau Doré / Marché) réétalés sur V.6 / V.7 / V.8 ; *Lame Dorée* abaissée à Niv. 15 et *Récolte du Verger* à Niv. 20 (avec libellés explicites `Dégâts +…%` / `Récolte +…%`), coûts des cases supplémentaires (`extra_plot`) ramenés à `[4, 12, 32, 85]` Ambre, `prestige_damage` monté à +20 %/niv, `shop_damage` ajusté à +20 %/niv, et quotas/PV V.5–V.10 lissés.
- **Sauvegarde v214** : migration transparente de `itemCharges` vers `itemStock` et initialisation des 2 Contrats du Marché.
- **Moulin en pause au Prestige** : la Meule et le Four s’arrêtent à chaque Prestige pour laisser le Blé à l’Établi ; c’est au joueur de les relancer. La confirmation de Prestige indique aussi la perte de la Farine et du Pain.
- **Changement de vague** : le champ repart de jeunes pousses quand on change de vague à la main, au lieu d’être déjà poussé de 20 à 75 %. L’avance automatique garde sa pousse d’avance.
- **Le Moulin ne démarre plus tout seul** après la victoire contre le Rat-Roi : c’est au joueur de lancer la Meule.
- **Commandes du Moulin et de la Ruche plus claires** : l’état (« En marche », « Attend : 3/20 Blé », « À l’arrêt ») est affiché à part, et le bouton annonce l’action (« Démarrer » / « Arrêter », « Envoyer » / « Rappeler »).
- **Boss — code couleur** : le bouton du Boss et le DPS affiché avant le combat passent au vert (à ta portée), à l’orange (serré, il faut faucher vite) ou au rouge (trop fort). La pastille verte ne s’allume plus tant que tes dégâts ne suffisent pas, et le DPS est comparé au DPS nécessaire.
- **Champ épuré** : la barre d’objets ne montre que les objets possédés, et l’avance des vagues est un interrupteur à deux icônes (boucle = rester, double chevron = avancer).
- **Textes et icônes plus clairs** : vocabulaire en français (Améliorations, cycle en cours, remis à zéro), aide signalée par « ? », Options reformulées, dessin du Moulin sans titres superposés, icônes dédiées dans la Ruche.
- **Menu verrouillé** : chaque écran verrouillé garde son nom et porte la tête du Boss à vaincre, au lieu de « Boss 1 » et d’un cadenas. Même principe pour la fiole de Rosée.
- **Menus refaits** : le hub prend une couleur et une matière par lieu (bois, ambre, rosée, miel, pierre), et sa grille est prête à accueillir de nouveaux écrans. Établi, Prestige, Boutique et Ruche ont leur scène animée, comme le Moulin.
- **Ressources visibles dans les menus** : l’en-tête affiche ce que l’écran dépense ou produit. Le bouton « Ferme » du bas remplace la croix en double.
- **Le vert veut dire « achetable »** dans les menus : l’onglet ouvert, le retour à la ferme et les commandes de marche ont leurs propres couleurs.
- **Achats plus vivants** : le coût s’échappe du compteur et la stat bondit à chaque niveau, y compris en achat maintenu. Un bouton trop cher se remplit selon tes ressources, tremble et sonne si on le touche.
- **Cérémonie de Prestige** : le menu se ferme et l’Ambre gagné éclate sur le champ.
- **Style pixel art jusqu’aux détails** : titres en lettres pixel et icônes redessinées sur grille, à la place des icônes lisses.
- **Chance de Papillon à améliorer** : jusqu’à 3 % avec l’Établi (Niv. 10, remise à zéro au Prestige), puis 5 % avec le Palier 2 du Prestige (à venir). Les Papillons apparaissent aussi sur la dernière vague.
- **Papillons gardés hors ligne** : ceux que l’Abeille libère en ton absence t’attendent sur le champ, tous en même temps, jusqu’à ce que tu les attrapes. Un seul au départ, jusqu’à 5 avec l’« Abri à Papillons » du Moulin (Pain).
- **Statistiques détaillées** : un onglet par système (Faux, Arrosage, Récolte, Cultures géantes, Vague, Papillons, Abeille, Rosée, Prestige, Moulin, Bilan). Un appui sur une ligne explique la valeur, d’où elle vient et son maximum ; les bonus d’objets en cours ressortent en couleur.
- **Compteurs à vie** : géantes fauchées, critiques, Papillons vus et attrapés, objets utilisés, temps de jeu et hors ligne.
- **Fiole de Rosée** : sur le champ elle sert à récolter ; dans les menus et l’arène, le bouton ouvre toujours la Boutique, où l’on peut aussi récolter.
- **Vibrations** : réglage séparé des animations (affiché si l’appareil sait vibrer).
- Sons discrets pour la navigation et les interrupteurs ; l’option « Animations réduites » s’applique à toutes les animations des menus.

### Corrigé
- **Achat accidentel** : faire défiler une liste avec le doigt posé sur un bouton n’achète plus rien. L’achat part au relâchement, et le maintien achète toujours en série.
- **Mode Hors Ligne avec Abeille + Moulin** : les absences de plus de 30 minutes ne font plus passer le Blé en négatif et ne sous-estiment plus les récoltes. Les 8 h sont désormais simulées seconde par seconde, à l’identique du jeu en direct.
- **Objets actifs hors ligne** : un objet qui se termine pendant l’absence agit désormais jusqu’à sa fin, au lieu d’être consommé sans effet.
- **Absences de moins d’une minute** : elles comptent aussi (pousse, Abeille, Moulin, Rosée), sans afficher de bilan.
- **Ouverture hors connexion** : le jeu se lance sans réseau dès la première visite (le Service Worker précharge désormais le JS et le CSS).
- Son d’achat joué une seule fois à l’Établi et à la Boutique, champ non redessiné sous les menus et l’arène (batterie), et écran du Marché annoncé en Zone 2 au lieu du Boss #4.
- **Bilan hors ligne** : le Blé moulu par le Moulin est affiché en rouge à côté du Blé récolté, au lieu de disparaître du bilan.
- La bulle d’aide du début ne passe plus sous la fiole de Rosée.
- **Petits écrans** : les onglets de Boss tiennent tous à l’écran (seul le Boss choisi affiche son nom) et le combo passe à côté de la jauge d’XP pour ne plus déborder.
- L’accent de « Éclaboussure » n’est plus coupé dans la liste des améliorations.

---

## [0.2.0] - 2026-12-26

### Ajouté
- **Documentation complète** : `README.md`, `docs/ARCHITECTURE.md` (avec diagrammes de couches et DAG moteur L0 → L6), `CHANGELOG.md`, et JSDoc sur les modules clés.
- **Guides IA unifiés & optimisés en tokens** : `AGENTS.md` (source de vérité unique), `CLAUDE.md` et `GEMINI.md` alignés pour faire travailler Claude et Gemini comme un seul développeur.
- **Versioning applicatif** : injection automatique de `__APP_VERSION__` depuis `package.json`, affichage discret dans l’écran Options (`v0.2.0 • Sauvegarde v11`) et clé de cache Service Worker versionnée (`epi-ambre-v0.2.0`).
- **Tests unitaires** : couverture de `formatDecimal` et test de non-régression pour le calcul d’Ambre hors-ligne lorsque les probabilités Géante + Dorée dépassent 100 %.

### Modifié
- **Architecture moteur (`src/engine/`)** :
  - Découpage de `config.ts` (1 935 → 8 lignes) en 9 modules domaines sous `src/engine/config/` et refactorisation déclarative de `getWaveStats` (`BIOME_WAVE_CURVES`).
  - Découpage de `simulation.ts` (3 345 → 67 lignes) en 13 modules en DAG strict L0 → L6 sous `src/engine/simulation/` (0 cycle).
  - Typage strict : `CostItem` converti en union discriminée, garde de type `isCropId`, types canoniques `MenuScreenId` et `MenuIconId` dans `types.ts`.
  - Décomposition de `save.ts` avec validation et bornage défensif de l’ensemble des 6 cartes d’améliorations.
- **Architecture Canvas (`src/canvas/`)** :
  - Unification de `PixelPainter` (`src/canvas/pixelPainter.ts`) et suppression du doublon `IconPainter`.
  - Découpage de `FarmRenderer.ts` (2 156 → 182 lignes) en 9 modules sous `src/canvas/farm/`, avec cache offscreen du décor statique (terrain et palissade) et plafonds sur tous les pools VFX.
  - Découpage de `sprites.ts` (`src/canvas/sprites/*`) et `menuIcons.ts` (`src/canvas/icons/*`) avec mémoïsation par fonction de dessin (`WeakMap`) et suppression du cycle d’import avec `MenuOverlay.tsx`.
- **Architecture UI (`src/ui/`)** :
  - Extraction des primitives partagées dans `src/ui/shared/` (`UpgradeStrip`, `CostItemList`, `resourceMeta`, `SubTabBar`, `SectionDivider`, `StickyActionBar`, `ConfirmActionPanel`, `ProgressBar`, `useBuyPop`).
  - Factorisation de `src/App.tsx` (865 → 272 lignes) via `src/ui/hooks/*`, `menuBadges.ts` et `MenuScreenRouter.tsx`, et simplification de la navigation `TopHud`.
  - Découpage des écrans longs (`MenuOverlay`, `MillTab`, `MarketTab`, `ObeliskScreen`, `SeasonsScreen`, `HeritageTab`) en sous-vues focalisées.

### Corrigé
- **Moteur hors-ligne** : prise en compte de `special_resonance` (`getGoldenMultiplier` / `getGiantMultiplier`) et correction du calcul de probabilité combinée d’Ambre Solaire évitant les termes négatifs.
- **Herbier** : alignement de `recordLifetimeResource` avec `isHerbariumUnlocked` (Obélisque 7) et unification des bonus de vitesse Moulin (`CARD_MILL_SPEED_BONUSES`) entre moteur et UI.
- **Cohérence UI ↔ Moteur** : unification du bonus Rosée via `getDewYieldBonus` (`TopHud`, `FarmCanvas`, `OfflineModal`), affichage exact de `Tranchant d’Ambre` (`+6% / +5%`) et condition d’état vide complète dans `OfflineModal`.
- **Obélisque** : correction du remontage SVG à chaque coup (`key={shakeTick}`) qui bloquait l’échelle visuelle, et nettoyage des timers au démontage.
- **Canvas, Audio & PWA** : application du multiplicateur de cooldown du Papillon Doré après capture, spawn de particules indépendant du framerate, normalisation des secousses, throttling audio/haptique anti-saturation et déconnexion des nœuds Web Audio, correction du Service Worker (`response.ok`, stale-while-revalidate effectif, `event.waitUntil`) et `purpose: "any"` dans `manifest.webmanifest`.

### Supprimé
- Code mort : `getCurrentWaveNumber`, `getActiveFieldId`, `PixelPainter.stampGrid`, champs de configuration obsolètes (`CropConfig.baseGrowthSeconds/baseHp/baseYield`, `SEASONS.meadowTint`, `CalendarSeasonConfig.unlockAscension`, `FieldConfig.subtitle`, `FairConfig.subtitle`), paramètres inutilisés, classe `.tabular-nums` redondante avec Tailwind v4 et `export default App` inutilisé.

---

## [0.1.0] - 2026-12-26

### Ajouté
- Version jouable complète de **L’Épi d’Ambre** : grille 4×4 interactive, 100 vagues / 6 biomes, Établi, Atelier & Moulin, Marché dynamique & Contrats, 10 Obélisques, 5 Foires & 4 Compagnons, Boutique d’Ambre, Ascension & Almanach, Cycle des 4 Saisons & Nouvelle Année, Herbier, audio Web Audio, haptique mobile, onboarding en 4 étapes, raccourcis clavier desktop, simulation hors-ligne et PWA.
