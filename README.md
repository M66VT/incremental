# L’Épi d’Ambre (`mill-harvest`)

Jeu incrémental de moisson **Néo-Pixel Art mobile-first** (PWA hors-ligne), développé en TypeScript, React 19, Tailwind CSS v4 et Canvas 2D procédural sans aucun asset graphique ou audio externe.

## Fonctionnalités clés

- **Grille de moisson 4×4 interactive** : arrosage, fauchage au clic/glissé, zones d’action extensibles (1 case → Croix → 3×3 → 4×4), coups critiques, critiques astraux et Faux en Chaîne.
- **100 vagues & 6 biomes** : du *Val Doré* (Épi de Soleil) au *Jardin des Constellations* (Lys Astral), avec vagues abondantes (×2) et Sanctuaire V.100 (×5).
- **Systèmes de progression croisés** :
  - **Établi** (améliorations de saison) & **Atelier permanent** du Moulin.
  - **Moulin** (7 produits transformés, files d’attente, `autoLoop`).
  - **Marché dynamique** (cours boostés en rotation, contrats normaux/dorés, livraison auto).
  - **Obélisques** (10 boss progressifs débloquant les systèmes majeurs et bonus permanents).
  - **Foires & Compagnons** (Reine des Abeilles, Chien de Berger, Renard du Moulin, Chouette de Nuit).
  - **Ambre Solaire**, **Ascension & Almanach**, **Cycle des 4 Saisons & Nouvelle Année** (Anneaux d’Année), **Herbier** (cartes de maîtrise).
- **Rendu & audio 100 % procéduraux** : sprites pixel-art générés sur canvas offscreen, synthèse audio Web Audio API, vibrations mobiles (`navigator.vibrate`), et simulation hors-ligne complète.

## Stack technique

- **Frontend** : React 19, TypeScript 5.8 (`strict: true`), Tailwind CSS 4, `lucide-react`
- **Build & Test** : Vite 6, Vitest 3
- **PWA** : Service Worker (`public/sw.js`, network-first HTML + stale-while-revalidate assets) et Web App Manifest (`public/manifest.webmanifest`)

## Démarrage rapide

```bash
npm install
npm run dev      # Serveur de développement Vite
npm test         # Suite de tests unitaires & équilibrage (Vitest)
npm run build    # Vérification TypeScript (tsc -b) + build production
npm run preview  # Prévisualisation du build production
```

## Architecture du dépôt

```text
├── docs/
│   └── ARCHITECTURE.md   # Architecture détaillée, DAG moteur, rendu & conventions
├── public/               # PWA (sw.js, manifest.webmanifest, icônes)
├── src/
│   ├── engine/           # Moteur pur (0 dépendance React/DOM)
│   │   ├── config/       # Constantes, courbes, vagues, ressources, upgrades
│   │   ├── simulation/   # Simulation découpée en DAG strict L0 → L6
│   │   ├── types.ts      # Modèle de données canonique (GameState, VisualEvent…)
│   │   ├── save.ts       # Sérialisation, migrations v4 → v11 et validation
│   │   └── format.ts     # Formatage nombres (k..Oc + sci), décimaux, durées
│   ├── canvas/           # Rendu Canvas 2D procédural
│   │   ├── farm/         # Couches de rendu (backdrop caché, landmarks, grille, VFX…)
│   │   ├── sprites/      # Sprites pixel-art (cultures, créatures, bâtiments)
│   │   ├── icons/        # Icônes pixel-art des menus et améliorations
│   │   └── pixelPainter.ts
│   ├── audio/            # Synthétiseur Web Audio (sfx.ts) & haptique (haptics.ts)
│   └── ui/               # Interface React mobile-first
│       ├── shared/       # Primitives réutilisables (UpgradeStrip, SubTabBar…)
│       ├── hooks/        # Boucle de simulation, raccourcis clavier, toast, zoom lock
│       └── tabs/         # 12 écrans lazy-loadés et leurs sous-vues
├── AGENTS.md             # Guide unifié (source de vérité unique pour Claude & Gemini)
├── CLAUDE.md             # Point d'entrée Claude Code (importe AGENTS.md)
├── GEMINI.md             # Point d'entrée Gemini / Antigravity (importe AGENTS.md)
├── CHANGELOG.md          # Historique des versions (Keep a Changelog + SemVer)
└── ROADMAP.md            # Suivi technique et pistes Game Design
```

Pour le détail des modules, du graphe de dépendances et des règles de contribution, consulter [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Conventions, Versioning & Agents IA

- **Versioning** : [Semantic Versioning 2.0.0](https://semver.org/) synchronisé entre `package.json`, `CHANGELOG.md` et les tags Git `vX.Y.Z`.
- **Commits** : Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`), **un commit atomique par fonctionnalité**.
- **Travail multi-IA** : [AGENTS.md](AGENTS.md) unifie intégralement les pratiques de Claude (`CLAUDE.md`) et Gemini (`GEMINI.md`) afin d’assurer une cohérence parfaite tout en minimisant la consommation de tokens.
