// Every tuning number, colour and count in one place: the logical playfield, the palette, the
// pace of the clock, the pricing of choices and the campaign's scale arithmetic.

/** The logical playfield the renderer scales to the window. 16:9, so a 1024-wide cover fits. */
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The play screen's layout, in logical pixels: the field, the right rail and the stacked strips. */
export const LAYOUT = {
  header: { x: 0, y: 0, w: 1280, h: 54 },
  headline: { x: 20, y: 62, w: 860, h: 40 },
  field: { x: 20, y: 108, w: 880, h: 488 },
  rail: { x: 912, y: 108, w: 348, h: 488 },
  nearMiss: { x: 0, y: 600, w: 1280, h: 34 },
  footer: { x: 0, y: 638, w: 1280, h: 34 },
  controls: { x: 0, y: 674, w: 1280, h: 26 },
  route: { x: 0, y: 702, w: 1280, h: 18 },
};

/** The inside of the bed, where things stand (the field's own frame is drawn around it). */
export const BED = { x: LAYOUT.field.x + 16, y: LAYOUT.field.y + 16, w: LAYOUT.field.w - 32, h: LAYOUT.field.h - 16 };

/** The greenhouse. */
export const GREENHOUSE = {
  /** Rows of glasshouses (level groups) and the stops (levels) in each: 48 x 8 = 384 levels. */
  rows: 48,
  stopsPerRow: 8,
  /** Medals per level, by grade: S, A, B. 384 x 3 = 1,152. */
  medalsPerLevel: 3,
};

/** The light clock, in seconds. A lamp phase is "lit" (open sky, no safe band) or "shade". */
export const CLOCK = {
  /** One full cycle of the sprinkler/sun schedule. */
  cycle: 12,
  /** The first shade phase begins this long after the level starts. */
  firstShadeAt: 2.5,
  /** A shade phase lasts this long... */
  shade: 3.5,
  /** ...then the open phase this long, before the next shade. */
  open: 5,
};

export const PLAYER = {
  radius: 13,
  walk: 250,
  sneak: 118,
  /** Dash: priced by noise and a short recovery, never by a free safe move. */
  dash: 470,
  dashTime: 0.22,
  dashCost: 2,
  dashNoise: 2,
  carrySlow: 0.88,
};

export const GUARD = {
  radius: 13,
  walk: 78,
  /** Vision cone: range in px and half-angle in radians. */
  range: 255,
  halfAngle: 0.44,
  /** How fast the WARY/interest meter fills when seen, per second, and how fast it cools. */
  fill: 0.85,
  cool: 0.30,
  /** Seconds a guard searches a last-seen spot before returning to its route. */
  search: 6,
  /** Interest that raises the alarm. */
  alarmAt: 100,
};

/** Prices, in the game's currency (crowns), for every route choice. No choice is free. */
export const PRICE = {
  dash: 12,
  waitToll: 9,
  waitTollStep: 6,
  coinNoise: 5,
  cartShove: 20,
  brakeCord: 35,
  brakeCordSeen: 18,
  seen: 26,
};

export const START_CROWNS = 260;

export const PALETTE = {
  backdrop: '#0b1410',
  glass: '#13261d',
  soil: '#2b2620',
  path: '#3d4a3f',
  water: '#1d3b44',
  waterEdge: '#7fd8d1',
  shade: '#0e1a26',
  shadeEdge: '#3d7fb8',
  leaf: '#2d6b46',
  leafLight: '#5aa86f',
  wood: '#6b4f33',
  stone: '#8d968c',
  guard: '#e0533f',
  cone: 'rgba(224, 66, 50, 0.42)',
  coneEdge: '#ff5a3c',
  player: '#f0a93b',
  exit: '#46d17a',
  case: '#ffd166',
  text: '#eef5ef',
  muted: '#9db2a4',
  panel: '#182a22',
  panelLine: '#2e4a3b',
  alarm: '#d6402f',
  wary: '#f0b23b',
  calm: '#57c78a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where progress is kept between visits (this browser only). */
export const SAVE_KEY = 'leap-of-the-glasshouse.save.v1';

/** The 20 cover kinds the campaign places, each a named hiding place. */
export const COVER_KINDS = [
  'seed tray', 'watering cart', 'fern bank', 'orchard wall', 'stone trough',
  'glass pane', 'potting bench', 'vine curtain', 'cold frame', 'tool rack',
  'moss block', 'rain barrel', 'herb stall', 'compost bay', 'grafting table',
  'crate stack', 'fish tank', 'shade sail', 'knot garden', 'lantern post',
];

/** The planters' names, one per row of glasshouses, for the header and almanac. */
export const HOUSES = [
  'Fern House', 'Orchard House', 'Lily House', 'Moss House', 'Vine House', 'Iris House',
  'Citrus House', 'Bamboo House', 'Palm House', 'Bonsai House', 'Rose House', 'Sage House',
];
