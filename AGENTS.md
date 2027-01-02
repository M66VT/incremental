# AGENTS.md — Unified Engineering Contract (Claude & Gemini)

Single source of truth for **all AI assistants** (`CLAUDE.md` and `GEMINI.md` both load this file). Follow every rule identically so switching between Claude and Gemini is 100% seamless.

## 1. Project Snapshot
- **App**: *L’Épi d’Ambre* (`mill-harvest`) — mobile-first Neo-Pixel Art incremental farming game (PWA).
- **Stack**: React 19, TypeScript 5.8 (`strict`, `noUnusedLocals`, `noUnusedParameters`), Tailwind CSS v4, Vite 6, Vitest 3, Canvas 2D, Web Audio API. Zero external image/audio assets.
- **Commands**:
  - `npm test` — full Vitest suite (`src/**/*.test.ts`, fast ~2s)
  - `npx vitest run <file>` — targeted test file while iterating
  - `npm run build` — `tsc -b && vite build` (must pass with 0 errors)
  - `npm run dev` — local dev server (progression curves at `/balance.html`)
  - `npm run balance` — balance report in the terminal (`-- --game` adds the latest real run, `-- --profile all` plays a month against the targets, `-- --levers` removes each mechanic in turn; every other mode is listed at the top of `scripts/balance.mjs`)
  - `npm run balance:check` — run it for any change of tuning values: tells whether the pace moved (~30 s or more, 30 days of play). When the change is wanted, `-- --accept` and commit `baseline.json` with it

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
| Types | `src/engine/types.ts` | Flat `GameState`, ID unions, `FieldEvent`, `OfflineSummary`, `MenuScreenId`, `MenuIconId`. |
| Config | `src/engine/config.ts` (barrel), `src/engine/config/{constants,field,upgrades,barn,companions,mill,market,bosses,village,pearlLocks,talents}.ts`, `src/engine/config/{bossFights,bossFightRules,bossSpots,bossLessons}.ts` | Tuning constants; `CROPS`, `HP_CURVE` and `WAVES`; `CROP_PRICES`; `UPGRADES` (Bench), `PRESTIGE_UPGRADES`, `SHOP_UPGRADES`; `BARN_UPGRADES` (price of each plot); `BEES` and `ACTIVE_ITEMS`; `MILL_GOODS` (with the Pearl price of each station) and `MILL_UPGRADES`; `MARKET_UPGRADES` (paid in Gold); `VILLAGE_BUILDINGS`, land and Road (paid in its own materials); `TALENTS` and the chance to find points (add every new talent there); `BOSSES`, their waves and toughness; what each Boss does in its fight. |
| Sim barrel | `src/engine/simulation.ts` | Public simulation API imported by UI, canvas, save and tests. |
| Sim rules | `src/engine/simulation/{unlocks,stats,combo,items,bees,mill,market,pearls,bench,barn,village,pearlLocks,talents}.ts` | Boss-gated unlocks; damage/water/yield/XP/crit formulas; Combo and Frenzy; Satchel and Butterfly; Hive; Mill; Market; Dew Pearls and Shop; Bench purchases; Barn (plots); Village (land, works, neighbours, convoy); what Pearls open for good; Talent points and tree. |
| Sim flow | `src/engine/simulation/{state,field,tick,offline,prestige,bosses}.ts` | Initial state and wave navigation; watering/striking/reaping; `stepSimulation`; `simulateOfflineProgress`; Amber and Prestige; boss victories. |
| Persistence | `src/engine/{save,olderSaves,villageSave}.ts` | `SAVE_VERSION = 304` (in `config/constants.ts`), accepts this version and converts 303 (core Bench upgrades in a single row, shared out between the crops), 302 (huge stocks brought down) and 301 (Bench upgrades that moved elsewhere and Shop levels no longer sold, refunded), clamps every field, backs up unreadable saves. |
| Boss fights | `src/engine/bossFight.ts`, `src/engine/bossFight/{types,fight,weakPoints,zones,lessons,testPlayers}.ts` | Pure fight engine: weak points, danger zones, guard, morsels, Rupture, stars; slow-motion lessons. `testPlayers.ts` only serves the tests. |
| Formatters | `src/engine/format.ts` | `formatNumber`, `formatDuration`, `formatCountdown`. |
| Game design | `docs/GAME_DESIGN.md` | Mechanics in place, decision log, rejected ideas, open questions. |
| Tests | `src/engine/*.test.ts`, helper `src/engine/testStates.ts` | One file per domain; `costs`, `robustness` and `waves` guard tables, huge numbers and soft locks. |
| Field canvas | `src/canvas/{FieldRenderer,backdrop}.ts`, `src/canvas/backdrop/{themes,scenery,terrain,ambience}.ts`, `src/canvas/{aim,heldTool}.ts`, `src/canvas/field/{cropCut,layout,plots,meadowProps,landmarks,companions,butterflies,frenzy,sparkle}.ts` | Render order and hit tests; scenery; grid geometry, plots, wild meadow, tappable landmarks, bee and butterfly. `aim` lifts the tool above the thumb, `heldTool` draws it (field and boss arena), `cropCut` splits a struck crop. |
| Field effects | `src/canvas/effects.ts`, `src/canvas/effects/{pools,growth,harvest,callouts,draw,spawnTypes,textSprites}.ts`, `src/canvas/vfx.ts` | Event dispatch and physics; capped pools; one spawner per event kind; drawing. `vfx.ts` holds particle/ring/text primitives shared with the boss arena. |
| Boss canvas | `src/canvas/{BossRenderer,bossSprites}.ts`, `src/canvas/boss/{layout,camera,lessons,lessonCard,mechanics,scenery,vfx,hud}.ts`, `src/canvas/boss/scenery/*`, `src/canvas/boss/*Sprites.ts` | Arena physics and render order; boss sprites; clearing, effects, HP and timer bars. |
| Sprites & icons | `src/canvas/{pixelPainter,sprites,menuIcons}.ts`, `src/canvas/sprites/*`, `src/canvas/icons/{navigation,bosses,lateBosses,upgrades,lateUpgrades,latePrestige,lateBees,items,mill,lateMill,village,talents}.ts` | Shared painter, cached crop/landmark sprites, icon lookup and cache, icon drawings. |
| Menu scenes | `src/canvas/{placeScenes,sceneBrush,talentTree,millStations,millLateStations,millLastStations}.ts`, `src/ui/shared/PlaceScene.tsx` | Animated banner of each menu screen; brushes they share; backdrop and arrows of each Talent branch; Mill stations. Place colours live in `src/index.css` (`data-place`). |
| Village canvas | `src/canvas/village/{buildings,land,road}.ts` | Buildings in three looks; the land, its works and villagers; the convoy on the Road. |
| Audio | `src/audio/{sfx,bossSfx,haptics}.ts` | Procedural Web Audio SFX and mobile vibration. |
| App shell | `src/App.tsx`, `src/ui/{ResourceHud,BottomDock,MenuScreens}.tsx` | State ref, boot, overlays and save import/reset; resource pills and XP gauge; dock; menu screen wiring. |
| App hooks | `src/ui/hooks/{useGameActions,useAutoSave,useHudPulses,usePopped}.ts`, `src/ui/wallet.ts` | Player actions (state change + save + feedback); 3s auto-save and offline resume; HUD and purchase animations; resources shown per screen. |
| Game loop | `src/ui/FieldCanvas.tsx` | `requestAnimationFrame` loop: simulation step, touch input, event flush (sound, haptics, VFX), ~7Hz UI sync. |
| Boss fight | `src/ui/BossOverlay.tsx`, `src/ui/boss/{BossActionStrip,FinalePanel,BossTabs,BossResultPanels,BossStars}.tsx`, `src/ui/boss/fight.ts` | Arena loop and fight state; phase panels and victory reward; boss picker. |
| Screens | `src/ui/{Bench,Barn,Prestige,Shop,Talents,Hive,Market,Mill,Plan,Stats,Settings,Village}Screen.tsx`, `src/ui/talents/TalentGrid.tsx`, `src/ui/village/{RoadStrip,LandMap,LotPanel,VillageFamilies}.tsx`, `src/ui/prestige/{PrestigeAltar,PrestigeCeremony}.tsx`, `src/ui/prestige/ceremonyScene.ts` | Menu screens, opened through `MenuOverlay.tsx`. `shared/LockedScreen` stands in while the Boss of a screen is undefeated. |
| Stats content | `src/ui/stats/{statTabs,fieldStats,cropStats,harvestStats,beeStats,butterflyStats,recordStats,systemStats,villageStats,helpers,types}.ts` | One tab per system: value, help, sources and maximum of each stat. Add every new bonus or chance here. Counters live in `GameState.lifetime`. |
| Other UI | `src/ui/{WaveRail,ActiveItemRail,DewVialButton,MillCraftStage,OfflineModal,NewStartModal,SaveTransferSection,BuyModeToggle}.tsx` | Field controls, mill diorama, offline recap, save export/import. |
| Shared UI | `src/ui/shared/{UpgradeRow,PearlLockRow,FinishedUpgrades,LockedScreen,RunControl,InfoToggle,WalletPills,icons}.tsx`, `src/ui/hooks/{pressController,usePreventMobileZoom,useCanvasLoop}.ts` | Reusable upgrade row, tiles of finished upgrades, start/stop status and button, help toggle, menu resources, one-colour pixel icons (use these, `lucide-react` is for dev tools only), tap/hold-to-buy, zoom lock, drawing loop of an animated canvas. |
| Dev tools | `src/dev/{runLogger,logSnapshot,logQueue,activity,fightLog,gameId,ownGame}.ts`, `src/dev/balance/{startingPoints,startWorker}.ts`, `src/ui/DevRefModal.tsx`, `src/ui/dev/{DevGameTab,DevStartsSection,DevLogsTab,DevCaptureTab}.tsx`, `vite.config.ts` | Run logs (`.dev-logs/`): entries, state they carry, sending with retries, field activity, fight summaries, name of the game;  reference uploads (`.dev-refs/`), time scaling, starting points played by the simulated player (the real game is set aside in `ownGame.ts`). Dev builds only. |
| Balance tools | `balance.html`, `scripts/balance.mjs`, `src/dev/balance/{bot,logs,metrics,steps,bossReadiness,report,types,worker}.ts`, `src/dev/balance/{BalancePage,charts,main}.tsx`, `src/dev/balance/references/*.json` | Simulated player on the real engine, real runs rebuilt from `.dev-logs/`, comparison page and terminal report, saved reference curves. Never part of the build. |
| Long-run balance | `src/dev/balance/{targets,mechanics,journey,walls,purchases,journeyReport,botChoices,botField,botAbsence}.ts`, `src/dev/balance/JourneyPanels.tsx` | **Targets and player profiles (edit `targets.ts`)**; which upgrades make up each mechanic (add every new upgrade there); mastery, novelty and relays; what blocks a wall; terminal text; choices of the simulated player. |
| Economy & lab | `src/dev/balance/{power,economy,economyReport}.ts`, `src/dev/balance/{lab,labReport,tweaks,labels,pool,cli,mechanicColors}.ts`, `src/dev/balance/{EconomyPanels,SandboxPanel,LabPanel}.tsx`, `src/dev/balance/baseline.json` | What each level and mechanic brings (add every new effect to the metrics of `power.ts`), resource flows, Prestige cycles, absences; chance, sensitivity, search and regression; values that can be changed without touching the code; bundle entry of the terminal report. |
| PWA | `public/{sw.js,manifest.webmanifest,icon.svg}` | Service worker; `vite.config.ts` injects hashed assets and the cache name at build time. |

