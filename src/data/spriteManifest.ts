import { UNIT_DEFINITIONS } from './units.js';
import { SPRITE_SOURCES, type SpriteSourceId } from './spriteSources.js';

export type SpriteState = 'idle' | 'attack' | 'death';
export type SpriteImportStatus = 'planned' | 'needs_generation' | 'ready';

export interface SpriteClipConfig {
  /** Path relative to /public (e.g. assets/sprites/animals/rabbit/idle.png). */
  path: string | null;
  frameWidth?: number;
  frameHeight?: number;
  frameCount?: number;
  fps?: number;
}

export interface UnitSpriteManifestEntry {
  defId: string;
  sourceId: SpriteSourceId;
  importStatus: SpriteImportStatus;
  coverage: Record<SpriteState, boolean>;
  clips: Record<SpriteState, SpriteClipConfig>;
  notes?: string;
}

const buildClips = (
  defId: string,
  coverage: Record<SpriteState, boolean>,
): Record<SpriteState, SpriteClipConfig> => ({
  idle: { path: `assets/sprites/animals/${defId}/idle.png` },
  attack: {
    path: coverage.attack ? `assets/sprites/animals/${defId}/attack.png` : null,
  },
  death: {
    path: coverage.death ? `assets/sprites/animals/${defId}/death.png` : null,
  },
});

const entry = (
  defId: string,
  sourceId: SpriteSourceId,
  importStatus: SpriteImportStatus,
  coverage: Record<SpriteState, boolean>,
  notes?: string,
): UnitSpriteManifestEntry => ({
  defId,
  sourceId,
  importStatus,
  coverage,
  clips: buildClips(defId, coverage),
  notes,
});

const IDLE_ONLY_COVERAGE: Record<SpriteState, boolean> = {
  idle: true,
  attack: false,
  death: false,
};

const TWEMOJI_PREVIEW_NOTE =
  'Phase 3.5 preview source: idle-only real sprite. Attack/death fall back to idle until full sprite-sheet import.';

export const UNIT_SPRITE_MANIFEST = {
  rabbit: entry('rabbit', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  parrot: entry('parrot', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  crab: entry('crab', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  lemming: entry('lemming', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  gecko: entry('gecko', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  hyena: entry('hyena', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  monkey: entry('monkey', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  pelican: entry('pelican', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  penguin: entry('penguin', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  zebra: entry('zebra', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  crocodile: entry('crocodile', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  shark: entry('shark', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  wolf: entry('wolf', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  lion: entry('lion', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  gorilla: entry('gorilla', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  octopus: entry('octopus', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  walrus: entry('walrus', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  eagle: entry('eagle', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  whale: entry('whale', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
  polar_bear: entry('polar_bear', 'twemoji_preview', 'ready', IDLE_ONLY_COVERAGE, TWEMOJI_PREVIEW_NOTE),
} as const satisfies Record<string, UnitSpriteManifestEntry>;

export type UnitSpriteManifestMap = typeof UNIT_SPRITE_MANIFEST;
export type UnitSpriteDefId = keyof UnitSpriteManifestMap;

export interface SpriteManifestValidation {
  valid: boolean;
  missingDefIds: string[];
  extraDefIds: string[];
  unknownSourceRefs: Array<{ defId: string; sourceId: string }>;
}

export function validateSpriteManifest(): SpriteManifestValidation {
  const manifestDefIds = new Set(Object.keys(UNIT_SPRITE_MANIFEST));
  const expectedDefIds = new Set(UNIT_DEFINITIONS.map((unit) => unit.id));
  const knownSourceIds = new Set(Object.keys(SPRITE_SOURCES));

  const missingDefIds = [...expectedDefIds].filter((id) => !manifestDefIds.has(id));
  const extraDefIds = [...manifestDefIds].filter((id) => !expectedDefIds.has(id));

  const unknownSourceRefs: Array<{ defId: string; sourceId: string }> = [];
  for (const [defId, config] of Object.entries(UNIT_SPRITE_MANIFEST)) {
    if (!knownSourceIds.has(config.sourceId)) {
      unknownSourceRefs.push({ defId, sourceId: config.sourceId });
    }
  }

  return {
    valid: missingDefIds.length === 0 && extraDefIds.length === 0 && unknownSourceRefs.length === 0,
    missingDefIds,
    extraDefIds,
    unknownSourceRefs,
  };
}

export function assertSpriteManifestValid(): void {
  const result = validateSpriteManifest();
  if (!result.valid) {
    throw new Error(
      `Invalid sprite manifest: missing=${result.missingDefIds.join(',')} extra=${result.extraDefIds.join(',')} unknownSources=${result.unknownSourceRefs
        .map((entry) => `${entry.defId}:${entry.sourceId}`)
        .join(',')}`,
    );
  }
}

export function getUnitSpriteManifestEntry(defId: string): UnitSpriteManifestEntry | null {
  const entry = UNIT_SPRITE_MANIFEST[defId as UnitSpriteDefId];
  return entry ?? null;
}
