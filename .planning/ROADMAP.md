# Roadmap: Zoo Fight Tactics

## Overview

Zoo Fight Tactics delivers the core TFT auto-battler loop -- buy, place, fight, adapt -- with zoo-themed animals on a 3D hex board. The roadmap progresses from a visible hex board with sprites, through the full economy and trait system, into auto-combat, and finally into a complete game with items, AI opponents, and round-based flow. Each phase builds on the last, producing a playable increment at every step.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Board and Rendering** - 3D hex board with animal sprites and drag-and-drop placement
- [x] **Phase 2: Units, Economy, and Traits** - Shop, gold economy, unit roster, star upgrades, bench, leveling, and trait synergies
- [x] **Phase 3: Combat** - Tick-based auto-combat with targeting, abilities, mana, health bars, animations, and player HP/elimination
- [x] **Phase 3.5 (INSERTED): Animal Asset Integration** - Replace placeholder circles with real animal sprites and consistent animation-ready asset pipeline
- [ ] **Phase 4: Items, Game Flow, and AI** - Item system, round structure, AI opponents, scouting, and win/loss conditions
- [ ] **Phase 4.5 (INSERTED): Item Sprite Asset Search** - Source, license, and coverage planning for item component/completed item icon sprites

## Phase Details

### Phase 1: Board and Rendering
**Goal**: Players see a 3D hex board rendered in the browser with animal sprites they can drag and drop onto hex tiles
**Depends on**: Nothing (first phase)
**Requirements**: BOARD-01, BOARD-02, BOARD-04
**Success Criteria** (what must be TRUE):
  1. A 3D hex grid board renders in the browser using Three.js with proper camera and lighting
  2. 2D animal sprite planes display correctly in the 3D scene (facing camera, correct scale)
  3. Player can drag a unit sprite and drop it onto a specific hex tile, and the unit snaps to that tile's position
  4. The hex grid uses axial coordinates internally with proper coordinate-to-pixel and pixel-to-coordinate conversion
**Plans**: 2 plans

Plans:
- [x] 01-01: Three.js scene setup with 3D hex grid rendering and camera controls
- [x] 01-02: 2D sprite planes, asset loading, and drag-and-drop unit placement via raycasting

### Phase 2: Units, Economy, and Traits
**Goal**: Players can buy zoo animals from a shop using gold, place them on the board, see star upgrades when collecting 3 copies, manage a bench, level up, and see trait synergies activate based on board composition
**Depends on**: Phase 1
**Requirements**: ECON-01, ECON-02, ECON-03, ECON-04, ECON-05, UNIT-01, UNIT-02, UNIT-03, BOARD-03, TRAIT-01, TRAIT-02, TRAIT-03
**Success Criteria** (what must be TRUE):
  1. Shop displays 5 units per roll, player can buy units with gold and reroll for 2 gold, and shop odds change based on player level
  2. Gold economy works correctly: 5 base income per round, +1 per 10 saved (capped at 5), win/loss streak bonuses tracked
  3. Buying 3 copies of the same unit produces a 2-star upgrade with doubled stats, and 3 two-stars produce a 3-star
  4. Board slot count increases as the player levels up, and player can spend 4 gold for 4 XP
  5. Trait panel displays active synergies with current count and threshold bonuses (e.g., 2/4/6 Predators), updating live when board composition changes
**Plans**: 3 plans

Plans:
- [x] 02-01: Unit data definitions (~20 animals), UnitFactory, UnitPool (shared bag), and star upgrade system
- [x] 02-02: Shop UI, gold economy (income/interest/streaks), XP/leveling, bench system, and shop odds by level
- [x] 02-03: Trait data definitions, TraitEngine (pure function recalculation), and TraitPanel UI

### Phase 3: Combat
**Goal**: Units auto-fight when combat starts -- moving toward enemies, attacking, casting abilities, and dying -- with visible health bars and animations, and the losing player takes HP damage
**Depends on**: Phase 2
**Requirements**: COMBAT-01, COMBAT-02, COMBAT-03, COMBAT-04, COMBAT-05, COMBAT-06, COMBAT-07
**Success Criteria** (what must be TRUE):
  1. Units auto-target the nearest enemy, pathfind toward them on the hex grid, and attack when in range
  2. Units gain mana from attacking and being attacked, and cast their ability when mana is full
  3. Health bars display above units during combat, and units play movement, attack, and death animations
  4. After combat, the losing player takes HP damage based on surviving enemy units and stage scaling, and a damage recap shows per-unit damage dealt
  5. A player is eliminated when their HP reaches 0, and the game ends when only one player remains