## 4. Architecture & Code Quality Invariants
1. **Strict layer boundaries**:
   - `src/engine/` is pure TypeScript: **0 imports** from React, `src/ui/`, `src/canvas/`, or `src/audio/`.
   - `src/engine/` MUST have 0 circular imports. Order: `unlocks` → `village` → `talents` → `items`, `bench`, `mill`, `pearls`, `state` → `bees`, `market`, `barn`, `combo`, `pearlLocks` → `stats` → `prestige` → `field`, `bosses` → `tick` → `offline`. Inside `simulation/`, import sibling modules directly, never the barrel.
   - `src/canvas/` MUST NOT import from `src/ui/` (shared types live in `src/engine/types.ts`).
2. **Single source of truth for formulas**: Never hardcode gameplay numbers/percentages in UI (e.g., damage, crit, giant or splash %). Always read from `engine/config` or a selector in `engine/simulation`.
3. **Reuse shared primitives**: New upgrade screens MUST use `src/ui/shared/UpgradeRow`, `BuyModeToggle` (tap and hold are built into the row); start/stop controls MUST use `RunControl` (status and action shown separately). Never copy-paste card markup or timeout helpers.
4. **Type safety**: Avoid ID casts (`as CropId`), prefer discriminated unions, clean up every `setTimeout`/`setInterval`/event listener on unmount.
5. **Offline = live**: `simulateOfflineProgress` steps the same functions as live play. Never extrapolate from a sample.
6. **Keep modules lean**: Split any new file exceeding ~350–400 lines by domain responsibility; remove dead code immediately.
7. **Respect design decisions**: read `docs/GAME_DESIGN.md` §5–§7 before proposing or changing a mechanic. Never reopen a validated decision or re-propose a rejected idea unless the user asks; ask before coding an open question. Log every new decision there, with its reason.
8. **Language convention**:
   - User replies, UI strings, and `CHANGELOG.md` / `README.md` / `docs/`: **French** (consistent typography: `’`, `%` spacing).
   - Code identifiers, types, file names, JSDoc, and Git commit messages: **English**.

