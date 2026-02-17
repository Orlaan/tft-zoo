import { getItemDefinition, type ItemId } from './items.js';

interface ItemPalette {
  top: string;
  bottom: string;
  border: string;
  text: string;
}

const COMPONENT_PALETTES: Partial<Record<ItemId, ItemPalette>> = {
  claw: {
    top: '#c94e5a',
    bottom: '#7f2b34',
    border: '#ffd9de',
    text: '#fff7f8',
  },
  shell: {
    top: '#4a8bd6',
    bottom: '#2f4f7f',
    border: '#d3e8ff',
    text: '#f2f8ff',
  },
  feather: {
    top: '#74c6d8',
    bottom: '#3e6f7d',
    border: '#def8ff',
    text: '#f2fdff',
  },
  fang: {
    top: '#ad4f76',
    bottom: '#6b2f48',
    border: '#ffd4e6',
    text: '#fff4f9',
  },
  scale: {
    top: '#3ca38d',
    bottom: '#2a685b',
    border: '#d5fff4',
    text: '#ecfff8',
  },
  horn: {
    top: '#c99e4e',
    bottom: '#775b2b',
    border: '#ffefcc',
    text: '#fff9ec',
  },
};

const DEFAULT_COMPONENT_PALETTE: ItemPalette = {
  top: '#6a7d96',
  bottom: '#45566d',
  border: '#dce8ff',
  text: '#f4f8ff',
};

const FALLBACK_ICON_CACHE = new Map<ItemId, string>();
const RESOLVED_ICON_SOURCE = new Map<ItemId, string>();
const PROBE_CACHE = new Map<string, Promise<boolean>>();

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function getCompletedPalette(itemId: ItemId): ItemPalette {
  const hue = hashString(itemId) % 360;
  return {
    top: `hsl(${hue}, 58%, 48%)`,
    bottom: `hsl(${hue}, 50%, 28%)`,
    border: '#f7c76b',
    text: '#fff5dc',
  };
}

function getItemPalette(itemId: ItemId): ItemPalette {
  const definition = getItemDefinition(itemId);
  if (definition?.tier === 'completed') {
    return getCompletedPalette(itemId);
  }
  return COMPONENT_PALETTES[itemId] ?? DEFAULT_COMPONENT_PALETTE;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getItemLabel(itemId: ItemId): string {
  const short = getItemDefinition(itemId)?.shortLabel ?? itemId.slice(0, 2);
  return short.toUpperCase().slice(0, 2);
}

export function getItemIconAssetCandidates(itemId: ItemId): string[] {
  return [
    `/assets/items/${itemId}.svg`,
    `/assets/sprites/items/${itemId}.svg`,
    `/assets/items/${itemId}.png`,
    `/assets/items/${itemId}.webp`,
    `/assets/sprites/items/${itemId}.png`,
    `/assets/sprites/items/${itemId}.webp`,
  ];
}

export function getItemFallbackIconDataUrl(itemId: ItemId): string {
  const cached = FALLBACK_ICON_CACHE.get(itemId);
  if (cached) return cached;

  const definition = getItemDefinition(itemId);
  const palette = getItemPalette(itemId);
  const label = escapeXml(getItemLabel(itemId));
  const title = escapeXml(definition?.name ?? itemId);
  const gradientId = `item-${itemId.replace(/[^a-z0-9]/gi, '')}`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${title}"><title>${title}</title><defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${palette.top}" /><stop offset="100%" stop-color="${palette.bottom}" /></linearGradient></defs><rect x="4" y="4" width="56" height="56" rx="12" fill="url(#${gradientId})" stroke="${palette.border}" stroke-width="3" /><text x="32" y="37" fill="${palette.text}" font-size="21" font-weight="700" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">${label}</text></svg>`;

  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  FALLBACK_ICON_CACHE.set(itemId, dataUrl);
  return dataUrl;
}

export function getItemIconSourceCandidates(itemId: ItemId): string[] {
  return [...getItemIconAssetCandidates(itemId), getItemFallbackIconDataUrl(itemId)];
}

function probeImage(path: string): Promise<boolean> {
  const cached = PROBE_CACHE.get(path);
  if (cached) return cached;

  const probe = new Promise<boolean>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = path;
  });

  PROBE_CACHE.set(path, probe);
  return probe;
}

export function getItemIconSource(itemId: ItemId): string {
  return RESOLVED_ICON_SOURCE.get(itemId) ?? getItemFallbackIconDataUrl(itemId);
}

export async function resolveItemIconSource(itemId: ItemId): Promise<string> {
  const cached = RESOLVED_ICON_SOURCE.get(itemId);
  if (cached) return cached;

  for (const candidate of getItemIconAssetCandidates(itemId)) {
    if (await probeImage(candidate)) {
      RESOLVED_ICON_SOURCE.set(itemId, candidate);
      return candidate;
    }
  }

  const fallback = getItemFallbackIconDataUrl(itemId);
  RESOLVED_ICON_SOURCE.set(itemId, fallback);
  return fallback;
}
