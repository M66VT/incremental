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
  A["unlocks"] --> B["items · bench · mill · pearls · state"] --> C["bees · market"] --> D["stats · prestige"] --> E["field · bosses"] --> F["tick"] --> G["offline"]
```

## 2. Boucle de jeu

`GameState` est un objet unique, modifié sur place et conservé dans une ref par `App.tsx`.

1. `FieldCanvas` lance une boucle `requestAnimationFrame`. Chaque image avance la simulation (`stepSimulation`) par pas de 50 ms maximum.
2. Le moteur pousse des `FieldEvent` ; `FieldCanvas` les transforme en sons, vibrations et effets visuels.
3. React est resynchronisé environ 7 fois par seconde, et aussitôt après une action du joueur.
4. Sous un menu ou l’arène de boss, la simulation continue mais le champ n’est plus dessiné.

`BossOverlay` possède sa propre boucle pendant un combat.

## 3. Mode hors ligne

`simulateOfflineProgress` s’applique au chargement ou au retour sur l’onglet, dans la limite de 8 h (12 h avec les Provisions du Moulin) (débloqué par le Boss #1). En dessous de 60 s d’absence, le temps compte aussi, mais sans récapitulatif.

Chaque seconde est simulée avec les mêmes fonctions que le jeu en direct, avec ou sans Abeille, et les objets actifs agissent jusqu’à leur fin.

- Ne pas extrapoler à partir d’un échantillon : la consommation du Moulin et les niveaux de l’Abeille faussent le résultat. `offline.test.ts` vérifie l’égalité avec le direct.
- Sans Abeille, rien n’est fauché : les cultures en place mûrissent et le Moulin tourne.

## 4. Prestige

`performPrestige` remet à zéro la run (vague, niveau, cultures, Or, Établi, produits du Moulin) et arrête le Moulin, afin que le Blé aille d’abord à l’Établi. Le Moulin est aussi à l’arrêt quand on le débloque : c’est toujours le joueur qui le démarre.

## 5. Sauvegarde

- Clé `epi_ambre_v2_save`, écrite toutes les 3 s, à la mise en arrière-plan et après chaque achat.
- `deserializeState` accepte les versions 200 et plus, et borne chaque champ.
- Une sauvegarde illisible est copiée dans `epi_ambre_v2_save_backup` avant qu’une nouvelle partie ne la remplace. Les Options permettent de la télécharger, ainsi que d’exporter ou d’importer une partie.

## 6. PWA

`public/sw.js` sert le HTML réseau d’abord et les fichiers statiques depuis le cache. Au build, le plugin `sw-precache` (`vite.config.ts`) y inscrit les noms des fichiers JS et CSS et un nom de cache propre à chaque déploiement.

## 7. Ajouter une amélioration

1. Ajouter l’ID dans `types.ts`, puis la config et la liste `*_ORDER` dans le module concerné de `config/`.
2. L’initialiser à `0` dans `createInitialState` (`simulation/state.ts` ; `save.ts` la validera automatiquement).
3. Appliquer l’effet dans le module concerné de `simulation/` (souvent `stats.ts`), avec un sélecteur pour l’UI.
4. Dessiner l’icône dans `canvas/icons/`, la déclarer dans `menuIcons.ts` et la ligne dans l’écran concerné avec `UpgradeRow`.
5. Ajouter un test.
