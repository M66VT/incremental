# Architecture technique — L’Épi d’Ambre (V2)

La carte des fichiers est tenue à jour dans [`AGENTS.md`](../AGENTS.md) (§3). Ce document explique comment les pièces fonctionnent ensemble.

## 1. Couches

```mermaid
flowchart TD
  UI["src/ui & src/App.tsx (React)"] --> Engine["src/engine (moteur pur)"]
  UI --> Canvas["src/canvas (Canvas 2D)"]
  UI --> Audio["src/audio"]
  Canvas --> Engine
```

- `src/engine/` n’importe ni React, ni l’UI, ni le canvas, ni l’audio. Seul `save.ts` accède à `localStorage`.
- Les formules vivent dans le moteur ; l’UI les lit via des sélecteurs.
- `src/engine/simulation.ts` ré-exporte l’API publique des modules de `src/engine/simulation/`, qui dépendent les uns des autres sans cycle :

```mermaid
flowchart LR
  A["unlocks"] --> B["items · bench · mill · pearls · state"] --> C["bees · market"] --> D["stats"] --> H["prestige"] --> E["field · bosses"] --> F["tick"] --> G["offline"]
```

## 2. Boucle de jeu

`GameState` est un objet unique, modifié sur place et conservé dans une ref par `App.tsx`.

1. `FieldCanvas` lance une boucle `requestAnimationFrame`. Chaque image avance la simulation (`stepSimulation`) par pas de 50 ms maximum.
2. Le moteur pousse des `FieldEvent` ; `FieldCanvas` les transforme en sons, vibrations et effets visuels.
3. React est resynchronisé environ 7 fois par seconde, et aussitôt après une action du joueur.
4. Sous un menu ou l’arène de boss, la simulation continue mais le champ n’est plus dessiné.

`BossOverlay` possède sa propre boucle pendant un combat. Les règles du combat (points faibles, zones, garde, Rupture, étoiles) sont dans `src/engine/bossFight/`, pur lui aussi : l’arène lui passe la position du pouce et transforme ses `BossFightEvent` en sons, vibrations et effets. Le combat attend quand une fenêtre couvre l’arène. `bossFight/lessons.ts` décide du ralenti et de la mécanique à montrer ; `canvas/boss/{camera,lessons}.ts` s’occupent du zoom et des dessins.

## 3. Mode hors ligne

`simulateOfflineProgress` s’applique au chargement ou au retour sur l’onglet, dans la limite de 8 h (12 h avec les Provisions du Moulin) (débloqué par le Boss #1). En dessous de 60 s d’absence, le temps compte aussi, mais sans récapitulatif.

Chaque seconde est simulée avec les mêmes fonctions que le jeu en direct, avec ou sans Abeille, et les objets actifs agissent jusqu’à leur fin.

- Ne pas extrapoler à partir d’un échantillon : la consommation du Moulin et la durée des objets faussent le résultat. `offline.test.ts` vérifie l’égalité avec le direct.
- Sans Abeille, rien n’est fauché : les cultures en place mûrissent et le Moulin tourne.

## 4. Prestige

`performPrestige` remet à zéro le cycle : vague, niveau, récoltes et Établi, moins les niveaux retenus par la Mémoire des outils. Tout le reste demeure : Boss et étoiles, cases, parcelles dorées, Abeilles, Moulin avec ses produits et ses postes en marche, Or, Perles et objets.

L’Ambre gagné nourrit aussi l’Aura (`getGlowMultipliers(totalAmber)`), même une fois dépensé. Jusqu’à `bestWave - RUSH_MARGIN`, une vague se franchit en un seul nettoyage du champ (`isRushWave`) et la suivante arrive mûre.

L’Ambre mûrit : les vagues jamais récompensées (au-delà de `harvestedDepth`) paient tout de suite, les autres redonnent leur Ambre au fil du temps réel (`ripenSeconds`, `getAmberRipeness`), absences comprises.

Le Moulin est à l’arrêt quand on le débloque : c’est toujours le joueur qui démarre un poste la première fois.

## 5. Sauvegarde

- Clé `epi_ambre_v2_save`, écrite toutes les 3 s, à la mise en arrière-plan et après chaque achat.
- `deserializeState` n’accepte que la version actuelle, et borne chaque champ.
- Une sauvegarde illisible est copiée dans `epi_ambre_v2_save_backup` avant qu’une nouvelle partie ne la remplace. Les Options permettent de la télécharger, ainsi que d’exporter ou d’importer une partie.

## 6. PWA

`public/sw.js` sert le HTML réseau d’abord et les fichiers statiques depuis le cache. Au build, le plugin `sw-precache` (`vite.config.ts`) y inscrit les noms des fichiers JS et CSS et un nom de cache propre à chaque déploiement.

## 7. Ajouter une amélioration

1. Ajouter l’ID dans `types.ts`, puis la config et la liste `*_ORDER` dans le module concerné de `config/`.
2. L’initialiser à `0` dans `createInitialState` (`simulation/state.ts` ; `save.ts` la validera automatiquement).
3. Appliquer l’effet dans le module concerné de `simulation/` (souvent `stats.ts`), avec un sélecteur pour l’UI.
4. Dessiner l’icône dans `canvas/icons/`, la déclarer dans `menuIcons.ts` et la ligne dans l’écran concerné avec `UpgradeRow`.
5. Ajouter un test.
