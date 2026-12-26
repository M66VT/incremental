# Mill Harvest — Plan Technique & Roadmap Game Design

Ce document suit les améliorations réalisées, le plan de découpage architectural et les prochaines évolutions Game Design / Qualité.

---

## 1. Correctifs & améliorations déjà livrés

- **UI & Ergonomie** :
  - Correction de la collision visuelle en bas à gauche entre le bouton `Zone de clic` et les pilules terrain/palier/élan (`WaveRail.tsx` / `FarmCanvas.tsx`).
  - Correction de la documentation en jeu du bonus annuel (`+4 %` au lieu de `+10 %` dans `SeasonsScreen.tsx`).
  - Masquage des boutons de debug *Test hors-ligne* derrière `import.meta.env.DEV` (`SettingsScreen.tsx`).
  - Ajout d'un **guide d'onboarding doux en 4 étapes** (`OnboardingGuide.tsx`), auto-masqué après les premiers jalons ou via un clic.
  - Ajout de **raccourcis clavier desktop** (`↑`/`↓`, `1`/`2`, `M`, `Échap`, `A`, `Z`) documentés dans les réglages.
- **Équilibrage & Moteur** :
  - Garde-fou sur `Maîtrise Temps` (`calendar_mastery`) : impossible d'enchaîner *Hiver → Hiver*, et la Nouvelle Année (Solstice) requiert bien un cycle complet de **4 saisons** (`seasonsCompletedThisYear`).
  - Amélioration de `simulateOffline` : les récoltes d'abeilles alimentent désormais les créneaux du Moulin en `autoLoop`, avec prise en compte de la Bruine Auto (`auto_sprinkler`) et de la repousse printanière.
  - Extension de `formatNumber` jusqu'aux très grands nombres (`Qa`, `Qi`, `Sx`, `Sp`, `Oc` + notation scientifique).
  - Nettoyage de types obsolètes (`menuLayout`, `'sprinkler'` dans `HelperState`).
- **Performance & PWA** :
  - Chargement paresseux (`React.lazy` + `Suspense`) des 11 écrans du menu + découpage `manualChunks` dans `vite.config.ts`.
  - Découplage simulation 10 Hz / rafraîchissement React passif 5 Hz (les actions joueur restent synchronisées instantanément).
  - Service Worker hors-ligne (`public/sw.js`) + icônes PNG `180×180`, `192×192`, `512×512`.

---

## 2. Plan de refactoring architectural (prochaine étape)

Les fichiers cœur ont atteint une taille importante (`simulation.ts` ~2 900 l., `config.ts` ~1 700 l., `FarmRenderer.ts` ~1 700 l.). Plan de découpage progressif **sans casser les imports existants** (via ré-exports depuis `simulation.ts` et `config.ts`) :

1. **Découpage de `src/engine/` par domaine** :
   - `engine/stats.ts` : multiplicateurs dérivés (`getScythePower`, `getYieldMultiplier`, `getCritChance`, `getSeasonModifiers`, `getAscensionRankBonuses`).
   - `engine/waves.ts` : gestion des vagues, paliers, quotas, zones de clic et `interactTile`.
   - `engine/mill.ts` : file d'attente Moulin, `tickMill`, Atelier permanent (`workshopLevels`).
   - `engine/market.ts` : rotation des cours, génération/livraison des contrats et contrats dorés.
   - `engine/prestige.ts` : Ascension, Rangs, cycle des 4 Saisons, Nouvelle Année et Almanach.
   - `engine/offline.ts` : `simulateOffline` dédié + simulateur d'équilibrage.
2. **Séparation Rendu / Logique dans `src/canvas/`** :
   - Extraire le cycle de vie du **Papillon Doré** vers `CurrentRunState` (au lieu d'un état privé dans `FarmRenderer.ts`) pour qu'il soit testable et préservé entre les rechargements.
   - Découper `FarmRenderer.ts` en couches (`renderEnvironment.ts`, `renderGrid.ts`, `renderEffects.ts`).
3. **Store UI réactif ciblé** :
   - Introduire un léger wrapper `useSyncExternalStore` pour que seul le composant abonné (HUD, WaveRail, écran actif) re-rende quand ses valeurs changent.

---

## 3. Pistes Game Design à explorer

- **Synergies saisonnières plus marquées** :
  - Ajouter un **objectif de saison** optionnel (ex. *« Récolter 25 plantes géantes en Été »*, *« Moudre 40 fournées en Automne »*) donnant un petit bonus d'Ambre ✦ ou de Graines pour encourager à adapter son style de jeu à chaque saison.
- **Événements courts actifs** :
  - *Pluie d'Étoiles* (crépuscule / nuit étoilée) ou *Essaim Doré* : mini-fenêtres de 30s déclenchables ou rares qui récompensent les sessions actives courtes sans pénaliser le jeu idle.
- **Collection & Complétion** :
  - Rendre l'Herbier visible plus tôt en aperçu (ex. dès V.25 en mode « Découverte » sans activer les gros multiplicateurs avant V.75, ou en débloquant d'abord uniquement les cartes de Blé/Pommes) pour offrir un fil rouge collectionnable dès le mid-game.
  - Ajouter une page de **Statistiques de Saison / Records** (meilleur temps vers V.50, total Contrats Dorés, nombre de Saisons Radieuses) dans l'Almanach ou les Options.
- **Audio & Ambiance** :
  - Ajouter un mode *« Ambiance douce »* optionnel (vent léger / pluie synthétisée Web Audio très discrète selon la météo) avec contrôle de volume séparé des SFX.
- **Confort mobile & accessibilité** :
  - Contrôler le texte dynamique et l'accessibilité clavier/lecteur d'écran sur les boutons de menu.
  - Ajouter un rappel discret de sauvegarde/export JSON périodique pour les joueurs sur navigateur privé.

---

## 4. Checklist Qualité & Release

- [x] `tsc -b && vite build` sans erreur ni warning de taille de chunk.
- [x] Tests unitaires moteur, équilibrage, formatage et migrations de sauvegarde (`vitest run`).
- [ ] Créer des commits Git propres par thématique pour sécuriser l'historique.
- [ ] Vérifier manuellement sur mobile réel (iOS Safari + Android Chrome) l'installation PWA, les safe areas et le swipe sur la grille.
