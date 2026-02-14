# Requirements: Zoo Fight Tactics

**Defined:** 2026-02-14
**Core Value:** The core TFT gameplay loop — buy, place, fight, adapt — must feel satisfying and strategically interesting with zoo-themed animals on a hex board.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Board & Rendering

- [x] **BOARD-01**: 3D hex grid board rendered with Three.js
- [x] **BOARD-02**: 2D animal sprites displayed on planes in 3D scene
- [ ] **BOARD-03**: Board slot count scales with player level
- [x] **BOARD-04**: Drag-and-drop unit placement on hex tiles

### Economy

- [ ] **ECON-01**: Gold income system (5 base per round + interest at 1 per 10 saved capped at 5 + win/loss streak bonuses)
- [ ] **ECON-02**: Shop displays 5 units per roll, reroll costs 2 gold
- [ ] **ECON-03**: Shop odds change based on player level (higher level = higher cost units available)
- [ ] **ECON-04**: XP/leveling system (4 gold buys 4 XP, +2 free XP per round, level controls board size)
- [ ] **ECON-05**: Bench system with slots to hold units off-board for future placement or upgrades

### Units

- [ ] **UNIT-01**: ~20 unique zoo animals each with stats (HP, attack, attack speed, range, mana), one ability, and two traits (Habitat + Species)
- [ ] **UNIT-02**: Star upgrade system (3 copies of same unit = 2-star with doubled stats, 3 two-stars = 3-star)
- [ ] **UNIT-03**: Shared unit pool across all players that depletes when units are bought and replenishes when sold

### Traits

- [ ] **TRAIT-01**: Two-axis trait system — Habitat (Savanna, Jungle, Ocean, Arctic) and Species (Predator, Herbivore, Bird, Reptile)
- [ ] **TRAIT-02**: Threshold bonuses activate at 2/4/6 units sharing a trait (e.g., 2 Predators = +10% attack, 4 = +25%)
- [ ] **TRAIT-03**: Synergy UI panel showing active traits, current count, next threshold, and bonus description

### Combat

- [ ] **COMBAT-01**: Auto-combat with nearest-enemy targeting and hex-based movement/pathfinding
- [ ] **COMBAT-02**: Mana-based ability system (units gain mana from attacking/being attacked, ability triggers when mana bar full)
- [ ] **COMBAT-03**: Health bars displayed above units during combat
- [ ] **COMBAT-04**: Simple animations for unit movement, attacks, and death
- [ ] **COMBAT-05**: Player HP system starting at 100, taking damage based on surviving enemy units + stage scaling
- [ ] **COMBAT-06**: Player elimination when HP reaches 0, game ends when last player standing
- [ ] **COMBAT-07**: Post-combat damage recap showing damage dealt per unit

### Items

- [ ] **ITEM-01**: 6 base item components that combine pairwise into ~15 completed items with stat bonuses or effects
- [ ] **ITEM-02**: Units can equip up to 3 items each (items cannot be unequipped once placed)
- [ ] **ITEM-03**: PvE/monster rounds at stage start with guaranteed item component drops
- [ ] **ITEM-04**: Carousel rounds where lower-HP players pick first from unit+item pairs

### Game Flow

- [ ] **FLOW-01**: Round-based game flow alternating prep phase (with timer for buying/positioning) and combat phase
- [ ] **FLOW-02**: 3-4 AI opponents that buy units, manage gold, build trait compositions, and position on their boards
- [ ] **FLOW-03**: Scouting system to view opponent boards, bench, items, HP, and level
- [ ] **FLOW-04**: Win/loss screen displaying final placement and game stats

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Polish & QoL

- **QOL-01**: Combat speed controls (1x/2x/4x) for single-player convenience
- **QOL-02**: Tutorial / guided first game explaining economy, synergies, items, and positioning
- **QOL-03**: Sound effects and background music
- **QOL-04**: AI difficulty tiers (Easy/Normal/Hard)

### Progression

- **PROG-01**: Meta-progression system ("Build your zoo" — unlock animals, arenas, cosmetics)
- **PROG-02**: Achievement/stats tracking (personal bests, win streaks, highest star units)

### Expansion

- **EXPAND-01**: Habitat terrain bonuses on board (water hexes boost Ocean animals)
- **EXPAND-02**: Expanded roster (30-40 animals)
- **EXPAND-03**: Augment system for per-game variation

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Real-time multiplayer | Massive networking complexity, kills single-player focus |
| 3D character models | Using 2D sprites on 3D board for tabletop aesthetic |
| Mobile support | Desktop browser only for v1, touch controls add weeks |
| Account system / persistence | Play-and-forget for v1, no login/save needed |
| Multiple abilities per unit | Doubles combat complexity and balance surface area |
| 50+ unit roster | Exponential balance/art complexity for marginal value |
| Cosmetic store / microtransactions | Premature monetization before the game is fun |
| Save/load mid-game | Games are 15-20 min, short enough for one sitting |
| Undo during combat | Breaks core tension of commitment to positioning decisions |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| BOARD-01 | Phase 1 | Complete |
| BOARD-02 | Phase 1 | Complete |
| BOARD-03 | Phase 2 | Pending |
| BOARD-04 | Phase 1 | Complete |
| ECON-01 | Phase 2 | Pending |
| ECON-02 | Phase 2 | Pending |
| ECON-03 | Phase 2 | Pending |
| ECON-04 | Phase 2 | Pending |
| ECON-05 | Phase 2 | Pending |
| UNIT-01 | Phase 2 | Pending |
| UNIT-02 | Phase 2 | Pending |
| UNIT-03 | Phase 2 | Pending |
| TRAIT-01 | Phase 2 | Pending |
| TRAIT-02 | Phase 2 | Pending |
| TRAIT-03 | Phase 2 | Pending |
| COMBAT-01 | Phase 3 | Pending |
| COMBAT-02 | Phase 3 | Pending |
| COMBAT-03 | Phase 3 | Pending |
| COMBAT-04 | Phase 3 | Pending |
| COMBAT-05 | Phase 3 | Pending |
| COMBAT-06 | Phase 3 | Pending |
| COMBAT-07 | Phase 3 | Pending |
| ITEM-01 | Phase 4 | Pending |
| ITEM-02 | Phase 4 | Pending |
| ITEM-03 | Phase 4 | Pending |
| ITEM-04 | Phase 4 | Pending |
| FLOW-01 | Phase 4 | Pending |
| FLOW-02 | Phase 4 | Pending |
| FLOW-03 | Phase 4 | Pending |
| FLOW-04 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 30 total
- Mapped to phases: 30
- Unmapped: 0

---
*Requirements defined: 2026-02-14*
*Last updated: 2026-02-14 after roadmap creation*
