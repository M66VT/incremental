# Changelog

Toutes les évolutions notables de **L’Épi d’Ambre (`mill-harvest`)** sont consignées dans ce fichier.

Le format suit [Keep a Changelog 1.1.0](https://keepachangelog.com/fr/1.1.0/) et le projet adhère au [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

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
