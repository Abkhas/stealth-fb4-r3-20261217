// The 20 cover kinds the campaign places, each a named hiding place with its own look:
// a fill colour, an accent and a shape hint the renderer draws.
import { COVER_KINDS } from './config.js';

export const COVER_STYLES = [
  { kind: 'seed tray', fill: '#6b4f33', accent: '#a9814f', shape: 'tray' },
  { kind: 'watering cart', fill: '#4a6b5a', accent: '#8fc7a6', shape: 'cart' },
  { kind: 'fern bank', fill: '#2d6b46', accent: '#5aa86f', shape: 'fern' },
  { kind: 'orchard wall', fill: '#5b4a3a', accent: '#8a7355', shape: 'wall' },
  { kind: 'stone trough', fill: '#6e776d', accent: '#a9b3a6', shape: 'trough' },
  { kind: 'glass pane', fill: '#3f6b78', accent: '#9fd7e0', shape: 'pane' },
  { kind: 'potting bench', fill: '#7a5a3a', accent: '#c09a62', shape: 'bench' },
  { kind: 'vine curtain', fill: '#3b6b3f', accent: '#7fb06a', shape: 'vine' },
  { kind: 'cold frame', fill: '#5a6a72', accent: '#a8c0c8', shape: 'frame' },
  { kind: 'tool rack', fill: '#584a3c', accent: '#a08a6a', shape: 'rack' },
  { kind: 'moss block', fill: '#4b6b3a', accent: '#86a65e', shape: 'moss' },
  { kind: 'rain barrel', fill: '#5a4636', accent: '#9a7a52', shape: 'barrel' },
  { kind: 'herb stall', fill: '#6b5a3a', accent: '#b09a5e', shape: 'stall' },
  { kind: 'compost bay', fill: '#4a3a2c', accent: '#7a5e42', shape: 'bay' },
  { kind: 'grafting table', fill: '#755538', accent: '#b08a55', shape: 'table' },
  { kind: 'crate stack', fill: '#6a4e30', accent: '#a07c4c', shape: 'crate' },
  { kind: 'fish tank', fill: '#2f5a66', accent: '#7fc0cc', shape: 'tank' },
  { kind: 'shade sail', fill: '#3a4a5a', accent: '#8aa2b8', shape: 'sail' },
  { kind: 'knot garden', fill: '#4a6b3a', accent: '#88aa5c', shape: 'knot' },
  { kind: 'lantern post', fill: '#4a4038', accent: '#d8c070', shape: 'lantern' },
];

if (COVER_STYLES.length !== COVER_KINDS.length) {
  throw new Error('cover kinds and cover styles disagree');
}

const BY_KIND = new Map(COVER_STYLES.map((style) => [style.kind, style]));

export function coverStyle(kind) {
  return BY_KIND.get(kind) ?? COVER_STYLES[0];
}

/** The kinds a level of difficulty d can place: easy levels use the first few, later ones all. */
export function coverKindsFor(difficulty) {
  const n = Math.min(COVER_KINDS.length, 5 + Math.round(difficulty * (COVER_KINDS.length - 5)));
  return COVER_KINDS.slice(0, n);
}
