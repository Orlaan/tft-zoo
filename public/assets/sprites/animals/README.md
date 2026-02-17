# Animal Sprite Import Directory

This directory is the canonical import location for unit sprite files.

## Path Convention

Each unit should use:

- `public/assets/sprites/animals/<defId>/idle.png`
- `public/assets/sprites/animals/<defId>/attack.png`
- `public/assets/sprites/animals/<defId>/death.png`

Examples:

- `public/assets/sprites/animals/lion/idle.png`
- `public/assets/sprites/animals/lion/attack.png`
- `public/assets/sprites/animals/lion/death.png`

## Notes

- Paths in `src/data/spriteManifest.ts` are relative to `/public`.
- During Phase 3.5 Plan 01, files may be missing; runtime should fallback to placeholders.
- During Phase 3.5 Plan 02, an initial Twemoji idle set is imported for all units.
- Do not commit source pack archives here; only normalized exported PNG assets.
- Keep transparent background and centered framing for board readability.
