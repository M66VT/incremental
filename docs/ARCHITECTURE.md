# Architecture technique — L’Épi d’Ambre

Ce document décrit la structure interne du projet, les frontières entre couches, les invariants critiques et la marche à suivre pour faire évoluer le jeu proprement.

---

## 1. Vue d’ensemble des couches

Le code source (`src/`) suit une séparation stricte en 4 couches à sens unique :

```mermaid
flowchart TD
  UI["src/ui/ & src/App.tsx (React 19, Tailwind 4)"]
  Canvas["src/canvas/ (Canvas 2D procédural)"]
  Audio["src/audio/ (Web Audio & Haptics)"]
  Engine["src/engine/ (Moteur pur — 0 import React/DOM)"]

  UI --> Engine
  UI --> Canvas
  UI --> Audio
  Canvas --> Engine
```

**Invariants fondamentaux :**
- `src/engine/` ne doit **jamais** importer React, `window`, `document` ou un module de `src/ui/`, `src/canvas/` ou `src/audio/` (sauf `localStorage` isolé dans `save.ts`).
- Les formules de jeu (bonus de Rosée, vitesses d’Herbier, multiplicateurs de Faux/Moulin, courbes de vagues) ont une **source de vérité unique** dans `src/engine/config/` et `src/engine/simulation/`. L’UI ne doit jamais dupliquer de constantes numériques.
- Les barrels `src/engine/config.ts` et `src/engine/simulation.ts` ré-exportent l’API publique de chaque sous-module afin de découpler les consommateurs de l’organisation interne.

---

## 2. Architecture du moteur (`src/engine/`)

### 2.1 Configuration (`src/engine/config/`)

Modules purement déclaratifs, sans dépendance circulaire :

| Module | Rôle |
|---|---|
| `constants.ts` | Constantes scalaires (`SAVE_VERSION`, `GRID_SIZE`, `MAX_WAVE`, `DEW_BASE_YIELD_BONUS`, `TOOL_ORDER`, tables `CARD_*`, `SEASONS`, `WEATHERS`). |
| `costCurves.ts` | Générateurs de coûts (`genLinearCropCosts`, `genExpInts`, `genBenchCosts`, `genWorkshopGoodsCosts`) — internes à `config/`. |
| `obelisk.ts` | Définition des 10 paliers de boss `OBELISK_TIERS`. |
| `seasons.ts` | `ASCENSION_RANKS`, `CALENDAR_SEASONS` (4 saisons) et `YEAR_UPGRADES`. |
| `waves.ts` | `WAVE_MILESTONES`, `FIELDS` et `getWaveStats(wave, eternalSapUnlocked)` basé sur la table déclarative `BIOME_WAVE_CURVES`. |
| `resources.ts` | `CROPS`, `GOODS`, `FAIRS`, `COMPANIONS`, `TOOLS`. |
| `upgradesRun.ts` | `BENCH_UPGRADES` (saisonniers) et `CONTRACT_UPGRADES`. |
| `upgradesWorkshop.ts` | `WORKSHOP_UPGRADES` (Atelier permanent du Moulin). |
| `upgradesMeta.ts` | `AMBER_UPGRADES` (Boutique d’Ambre) et `ALMANAC_UPGRADES` (Ascension). |

### 2.2 Simulation (`src/engine/simulation/`) — DAG strict L0 → L6

Toutes les dépendances entre modules de simulation sont **strictement acycliques** :

```mermaid
flowchart TD
  L0["L0: resources.ts (ressources, coûts, XP, cartes)"]
  L1["L1: modifiers.ts (météo, obélisque, rangs, saisons, unlocks)"]
  L2["L2: stats.ts (faux, rendement, vitesse, chances, abeilles, zone)"]
  L3["L3: market.ts (cours, contrats, vente)"]
  L4["L4: state.ts (fabriques de tuiles, run, GameState)"]
  L5a["L5a: waves.ts (croissance, récolte, vagues, abeilles)"]
  L5b["L5b: tools.ts (outils actifs, dons du vent, papillon)"]
  L5c["L5c: mill.ts (file moulin, autoLoop, foires)"]
  L5d["L5d: obelisk.ts (combat de boss obélisque)"]
  L5e["L5e: upgrades.ts (achats établi/atelier/année/almanach/ambre)"]
  L5f["L5f: prestige.ts (ascension & nouvelle année)"]
  L6a["L6a: tick.ts (stepSimulation)"]
  L6b["L6b: offline.ts (simulateOffline)"]

  L0 --> L1 --> L2 --> L3 --> L4
  L4 --> L5a & L5e & L5f
  L2 --> L5b & L5c & L5d
  L5a --> L5b
  L5a & L5b & L5c & L5d & L5e --> L6a
  L5a & L5b & L5c --> L6b
```

