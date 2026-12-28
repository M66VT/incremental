# Mill Harvest (L’Épi d’Ambre) — Plan Technique & Roadmap Game Design

Ce document suit les améliorations réalisées, l’architecture en place et les prochaines évolutions Game Design / Qualité.


> **Note :** ce document date de la V1. Il cite des systèmes et des fichiers absents de la V2 (Obélisques, Saisons, Herbier…) et reste utile comme réserve d’idées. L’état réel du code est décrit dans `AGENTS.md`.

---

## 1. Correctifs & améliorations livrés

- **UI & Ergonomie** :
  - Correction de la collision visuelle en bas à gauche entre le bouton `Zone de clic` et les pilules terrain/palier/élan (`WaveRail.tsx` / `FarmCanvas.tsx`).
  - Unification des formules affichées (Rosée, Herbier, Tranchant d’Ambre, bonus annuel) sur une source de vérité moteur unique.
  - Correction du pulse SVG de l’Obélisque et nettoyage des timers au démontage.
  - Guide d’onboarding doux en 4 étapes (`OnboardingGuide.tsx`) + raccourcis clavier desktop (`useGameKeyboardShortcuts.ts`).
  - Factorisation UI complète via `src/ui/shared/` (`UpgradeStrip`, `SubTabBar`, `CostItemList`, `StickyActionBar`, `ConfirmActionPanel`, `ProgressBar`, `useBuyPop`) et découpage de `App.tsx`, `MenuOverlay.tsx` et des écrans d’onglets les plus longs.
- **Équilibrage & Moteur** :
  - Découpage complet de `src/engine/` en modules domaines sans dépendance circulaire (`config/*`, `simulation/*` DAG strict L0 → L6, `save.ts` décomposé avec validation/clamping de toutes les cartes d’améliorations).
  - Typage fort (`CostItem` union discriminée, garde de type `isCropId`, `MenuScreenId` canonique).
  - Garde-fou sur `Maîtrise Temps` (`calendar_mastery`) et fiabilisation de `simulateOffline` (résonance spéciale, probabilités d’Ambre combinées, pipeline abeilles → moulin `autoLoop`).
- **Rendu Canvas, Audio & PWA** :
  - Unification de `PixelPainter`, suppression du code mort et découpage de `FarmRenderer` en couches (`src/canvas/farm/*`), `sprites/*` et `icons/*`.
  - Cache offscreen pour le décor statique (terrain & palissade) + plafonds sur tous les pools VFX.
  - Throttling audio/haptique anti-saturation et Service Worker stale-while-revalidate robuste (`public/sw.js`).
- **Documentation & Workflow** :
  - Ajout de `README.md`, `docs/ARCHITECTURE.md`, `CHANGELOG.md`, versioning SemVer et guide unifié multi-IA (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`).

---

## 2. Prochaines pistes techniques

- **Séparation Papillon Doré** : migrer l’état du Papillon Doré depuis `FarmLandmarks` vers `CurrentRunState` pour le rendre déterministe, testable et préservé entre rechargements.
- **Store UI réactif ciblé** : envisager un wrapper `useSyncExternalStore` si la complexité UI grandit encore, afin de limiter les re-renders au strict nécessaire.
- **Tests E2E / Canvas** : ajouter un smoke test Playwright sur les parcours critiques (onboarding, récolte, moulin, ascension, sauvegarde).

---

## 3. Pistes Game Design à explorer

- **Synergies saisonnières plus marquées** :
  - Ajouter un **objectif de saison** optionnel (ex. *« Récolter 25 plantes géantes en Été »*, *« Moudre 40 fournées en Automne »*) donnant un bonus d’Ambre ✦ ou de Graines pour encourager à adapter son style de jeu.
- **Événements courts actifs** :
  - *Pluie d’Étoiles* (crépuscule / nuit étoilée) ou *Essaim Doré* : mini-fenêtres de 30 s récompensant les sessions actives courtes sans pénaliser le jeu idle.
- **Collection & Complétion** :
  - Mode « Découverte » de l’Herbier plus tôt (dès V.25) pour offrir un fil rouge collectionnable dès le mid-game.
  - Page de **Statistiques & Records** (meilleur temps vers V.50, total Contrats Dorés, nombre de Saisons Radieuses).
- **Audio & Ambiance** :
  - Mode *« Ambiance douce »* optionnel (vent léger / pluie synthétisée Web Audio) avec contrôle de volume séparé des SFX.
- **Confort mobile & accessibilité** :
  - Audit lecteur d’écran / contraste sur les thèmes `parchment`, `oak` et `starlight`.
  - Rappel discret d’export JSON périodique pour les joueurs en navigation privée.

---

## 4. Checklist Qualité & Release

- [x] `tsc -b && vite build` sans erreur ni warning de taille de chunk.
- [x] Tests unitaires moteur, équilibrage, formatage et migrations de sauvegarde (`vitest run`).
- [x] Historique Git propre par fonctionnalité + versioning SemVer + `CHANGELOG.md`.
- [ ] Vérifier manuellement sur mobile réel (iOS Safari + Android Chrome) l’installation PWA, les safe areas et le swipe sur la grille.