## 5. Git, Versioning & Changelog Workflow
- **One atomic commit per feature/fix**: Never bundle unrelated changes in a single commit.
- **Conventional Commits**: `<type>(<optional-scope>): <imperative summary>` (`feat`, `fix`, `refactor`, `docs`, `test`, `chore`). Do **not** append AI-specific `Co-Authored-By` trailers so history stays tool-agnostic.
- **SemVer (`MAJOR.MINOR.PATCH`)**:
  - `PATCH`: bug fixes, balance tweaks, internal cleanups.
  - `MINOR`: new gameplay feature, UI screen, or major architectural milestone.
  - `MAJOR`: breaking save format or core redesign.
- **Release checklist**: Update `package.json` version, move entries in `CHANGELOG.md` from `[Unreleased]` to `[X.Y.Z] - YYYY-MM-DD`, commit `chore(release): bump version to X.Y.Z`, and create annotated tag `vX.Y.Z`.
- **Keep docs fresh**: Update `CHANGELOG.md` (`[Unreleased]`) for every user-facing feature/fix, and update the Codebase Map above whenever adding, moving, or removing files.

## 6. Definition of Done (Before Finishing Any Task)
1. `npm test && npm run build` passes with **0 errors and 0 skipped/failing tests**.
2. Added/updated unit tests for any engine logic, formula, or save migration change.
3. No dead code, unused exports, console logs, or formula drift between engine and UI.
4. `CHANGELOG.md` (and `AGENTS.md` file map if structure changed) updated when applicable; `docs/GAME_DESIGN.md` updated whenever a mechanic or a design decision changes.
5. Clean atomic commit created for each feature/fix when committing work.