### 2.3 Modèle d’état & Boucle de jeu

`GameState` (défini dans `src/engine/types.ts`) sépare clairement :
- `currentRun` (`CurrentRunState`) : état réinitialisé lors d’une Ascension (pièces, cultures, produits, tuiles, vague active, niveaux d’Établi, marché, combat d’Obélisque, élan, rosée).
- `allRun` (`AllRunState`) : progression permanente (niveau joueur, niveau d’Obélisque, Atelier, Foires, Compagnons, Ambre Solaire, Graines d’Ascension, Almanach, Saisons/Années, statistiques à vie et Herbier).
- `settings` (`SettingsState`) : préférences utilisateur (mouvement réduit, son, thème, mode de zone de clic, onboarding).

**Cadences d’exécution** (`src/ui/hooks/useSimulationLoop.ts` + `src/ui/FarmCanvas.tsx`) :
- **Simulation moteur** : `10 Hz` (pas de `100 ms`), mutation directe sur `stateRef.current` + accumulation d’événements dans `pendingEventsRef`.
- **Synchronisation React passive** : `5 Hz` (`200 ms`) pour le HUD/menus ; les actions joueur (`mutate`) synchronisent immédiatement.
- **Rendu Canvas** : `requestAnimationFrame` (~60 fps), consomme `pendingEventsRef` à chaque frame sans déclencher de re-render React.
- **Sauvegarde** : auto-save toutes les 10 s + sur `visibilitychange` / `beforeunload` + après les achats majeurs.

### 2.4 Sauvegarde & Migrations (`src/engine/save.ts`)

- Clé courante : `mill_harvest_save_v11` (`SAVE_VERSION = 11`), avec fallback de lecture sur les clés historiques `v10` → `v4`.
- `deserializeState` délègue à 4 helpers dédiés :
  1. `migrateLegacyWorkshop` : migre les anciens identifiants d’Atelier (`v4`–`v7`).
  2. `inferPlayerProgression` : infère `playerLevel`, `obeliskLevel`, `seasonsCompletedThisYear` et `yearRings` pour les sauvegardes antérieures.
  3. `sanitizeUpgradeLevels` : borne **chaque** dictionnaire d’améliorations (Établi, Atelier, Contrats, Année, Almanach, Ambre) dans `[0, maxLevel]` avec protection `Number.isFinite`.
  4. `sanitizeSettings` : valide et normalise les préférences et le thème.

---

## 3. Rendu Canvas & Audio (`src/canvas/`, `src/audio/`)

### 3.1 `PixelPainter` unifié (`src/canvas/pixelPainter.ts`)

Un seul outil de dessin pixel-art (`px`, `rect`, `ellipse`, `line`, `outline`, `toDataUrl`) sert à la fois :
- aux **sprites** de la ferme (`src/canvas/sprites/{crops,creatures,landmarks}.ts`, mis en cache par `SpriteId`),
- aux **icônes de menu et d’améliorations** (`src/canvas/icons/{hubIcons,benchIcons,workshopIcons}.ts`, mémoïsées par fonction de dessin via `WeakMap` afin de n’encoder en PNG qu’une seule fois les icônes partagées).

### 3.2 Pipeline `FarmRenderer` (`src/canvas/FarmRenderer.ts` + `src/canvas/farm/`)

