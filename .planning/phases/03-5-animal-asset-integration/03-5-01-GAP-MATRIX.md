# 03-5-01 Gap Matrix

**Date:** 2026-02-14  
**Roster source:** `src/data/units.ts` (20 units)

Status legend:
- `planned`: source selected, files not yet imported
- `needs_generation`: gap-fill expected via AI generation
- `ready`: imported and validated (none yet in 03-5-01)

| Unit ID | Planned Source ID | Idle | Attack | Death | Status | Notes |
|---|---|---:|---:|---:|---|---|
| rabbit | toffeecraft_mega | Y | Y | Y | planned | Bunny variants available |
| parrot | toffeecraft_mega | Y | Y | Y | planned | Parrot set available |
| crab | finalbossblues_animals2 | Y | N | N | planned | Walk-first source, combat states pending |
| lemming | pixellab_generated | Y | Y | Y | needs_generation | No reliable free match |
| gecko | pixellab_generated | Y | Y | Y | needs_generation | No reliable free match |
| hyena | pixellab_generated | Y | Y | Y | needs_generation | Confirmed gap in research |
| monkey | finalbossblues_animals2 | Y | N | N | planned | Combat states likely generated later |
| pelican | toffeecraft_mega | Y | Y | Y | planned | Use bird/parrot style baseline |
| penguin | toffeecraft_mega | Y | N | N | planned | Idle confirmed, combat states pending |
| zebra | pixellab_generated | Y | Y | Y | needs_generation | Confirmed gap in research |
| crocodile | finalbossblues_animals2 | Y | N | N | planned | Walk-first source |
| shark | lpc_animals | Y | N | N | planned | Native shark sprite exists |
| wolf | lpc_wolf | Y | Y | Y | planned | Full animation set available |
| lion | lpc_animals | Y | Y | Y | planned | Lion base available |
| gorilla | pixellab_generated | Y | Y | Y | needs_generation | Gap-fill candidate |
| octopus | oga_octopus | Y | Y | Y | planned | Full set appears available, license verify needed |
| walrus | finalbossblues_animals2 | Y | N | N | planned | Walk-first source |
| eagle | finalbossblues_animals2 | Y | N | N | planned | Bird walk set, combat states pending |
| whale | finalbossblues_animals2 | Y | N | N | planned | Aquatic walk/swim state expected |
| polar_bear | lpc_animals | Y | Y | Y | planned | Polar bear coverage in LPC set |

## Coverage Snapshot

- Full Y/Y/Y planned via existing non-AI source: 7
- Walk/idle-first planned (combat states pending): 8
- Needs AI generation: 5

## Immediate Next Step (03-5-02)

Import initial idle textures for all 20 units (mixed sources + generated placeholders where needed), wire SpriteRenderer to manifest, keep placeholder circles as fallback if a file is missing.
