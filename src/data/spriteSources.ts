export type SpriteSourceLicense =
  | 'CC0'
  | 'CC-BY-4.0'
  | 'CC-BY-3.0'
  | 'Mixed'
  | 'Commercial-Custom'
  | 'Generated-Ownership'
  | 'Unknown';

export interface SpriteSource {
  id: string;
  name: string;
  url: string;
  license: SpriteSourceLicense;
  attributionRequired: boolean;
  commercialUseAllowed: boolean;
  redistributionAllowed: boolean | 'conditional';
  notes: string;
}

export const SPRITE_SOURCES = {
  lpc_animals: {
    id: 'lpc_animals',
    name: 'LPC Bears, Deer, Lions and More',
    url: 'https://opengameart.org/content/lpc-bears-deer-lions-and-more',
    license: 'CC-BY-4.0',
    attributionRequired: true,
    commercialUseAllowed: true,
    redistributionAllowed: 'conditional',
    notes: 'Primary free base set; some included assets may be CC0.',
  },
  lpc_wolf: {
    id: 'lpc_wolf',
    name: 'LPC Wolf Animation',
    url: 'https://opengameart.org/content/lpc-wolf-animation',
    license: 'Mixed',
    attributionRequired: true,
    commercialUseAllowed: true,
    redistributionAllowed: 'conditional',
    notes: 'Verify selected sprite sub-license before shipping.',
  },
  toffeecraft_mega: {
    id: 'toffeecraft_mega',
    name: 'Animal Mega Pack (ToffeeCraft)',
    url: 'https://toffeecraft.itch.io/animal-mega-pack',
    license: 'Commercial-Custom',
    attributionRequired: false,
    commercialUseAllowed: true,
    redistributionAllowed: false,
    notes: 'Commercial use allowed under pack terms; no raw asset redistribution.',
  },
  finalbossblues_animals2: {
    id: 'finalbossblues_animals2',
    name: 'Animals Sprite Pack 2 (finalbossblues)',
    url: 'https://finalbossblues.itch.io/animals-2',
    license: 'Commercial-Custom',
    attributionRequired: false,
    commercialUseAllowed: true,
    redistributionAllowed: false,
    notes: 'Royalty-free use in projects; verify no-resale/no-redistribution terms.',
  },
  oga_octopus: {
    id: 'oga_octopus',
    name: 'Pixel Art Octopus Sprites (OpenGameArt)',
    url: 'https://opengameart.org/content/pixel-art-octopus-sprites',
    license: 'Unknown',
    attributionRequired: true,
    commercialUseAllowed: true,
    redistributionAllowed: 'conditional',
    notes: 'Explicit license must be confirmed from asset package before production ship.',
  },
  pixellab_generated: {
    id: 'pixellab_generated',
    name: 'PixelLab Generated Sprites',
    url: 'https://www.pixellab.ai/',
    license: 'Generated-Ownership',
    attributionRequired: false,
    commercialUseAllowed: true,
    redistributionAllowed: true,
    notes: 'Ownership/commercial rights follow current platform terms.',
  },
  twemoji_preview: {
    id: 'twemoji_preview',
    name: 'Twemoji (Preview Idle Set)',
    url: 'https://github.com/twitter/twemoji',
    license: 'CC-BY-4.0',
    attributionRequired: true,
    commercialUseAllowed: true,
    redistributionAllowed: 'conditional',
    notes: 'Temporary idle-only roster coverage for phase 3.5 integration and visual QA.',
  },
} as const satisfies Record<string, SpriteSource>;

export type SpriteSourceId = keyof typeof SPRITE_SOURCES;