`FarmRenderer` orchestre les couches suivantes à chaque frame :
1. **Layout & hit-test** (`layout.ts`) : calcule la géométrie responsive de la grille 4×4 et les hitboxes des monuments.
2. **Décor statique caché** (`backdrop.ts`) : pré-rend le ciel/montagnes/collines/prairie/chemin et la palissade sur des canvas offscreen invalidés uniquement si `(width, height, seasonId)` change.
3. **Monuments & créatures** (`landmarks.ts`) : Arbre-Mère (+ Chouette), Moulin (+ ailes animées, Renard), Chien de Berger, Papillon Doré.
4. **Grille de parcelles & abeilles** (`plotGrid.ts`) : 16 cases, barres de croissance/PV, badges spéciaux, indice d’onboarding et abeilles.
5. **Atmosphère** (`atmosphere.ts`) : météo (rayons, bruine, pollen), particules des 4 saisons, lucioles.
6. **VFX & textes flottants** (`effects.ts`) : pools bornés (`MAX_PARTICLES = 220`, `MAX_RINGS = 28`, `MAX_SLASHES = 24`, `MAX_ORBS = 40`, `MAX_ARCS = 16`, `MAX_TEXTS = 36`) et jitter stable pour éviter les pics GC.

### 3.3 Audio & Haptique (`src/audio/`)

- `sfx.ts` : synthétiseur Web Audio API sans fichier externe, déconnexion automatique des nœuds (`osc.onended`), tolérance autoplay (`resume().catch`), et throttling anti-saturation sur les AoE.
- `haptics.ts` : wrapper `navigator.vibrate` avec sortie anticipée si désactivé et throttling des impulsions fortes.

---

## 4. Interface utilisateur (`src/ui/`)

- **Point d’entrée léger** : `src/App.tsx` coordonne les hooks (`src/ui/hooks/*`), le HUD (`TopHud`, `WaveRail`, `BottomDock`), le canvas (`FarmCanvas`) et la modale de menu (`MenuOverlay` + `MenuScreenRouter`).
- **Chargement paresseux** : les 12 écrans du menu (`src/ui/tabs/*`) sont chargés via `React.lazy` + `<Suspense>` dans `MenuScreenRouter.tsx`, avec découpage `manualChunks` (`vendor-react`, `vendor-icons`) dans `vite.config.ts`.
- **Primitives partagées (`src/ui/shared/`)** :
  - `UpgradeStrip` (`UpgradeStrip`, `MaxedUpgradeStrip`, `LockedTeaserStrip`) : composant unifié des rangées d’achat sur les 6 écrans d’améliorations.
  - `CostItemList` & `resourceMeta` : rendu uniforme des coûts, libellés de zones et icônes de saisons (`SeasonGlyph`).
  - `SubTabBar`, `SectionDivider`, `StickyActionBar`, `ConfirmActionPanel`, `ProgressBar`, `useBuyPop`.

---

## 5. Guide rapide d’extension

- **Ajouter une amélioration** :
  1. Ajouter son ID dans `src/engine/types.ts`.
  2. Déclarer sa config dans `src/engine/config/upgrades{Run,Workshop,Meta}.ts` (ou `seasons.ts`).
  3. Initialiser sa valeur à `0` dans `src/engine/simulation/state.ts` (la validation `save.ts` la couvrira automatiquement via les listes `*_ORDER`).
  4. Appliquer son effet dans `modifiers.ts` / `stats.ts` / le sous-système concerné.
  5. Ajouter son icône (si applicable) dans `src/canvas/icons/` et sa transition d’affichage dans l’onglet UI correspondant via `UpgradeStrip`.
  6. Ajouter un test dans `src/engine/simulation.test.ts` ou `save.test.ts`.
- **Ajouter un écran de menu** :
  1. Ajouter l’ID à `MenuScreenId` dans `src/engine/types.ts`.
  2. Ajouter son icône dans `src/canvas/icons/hubIcons.ts` et son mapping dans `src/canvas/menuIcons.ts`.
  3. Déclarer la tuile dans `src/ui/menuConfig.ts`, la condition de déblocage dans `simulation/modifiers.ts` (`isMenuUnlockMet`), le badge dans `src/ui/menuBadges.ts` et la route lazy dans `src/ui/MenuScreenRouter.tsx`.
