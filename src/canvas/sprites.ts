// 16x16 Neo-Pixel Art sprite definitions on a strict warm cozy palette.
// Easily replaceable by external PNG spritesheets later via the same SpriteId interface.

export type SpriteId =
  | 'seed'
  | 'sprout'
  | 'wheat'
  | 'apple'
  | 'berry'
  | 'bee'
  | 'butterfly'
  | 'windmill'
  | 'tree_terroir'
  | 'tree_golden'
  | 'tree_celestial';

const PALETTE: Record<string, string> = {
  '.': '',
  k: '#3a2618', // warm dark ink outline
  d: '#6b4226', // dark soil / bark
  m: '#8f5b34', // medium wood / soil
  l: '#b88252', // light wood
  g: '#4d803e', // dark leaf green
  G: '#72ad50', // mid leaf green
  h: '#9ed16b', // highlight leaf green
  y: '#d99626', // deep wheat gold
  Y: '#f4c84b', // bright wheat gold
  w: '#fff2b2', // sunlit gold highlight
  r: '#c43e3b', // deep apple red
  R: '#e85b4f', // bright apple red
  p: '#6e3f94', // deep berry purple
  P: '#9f6bd1', // bright berry purple
  v: '#d2b0f5', // berry highlight
  s: '#cfc0a8', // stone shadow
  S: '#ece2cf', // warm stone wall
  t: '#b85337', // terracotta roof
  T: '#d96b43', // terracotta highlight
  b: '#e8f6ff', // bee wing white-blue
  c: '#4cc9f0', // celestial glow cyan
  C: '#baf2ff', // celestial starlight
};