**Plans**: 2 plans

Plans:
- [x] 03-01: CombatResolver (tick-based simulation with seeded PRNG, targeting, pathfinding, attacks, mana, abilities, damage calculation)
- [x] 03-02: CombatAnimator (event log playback with Three.js animations), health bars, damage numbers, death animations, player HP system

### Phase 3.5 (INSERTED): Animal Asset Integration
**Goal**: Replace placeholder circles with real zoo animal sprite assets in a consistent visual style, with documented licensing and an import pipeline that supports future combat animation states
**Depends on**: Phase 3
**Requirements**: BOARD-02
**Success Criteria** (what must be TRUE):
  1. All current unit types render as real animal sprites (not placeholder circles) with consistent framing/scale on board
  2. Asset pipeline supports per-unit sprite assignment and fallback handling without code duplication
  3. Licensing and attribution requirements are documented for all imported assets
  4. Visual quality pass confirms readability on board for both idle and combat playback contexts
  5. Missing animals from free packs are tracked with an explicit gap-fill strategy (e.g., AI generation or paid packs)
**Plans**: 2 plans

Plans:
- [x] 03-5-01: Asset source decision, license ledger, sprite manifest, and import/normalization pipeline
- [x] 03-5-02: SpriteRenderer integration, per-unit real sprites, fallback handling, and visual QA pass

### Phase 4: Items, Game Flow, and AI
**Goal**: The complete game loop works end-to-end -- prep phase with timer, auto-combat, PvE rounds with item drops, carousel rounds, AI opponents building compositions, scouting, and a win/loss screen showing final placement
**Depends on**: Phase 3.5
**Requirements**: ITEM-01, ITEM-02, ITEM-03, ITEM-04, FLOW-01, FLOW-02, FLOW-03, FLOW-04
**Success Criteria** (what must be TRUE):
  1. Six base item components combine pairwise into ~15 completed items, units can equip up to 3 items, and item stats affect combat
  2. Game alternates between timed prep phases (buy/position) and combat phases, with a round/stage counter visible
  3. PvE rounds occur at stage starts with scripted enemies and guaranteed item drops, and carousel rounds let the lowest-HP player pick first
  4. 3-4 AI opponents buy units, build toward trait synergies, manage gold, level up, and position units on their boards each round
  5. Player can scout opponent boards (viewing their units, items, HP, level) and sees a win/loss screen with final placement at game end
**Plans**: 3 plans

Plans:
- [x] 04-01: Item data definitions, combining logic, ItemSystem (inventory, equipping), and item bench UI
- [ ] 04-02: GamePhaseManager FSM (prep/combat/PvE/carousel flow), round timer, stage counter, PvE encounters
- [ ] 04-03: AIController (economy management, unit purchasing, trait-aware composition building, positioning), scouting UI, scoreboard, win/loss screen

### Phase 4.5 (INSERTED): Item Sprite Asset Search
**Goal**: Find high-quality item icon/sprite assets for all item IDs (6 components + completed items), with documented licensing and a clear integration-ready source decision
**Depends on**: Phase 4 plan `04-01`
**Requirements**: ITEM-01, ITEM-02
**Success Criteria** (what must be TRUE):
  1. A source shortlist exists with at least 3 viable options (free and/or paid), each with usage constraints
  2. A chosen source strategy exists with fallback/gap-fill guidance for missing icons
  3. A license + attribution ledger exists for all selected source packs
  4. A coverage matrix maps every item ID in `src/data/items.ts` to a planned icon source/status
  5. Integration handoff notes exist (naming/path conventions and import readiness)
**Plans**: 1 plan

Plans:
- [ ] 04-5-01: Item icon source research, license ledger, coverage matrix, and integration handoff

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 3.5 -> 4 -> 4.5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Board and Rendering | 2/2 | Complete | 2026-02-14 |
| 2. Units, Economy, and Traits | 3/3 | Complete | 2026-02-14 |
| 3. Combat | 2/2 | Complete | 2026-02-14 |
| 3.5. Animal Asset Integration | 2/2 | Complete | 2026-02-14 |
| 4. Items, Game Flow, and AI | 1/3 | In progress | - |
| 4.5. Item Sprite Asset Search | 0/1 | Not started | - |
