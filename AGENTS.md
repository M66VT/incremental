# AGENTS.md — Unified Engineering Contract (Claude & Gemini)

Single source of truth for **all AI assistants** (`CLAUDE.md` and `GEMINI.md` both load this file). Follow every rule identically so switching between Claude and Gemini is 100% seamless.

## 1. Project Snapshot
- **App**: *L’Épi d’Ambre* (`mill-harvest`) — mobile-first Neo-Pixel Art incremental farming game (PWA).
- **Stack**: React 19, TypeScript 5.8 (`strict`, `noUnusedLocals`, `noUnusedParameters`), Tailwind CSS v4, Vite 6, Vitest 3, Canvas 2D, Web Audio API. Zero external image/audio assets.
- **Commands**:
  - `npm test` — full Vitest suite (`src/**/*.test.ts`, fast ~2s)
  - `npx vitest run <file>` — targeted test file while iterating
  - `npm run build` — `tsc -b && vite build` (must pass with 0 errors)
  - `npm run dev` — local dev server

## 2. Token-Saving Protocol (Mandatory)
1. **Use the File Map below** to open the exact target module directly. Do NOT run broad `find`/`ls -R` scans or read unrelated files.
2. **Never read** `package-lock.json`, `dist/`, `*.tsbuildinfo`, or large files outside your task scope.
3. **Read narrowly**: use line ranges when inspecting large files; read `docs/ARCHITECTURE.md` only for cross-layer or new-subsystem work.
4. **Batch operations**: issue independent reads, searches, and edits in parallel; chain dependent shell checks with `&&`.
5. **Fast feedback loop**: run targeted Vitest during edits, then run full `npm test && npm run build` once before committing.
6. **Keep responses concise**: state what changed, files touched, and verification results — skip boilerplate recaps.

## 3. Codebase Map (Jump Directly Here)

| Domain | Path | Responsibility |
|---|---|---|
| Types | `src/engine/types.ts` | Canonical `GameState`, `CurrentRunState`, `AllRunState`, `CostItem` (discriminated union), `MenuScreenId`, `MenuIconId`, `VisualEvent`. |
| Config barrel | `src/engine/config.ts` | Re-exports all public config (do not import `./config/costCurves` outside `config/`). |
| Config modules | `src/engine/config/{constants,obelisk,seasons,waves,resources,upgradesRun,upgradesWorkshop,upgradesMeta}.ts` | Scalar constants, `OBELISK_TIERS`, `CALENDAR_SEASONS`/`YEAR_UPGRADES`/`ASCENSION_RANKS`, `WAVE_MILESTONES`/`FIELDS`/`getWaveStats`, `CROPS`/`GOODS`/`FAIRS`/`COMPANIONS`/`TOOLS`, and all upgrade tables. |
| Sim barrel | `src/engine/simulation.ts` | Public simulation API imported by UI/Canvas/tests. |
| Sim DAG (L0→L6) | `src/engine/simulation/` | **L0** `resources.ts` (`isCropId`, costs, XP, cards) → **L1** `modifiers.ts` (weather, obelisk, ranks, seasons, unlocks) → **L2** `stats.ts` (scythe, yield, speed, chances, bees, zone) → **L3** `market.ts` → **L4** `state.ts` → **L5** `waves.ts`, `tools.ts`, `mill.ts`, `obelisk.ts`, `upgrades.ts`, `prestige.ts` → **L6** `tick.ts`, `offline.ts`. |
| Persistence | `src/engine/save.ts` | `SAVE_VERSION = 11`, migrations `v4→v11`, clamping all 6 upgrade maps. |
| Formatters | `src/engine/format.ts` | `formatNumber`, `formatDecimal`, `formatDuration`. |
| Tests | `src/engine/{simulation,save,balance}.test.ts` | Core mechanics, save migrations/offline edge cases, wave/endgame balance. |
| Canvas | `src/canvas/` | `pixelPainter.ts` (shared painter), `FarmRenderer.ts` + `farm/{types,biomes,drawPrimitives,layout,effects,backdrop,landmarks,plotGrid,atmosphere}.ts`, `sprites.ts` + `sprites/*`, `menuIcons.ts` + `icons/*`. |
| Audio | `src/audio/{sfx,haptics}.ts` | Procedural Web Audio SFX (throttled, auto-disconnected) & mobile vibrate. |
| App shell | `src/App.tsx`, `src/ui/hooks/*`, `src/ui/{MenuOverlay,MenuScreenRouter,menuConfig,menuBadges,TopHud,WaveRail,BottomDock,FarmCanvas,OfflineModal,OnboardingGuide,InfoTip}.tsx` | State ref + 10Hz sim / 5Hz passive UI sync + lazy-loaded screen router. |
| Shared UI | `src/ui/shared/` | `UpgradeStrip`, `CostItemList`, `resourceMeta`, `SubTabBar`, `SectionDivider`, `StickyActionBar`, `ConfirmActionPanel`, `ProgressBar`, `useBuyPop`. |
| Screens | `src/ui/tabs/` | 12 lazy screens + subfolders `mill/`, `market/`, `obelisk/`, `seasons/`, `heritage/`. |
| PWA | `public/{sw.js,manifest.webmanifest,icon.svg}` | Stale-while-revalidate SW + manifest. |

