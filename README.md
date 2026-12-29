# L’Épi d’Ambre (`mill-harvest`)

Jeu incrémental de moisson **Néo-Pixel Art mobile-first** (PWA hors-ligne), développé en TypeScript, React 19, Tailwind CSS v4 et Canvas 2D procédural sans aucun asset graphique ou audio externe.

## Fonctionnalités clés

- **Champ tactile 5×5** : arroser puis faucher au pouce, de 1 à 5 cases débloquées, combos et Cultures Géantes.
- **Zone 1, 10 vagues** : du *Val Doré* (Épi de Soleil) à la *Porte du Verger* (Pomme-Braise).
- **5 boss**, qui débloquent chacun un système : Boutique de Rosée et mode hors ligne, Prestige, Besace, Ruche, Moulin.
- **Progression** : Établi (par run), Prestige (Ambre), Boutique (Perles de Rosée), Abeille Faucheuse et améliorations du Moulin (permanents).
- **Marché** : ventes contre de l’Or et Contrats, dès le Boss 8.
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
│   ├── ARCHITECTURE.md   # Couches, boucle de jeu, hors ligne, sauvegarde
│   └── GAME_DESIGN.md    # Mécaniques, décisions prises, questions ouvertes
├── public/               # PWA (sw.js, manifest.webmanifest, icônes)
├── src/
│   ├── engine/           # Moteur pur (config, simulation, sauvegarde, formats, tests)
│   ├── canvas/           # Rendu Canvas 2D : champ, arène de boss, sprites, icônes
│   ├── audio/            # Synthétiseur Web Audio (sfx.ts) & haptique (haptics.ts)
│   ├── dev/              # Journal de partie (mode développement uniquement)
│   └── ui/               # Interface React mobile-first (écrans, shared/, hooks/)
├── AGENTS.md             # Guide unifié (source de vérité unique pour Claude & Gemini)
├── CLAUDE.md             # Point d'entrée Claude Code (importe AGENTS.md)
├── GEMINI.md             # Point d'entrée Gemini / Antigravity (importe AGENTS.md)
├── CHANGELOG.md          # Historique des versions (Keep a Changelog + SemVer)
└── ROADMAP.md            # Suivi technique et pistes Game Design
```

La carte des modules est dans [AGENTS.md](AGENTS.md) ; pour le fonctionnement interne, consulter [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Conventions, Versioning & Agents IA

- **Versioning** : [Semantic Versioning 2.0.0](https://semver.org/) synchronisé entre `package.json`, `CHANGELOG.md` et les tags Git `vX.Y.Z`.
- **Commits** : Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`), **un commit atomique par fonctionnalité**.
- **Travail multi-IA** : [AGENTS.md](AGENTS.md) unifie intégralement les pratiques de Claude (`CLAUDE.md`) et Gemini (`GEMINI.md`) afin d’assurer une cohérence parfaite tout en minimisant la consommation de tokens.
