# Zoo Fight Tactics

## What This Is

A single-player auto-battler (TFT clone) built with Three.js. Players buy zoo animals from a shop, place them on a hex grid board, and watch them auto-combat against AI opponents. 2D animal sprites live in a 3D tabletop-style world. Smaller lobby (4-5 players) and tighter roster (~20 animals) for faster, more focused games.

## Core Value

The core TFT gameplay loop — buy, place, fight, adapt — must feel satisfying and strategically interesting with zoo-themed animals on a hex board.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Hex grid board with 3D rendering (Three.js)
- [ ] 2D animal sprites displayed in 3D world
- [ ] Shop system with gold economy (income, interest, streak bonuses)
- [ ] ~20 unique zoo animals with stats and abilities
- [ ] Two-axis trait/synergy system (Habitat + Species)
- [ ] Auto-combat with simple animations and health bars
- [ ] AI opponents (3-4 bots per game)
- [ ] XP/leveling system controlling board size
- [ ] Item system with component combining
- [ ] PvE/carousel rounds
- [ ] Round-based game flow (buy phase → combat phase → repeat)
- [ ] Win/loss condition (last player standing)

### Out of Scope

- Multiplayer/networking — single-player only for v1
- 3D models — using 2D sprites on 3D board
- Mobile support — desktop browser only
- Account system/persistence — play-and-forget for now
- Sound/music — visual only for v1

## Context

- **Genre reference:** Teamfight Tactics (TFT) by Riot Games — the primary mechanical reference
- **Theme:** Zoo animals replace champions. Lion, eagle, shark, penguin, snake, etc.
- **Trait axes:**
  - Habitat: Savanna, Jungle, Ocean, Arctic (and similar biomes)
  - Species: Predator, Herbivore, Bird, Reptile (and similar types)
- **Visual approach:** 2D character sprites rendered on planes in a 3D Three.js scene. Tabletop board game aesthetic.
- **Combat:** Units auto-target nearest enemy, move toward them, attack with basic animations. Abilities trigger based on mana/timer. Health bars above units.
- **Economy:** Direct TFT model — 5 gold per round base, +1 per 10 saved (interest cap 5), win/loss streaks, reroll costs 2 gold, XP costs 4 gold.

## Constraints

- **Tech stack**: Three.js for rendering — already decided
- **Art style**: 2D sprites — need to source animal sprite assets (free/open-source preferred)
- **Roster size**: ~20 animals — manageable for balancing and art sourcing
- **Lobby size**: 4-5 players (1 human + 3-4 AI) — smaller than TFT's 8

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Three.js over Phaser/PixiJS | User preference, 3D board with 2D sprites | — Pending |
| 2D sprites in 3D world | Tabletop aesthetic, easier art sourcing than 3D models | — Pending |
| Hex grid over square grid | Faithful to TFT, better tactical depth | — Pending |
| ~20 unit roster | Manageable scope for v1, enough for trait variety | — Pending |
| 4-5 player lobby | Faster games, simpler AI | — Pending |
| Direct TFT mechanics reskin | Proven systems, focus on theme not invention | — Pending |

---
*Last updated: 2026-02-14 after initialization*