## 4. Architecture & Code Quality Invariants
1. **Strict layer boundaries**:
   - `src/engine/` is pure TypeScript: **0 imports** from React, `src/ui/`, `src/canvas/`, or `src/audio/`.
   - `src/engine/simulation/*` MUST preserve the strict **L0 → L6 DAG** (0 circular imports).
   - `src/canvas/` MUST NOT import from `src/ui/` (shared types live in `src/engine/types.ts`).
2. **Single source of truth for formulas**: Never hardcode gameplay numbers/percentages in UI (e.g., Dew %, Herbarium speed %, Obelisk/Amber bonuses). Always read from `engine/config` or a selector in `engine/simulation`.
3. **Reuse shared primitives**: New upgrade screens MUST use `src/ui/shared/UpgradeStrip`, `CostItemList`, `SubTabBar`, `useBuyPop`, etc. Never copy-paste card markup or timeout helpers.
4. **Type safety**: No `as CropId`/`as GoodId` casts (use `isCropId`), keep `CostItem` discriminated, clean up every `setTimeout`/`setInterval`/event listener on unmount.
5. **Keep modules lean**: Split any new file exceeding ~350–400 lines by domain responsibility; remove dead code immediately.
6. **Language convention**:
   - User replies, UI strings, and `CHANGELOG.md` / `README.md`: **French** (consistent typography: `’`, `%` spacing).
   - Code identifiers, types, file names, JSDoc, and Git commit messages: **English**.

## 5. Git, Versioning & Changelog Workflow
- **One atomic commit per feature/fix**: Never bundle unrelated changes in a single commit.
- **Conventional Commits**: `<type>(<optional-scope>): <imperative summary>` (`feat`, `fix`, `refactor`, `docs`, `test`, `chore`). Do **not** append AI-specific `Co-Authored-By` trailers so history stays tool-agnostic.
- **SemVer (`MAJOR.MINOR.PATCH`)**:
  - `PATCH`: bug fixes, balance tweaks, internal cleanups.
  - `MINOR`: new gameplay feature, UI screen, or major architectural milestone.
  - `MAJOR`: breaking save format or core redesign.
- **Release checklist**: Update `package.json` version, bump `CACHE_NAME` in `public/sw.js` if assets/SW changed, move entries in `CHANGELOG.md` from `[Unreleased]` to `[X.Y.Z] - YYYY-MM-DD`, commit `chore(release): bump version to X.Y.Z`, and create annotated tag `vX.Y.Z`.
- **Keep docs fresh**: Update `CHANGELOG.md` (`[Unreleased]`) for every user-facing feature/fix, and update the Codebase Map above whenever adding, moving, or removing files.

## 6. Definition of Done (Before Finishing Any Task)
1. `npm test && npm run build` passes with **0 errors and 0 skipped/failing tests**.
2. Added/updated unit tests for any engine logic, formula, or save migration change.
3. No dead code, unused exports, console logs, or formula drift between engine and UI.
4. `CHANGELOG.md` (and `AGENTS.md` file map if structure changed) updated when applicable.
5. Clean atomic commit created for each feature/fix when committing work.