const SPRITES: Record<SpriteId, string[]> = {
  seed: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '.......kk.......',
    '......khhk......',
    '.......kGk......',
    '.....kkkkkk.....',
    '....kmmmmmmk....',
    '...kdmddddmdk...',
    '...kddddddddk...',
    '....kkkkkkkk....',
    '................',
  ],
  sprout: [
    '................',
    '................',
    '................',
    '....kkk..kkk....',
    '...khhhk.khhk...',
    '...kGhhk.kGhk...',
    '....kgGk.kGgk...',
    '.....kGkkGgk....',
    '......kGGgk.....',
    '.......kGk......',
    '.....kkkgkkk....',
    '....kmmmmmmk....',
    '...kddddddddk...',
    '....kkkkkkkk....',
    '................',
    '................',
  ],
  wheat: [
    '.....kk..kk.....',
    '....kwwkkwwk....',
    '...kYYwkYYwk....',
    '..kkYYykYYyk....',
    '.kwwkYykkYyk.kk.',
    '.kYYwkYkkYyk.kwk',
    '..kYYykYkyyk.kYk',
    '...kYykYkyykkYyk',
    '...kYykYkyykYyk.',
    '....kykykyykyk..',
    '....kykykyykyk..',
    '....kGkykGykGk..',
    '...kGGkGkGGkGk..',
    '....kkkkkkkkkk..',
    '................',
    '................',
  ],
  apple: [
    '.....kkkkkk.....',
    '...kkGGGGGGkk...',
    '..kGGhGGkkGGGk..',
    '.kGGhGGkRRkGGGk.',
    '.kGGkkGkRrkGGGk.',
    'kGGkRRkGGkkGGGGk',
    'kGGkRrkGkRRkGGGk',
    'kGGGkkGGkRrkGGGk',
    '.kGGGGGGGkkGGGk.',
    '.kggGGGGGGGGggk.',
    '..kkggggggggkk..',
    '....kkkddkkk....',
    '......kddk......',
    '.....kddddk.....',
    '.....kkkkkk.....',
    '................',
  ],
  berry: [
    '................',
    '....kkkkkkkk....',
    '..kkGGhGGhGGkk..',
    '.kGGhGkkGGkkGGk.',
    '.kGGGkPvkkPvkGk.',
    'kGGkkGPpkGPpkGGk',
    'kGkPvkGGkkGGkGGk',
    'kGkPpkGkPvkGGGGk',
    '.kGkkGGkPpkGGgk.',
    '.kggGGGGkkGGggk.',
    '..kgggGGGGgggk..',
    '...kkggggggkk...',
    '.....kkkkkk.....',
    '................',
    '................',
    '................',
  ],
  bee: [
    '................',
    '................',
    '.....kkk.kkk....',
    '....kbbbkbbbk...',
    '....kbbbkbbbk...',
    '....kkkkkkkkk...',
    '...kYYkYYkYYkk..',
    '..kYkwkYYkYYkYk.',
    '..kYYkkYYkYYkYk.',
    '..kYYkkYYkYYkk..',
    '...kYYkYYkYYk...',
    '....kkkkkkkk....',
    '................',
    '................',
    '................',
    '................',
  ],
  butterfly: [
    '................',
    '................',
    '..kkk......kkk..',
    '.kwwwk....kwwwk.',
    'kwYYwwk..kwwYYwk',
    'kYTTYwk..kwYTTYk',
    '.kYYwwkkkkwwYYk.',
    '..kkkYkkkkYkkk..',
    '..kYYwkkkkwYYk..',
    '.kwYYwk..kwYYwk.',
    '..kYYk....kYYk..',
    '...kk......kk...',
    '................',
    '................',
    '................',
    '................',
  ],
  windmill: [
    '......kkkk......',
    '.....kTTTTk.....',
    '....kTTttTTk....',
    '...kTttttttTk...',
    '...kkkkkkkkkk...',
    '....kSSSSSSk....',
    '....kSSkkSSk....',
    '....kSSddSSk....',
    '...kSSddddSSk...',
    '...kSSskksSSk...',
    '...kSSsSSsSSk...',
    '..kSSSskksSSSk..',
    '..kSSssddssSSk..',
    '..kSSssddssSSk..',
    '..kkkkkkkkkkkk..',
    '................',
  ],
  tree_terroir: [
    '....kkkkkkkk....',
    '..kkGGhGGhGGkk..',
    '.kGGhhGGGGhhGGk.',
    '.kGGGkRRkGGGGgk.',
    'kGGGGkRrkGGGGGgk',
    'kGGkRRkGGGGGGGGk',
    'kGGkRrkGGkRRkGGk',
    '.kGGGGGGGkRrkGk.',
    '.kggGGGGGGGGggk.',
    '..kkggggggggkk..',
    '.....kkddkk.....',
    '......kmdk......',
    '......kmdk......',
    '.....kmddmk.....',
    '....kkkkkkkk....',
    '................',
  ],
  tree_golden: [
    '....kkkkkkkk....',
    '..kkYYwYYwYYkk..',
    '.kYYwwYYYYwwYYk.',
    '.kYYYkTTkYYYYyk.',
    'kYYYYkTtkYYYYYyk',
    'kYYkwwkYYYYYYYYk',
    'kYYkYYkYYkTTkYYk',
    '.kYYYYYYYkTtkYk.',
    '.kyyYYYYYYYYyyk.',
    '..kkyyyyyyyykk..',
    '.....kkddkk.....',
    '......kmdk......',
    '......kmdk......',
    '.....kmddmk.....',
    '....kkkkkkkk....',
    '................',
  ],
  tree_celestial: [
    '....kkkkkkkk....',
    '..kkPPvPPvPPkk..',
    '.kPPvvPPPPvvPPk.',
    '.kPPPkCCkPPPPpk.',
    'kPPPPkCckPPPPPpk',
    'kPPkCCkPPPPPPPPk',
    'kPPkCckPPkCCkPPk',
    '.kPPPPPPPkCckPk.',
    '.kppPPPPPPPPppk.',
    '..kkppppppppkk..',
    '.....kkddkk.....',
    '......kcdk......',
    '......kmdk......',
    '.....kmddmk.....',
    '....kkkkkkkk....',
    '................',
  ],
};

const spriteCache = new Map<SpriteId, HTMLCanvasElement>();

export function getSpriteCanvas(id: SpriteId): HTMLCanvasElement {
  const existing = spriteCache.get(id);
  if (existing) return existing;

  const grid = SPRITES[id];
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let y = 0; y < grid.length; y++) {
      const row = grid[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        const color = PALETTE[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  spriteCache.set(id, canvas);
  return canvas;
}
