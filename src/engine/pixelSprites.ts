import { ELEMENTS } from '../data/elements';
import type { ElementId, MonsterSpriteId } from '../types';

export type SpriteId = 'hero_knight' | MonsterSpriteId;

interface SpriteDefinition {
  palette: Record<string, string>;
  frames: [string[], string[]];
  scale: number;
}

/**
 * High-detail dark-fantasy pixel art sprites (2-frame idle animations).
 * - Hero Knight: 32x44 full-plate knight with 6-tone steel shading, heater shield & diagonal longsword.
 * - Normal Monsters: 24x24 detailed sprites.
 * - Bosses: 28x28 imposing detailed sprites.
 */
const SPRITES: Partial<Record<SpriteId, SpriteDefinition>> & { hero_knight: SpriteDefinition } = {
  hero_knight: {
    scale: 2.25,
    palette: {
      K: '#0d0f1f',
      W: '#f2f7ff',
      L: '#c2d1e6',
      S: '#889bb8',
      M: '#556785',
      D: '#2e3852',
      P: '#6f84ab',
      Q: '#3f4d70',
      G: '#e0ab43',
      O: '#8f601d',
    },
    frames: [
      [
        '..........KKKK..................',
        '........KKPPLPK.................',
        '.......KPPPLLLPK................',
        '......KQQPKKPPQK................',
        '.......KK..KKK..................',
        '..........KSSSKK................',
        '.........KSLLWWLK...............',
        '........KSMLLLLSLK..............',
        '........KMSLLLLLLK..............',
        '........KDKWKKKKKK..............',
        '........KDMLLKLLMK..............',
        '........KDMLLKLLMK..............',
        '........KDDSSKSSDK..............',
        '.......KKDMMMMMMDKK.............',
        '.....KKLLSKSSSSKSLLKK...........',
        '....KLLWLLKSSLLKLLWLK...........',
        '...KLLSSSLKSLLSKSSSMK...........',
        '...KSMMMMDKLLLLKMDMMKK.KK.......',
        '...KDDDDDKSSSSSSKDDKKKWWLK......',
        '...KSMMMKKSSLLSSKKDKLLWWLK......',
        '..KSLSSSKKSMMMMSSKDKLMLLSK......',
        '..KSMMMDKKSSSSSSSKDKLMLLSK......',
        '..KDDDDDKKSMMMMSSKDKLMWLSK......',
        '..KSLSSDKKDDSSSDDKDKLMLLSK......',
        '..KSMMMKKKSSLLSSKKDKLMLLSK......',
        '..KSSLLKKKSMGGMSKKDKLMLLSK......',
        'KKKSSLMKKKDMGGMDKKDKLMLLSK......',
        'KGKKSSMKKKDDGGDDKKDKLMSSSK......',
        '.KGKSMMKKKSSMMSSKKDKLDSSMK......',
        '..KOGKKKKKSSSSSSKKDKLDMMK.......',
        '...KOGKLLSKSSSSKSMKKKDDK........',
        '....KKKWWLLKSSSKDMKK.KK.........',
        '......KSSWWLLKMKDMK.............',
        '......KSMMKWWLLKSMK.............',
        '......KDDMKDKWWLLK..............',
        '......KSSMK.KSSWWLLK............',
        '......KSMMK.KSMMKWWLLK..........',
        '......KDDMK.KDDMK.KWWLK.........',
        '......KSSMK.KSSMK..KKK..........',
        '......KSMMK.KSMMK...............',
        '......KDDMK.KDDMK...............',
        '.....KDDDDK.KDDDDK..............',
        '.....KKKKKK.KKKKKK..............',
        '................................',
      ],
      [
        '................................',
        '.........KKKK...................',
        '.......KKPPLPK..................',
        '......KPPPLLLPK.................',
        '......KQQPKKPPQK................',
        '.......KK..KKK..................',
        '..........KSSSKK................',
        '.........KSLLWWLK...............',
        '........KSMLLLLSLK..............',
        '........KMSLLLLLLK..............',
        '........KDKWKKKKKK..............',
        '........KDMLLKLLMK..............',
        '........KDMLLKLLMK..............',
        '........KDDSSKSSDK..............',
        '.......KKDMMMMMMDKK.............',
        '.....KKLLSKSSSSKSLLKK...........',
        '....KLLWLLKSSLLKLLWLK..KK.......',
        '...KLLSSSLKSLLSKSSSMKKWWLK......',
        '...KSMMMMDKLLLLKMDMMKLLWWLK.....',
        '...KDDDDDKSSSSSSKDDKKLMLLSK.....',
        '...KSMMMKKSSLLSSKKDKKLMLLSK.....',
        '..KSLSSSKKSMMMMSSKDKKLMWLSK.....',
        '..KSMMMDKKSSSSSSSKDKKLMLLSK.....',
        '..KDDDDDKKSMMMMSSKDKKLMLLSK.....',
        '..KSLSSDKKDDSSSDDKDKKLMLLSK.....',
        '..KSMMMKKKSSLLSSKKDKKLMLLSK.....',
        'KKKSSLLKKKSMGGMSKKDKKLMSSSK.....',
        'KGKKSSMKKKDMGGMDKKDKKLDSSMK.....',
        '.KGKSMMKKKDDGGDDKKDKKLDMMK......',
        '..KOGKKKKKSSMMSSKKDKKKDDK.......',
        '...KOGKLLSKSSSSKSMKK..KK........',
        '....KKKWWLLKSSSKDMKK............',
        '......KSSWWLLKMKDMK.............',
        '......KSMMKWWLLKSMK.............',
        '......KDDMKDKWWLLK..............',
        '......KSSMK.KSSWWLLK............',
        '......KSMMK.KSMMKWWLLK..........',
        '......KDDMK.KDDMK.KWWLK.........',
        '......KSSMK.KSSMK..KKK..........',
        '......KSMMK.KSMMK...............',
        '......KDDMK.KDDMK...............',
        '.....KDDDDK.KDDDDK..............',
        '.....KKKKKK.KKKKKK..............',
        '................................',
      ],
    ],
  },
};

const spriteCache = new Map<string, HTMLCanvasElement>();
const pngSpriteCache = new Map<SpriteId, { normal: HTMLCanvasElement; flash: HTMLCanvasElement }>();
const elementalSpriteCache = new Map<string, HTMLCanvasElement>();
const pngLoadStarted = new Set<SpriteId>();
const CUSTOM_SPRITE_STORAGE_KEY = 'lexicon_blade_custom_sprites_v3';

export interface CustomSpritePixelData {
  width: number;
  height: number;
  /** Two frames, each a flat array of hex colors or '' for transparent */
  frames: [string[], string[]];
}

function requestPngSprite(id: SpriteId): void {
  if (pngLoadStarted.has(id) || typeof Image === 'undefined') return;
  pngLoadStarted.add(id);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const normal = document.createElement('canvas');
    normal.width = img.naturalWidth;
    normal.height = img.naturalHeight;
    const nctx = normal.getContext('2d');
    if (nctx) {
      nctx.imageSmoothingEnabled = false;
      nctx.drawImage(img, 0, 0);
    }

    const flash = document.createElement('canvas');
    flash.width = img.naturalWidth;
    flash.height = img.naturalHeight;
    const fctx = flash.getContext('2d');
    if (fctx) {
      fctx.imageSmoothingEnabled = false;
      fctx.drawImage(img, 0, 0);
      fctx.globalCompositeOperation = 'source-in';
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(0, 0, flash.width, flash.height);
    }

    pngSpriteCache.set(id, { normal, flash });
  };
  img.src = `./sprites/${id}.png`;
}

// Preload all HD PNG sprites eagerly
const ALL_SPRITE_IDS: SpriteId[] = [
  'hero_knight',
  'dire_wolf',
  'spore_cap',
  'snap_vine',
  'mycelium_king',
  'lantern_gourd',
  'mandrake_shrieker',
  'hollow_harvester',
  'nightshade_bloom',
  'bark_stalker',
  'blight_treant',
  'crystal_spider',
  'venom_scorpion',
  'blade_mantis',
  'dread_bat',
  'tusk_boar',
  'stone_gargoyle',
  'shell_snail',
  'frost_wraith',
  'hornet_stinger',
  'bog_toad',
  'plague_rat',
];
if (typeof window !== 'undefined') {
  for (const id of ALL_SPRITE_IDS) requestPngSprite(id);
}

/**
 * Recolors a 16-bit PNG sprite cleanly into one of the 5 Elemental palettes
 * while keeping dark 1px outlines crisp and remapping glowing eyes/runes to the element's glow color.
 */
export function buildElementalCanvas(source: HTMLCanvasElement, element: ElementId): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = source.width;
  out.height = source.height;
  const ctx = out.getContext('2d');
  if (!ctx) return source;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0);
  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const d = imgData.data;
  const meta = ELEMENTS[element];
  const ramp = meta.ramp;
  const [gr, gg, gb] = meta.glowRgb;

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a < 120) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];

    // 1. Preserve crisp dark 16-bit outline
    if (r < 34 && g < 26 && b < 34) continue;

    // 2. Preserve pure ivory/white fangs & specular highlights
    if (r > 238 && g > 232 && b > 215) continue;

    // 3. Remap glowing yellow/orange/cyan runes & eyes to the element's signature glow
    const isBrightWarmGlow = r > 225 && g > 170 && b < 115;
    const isBrightCyanGlow = b > 215 && g > 215 && r < 125;
    if (isBrightWarmGlow || isBrightCyanGlow) {
      d[i] = gr;
      d[i + 1] = gg;
      d[i + 2] = gb;
      continue;
    }

    // 4. Luminance-mapped 5-step elemental palette swap (74% elemental ramp + 26% original detail)
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const idx = Math.min(4, Math.max(0, Math.floor(lum * 5)));
    const [tr, tg, tb] = ramp[idx];
    d[i] = Math.round(tr * 0.76 + r * 0.24);
    d[i + 1] = Math.round(tg * 0.76 + g * 0.24);
    d[i + 2] = Math.round(tb * 0.76 + b * 0.24);
  }

  ctx.putImageData(imgData, 0, 0);

  // 5. Add distinct Elemental Pixel Accessories (silhouette differentiators!)
  const w = out.width;
  const h = out.height;
  const px = 3; // matches 16-bit 3x3 pixel grid
  const drawBlock = (bx: number, by: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(bx), Math.round(by), px, px);
  };

  if (element === 'holy') {
    // Floating golden pixel halo ring near top-center!
    const cx = Math.floor(w / 2);
    for (let dx = -4; dx <= 4; dx++) {
      drawBlock(cx + dx * px, px, Math.abs(dx) <= 1 ? '#fff7c2' : '#ffd54f');
    }
    drawBlock(cx - 5 * px, 2 * px, '#d49a2a');
    drawBlock(cx + 5 * px, 2 * px, '#d49a2a');
  } else if (element === 'fire') {
    // Flickering flame tongues rising from top/shoulders
    const cx = Math.floor(w / 2);
    drawBlock(cx - 2 * px, 0, '#ff5d38');
    drawBlock(cx - 2 * px, px, '#ffd54f');
    drawBlock(cx + px, 0, '#ff8838');
    drawBlock(cx + px, px, '#fff099');
    drawBlock(px, Math.floor(h * 0.3), '#ff5d38');
    drawBlock(w - 2 * px, Math.floor(h * 0.25), '#ffd54f');
  } else if (element === 'water') {
    // Jagged floating frost crystal shards around sides
    drawBlock(px, Math.floor(h * 0.18), '#c4f8ff');
    drawBlock(2 * px, Math.floor(h * 0.18) - px, '#38d9ff');
    drawBlock(w - 2 * px, Math.floor(h * 0.22), '#c4f8ff');
    drawBlock(w - 3 * px, Math.floor(h * 0.22) - px, '#38d9ff');
  } else if (element === 'shadow') {
    // Floating dark-void wisps & glowing violet embers
    drawBlock(px, Math.floor(h * 0.14), '#b25cff');
    drawBlock(2 * px, Math.floor(h * 0.14) + px, '#27143b');
    drawBlock(w - 2 * px, Math.floor(h * 0.18), '#e85cff');
    drawBlock(w - 3 * px, Math.floor(h * 0.18) + px, '#27143b');
  } else if (element === 'earth') {
    // Orbiting mossy rock/leaf pixel shards
    drawBlock(px, Math.floor(h * 0.26), '#68cf5b');
    drawBlock(2 * px, Math.floor(h * 0.26) + px, '#7d6338');
    drawBlock(w - 2 * px, Math.floor(h * 0.24), '#a8f078');
    drawBlock(w - 3 * px, Math.floor(h * 0.24) + px, '#5c4628');
  }

  return out;
}

export function getHdSpriteCanvas(
  id: SpriteId,
  flashWhite = false,
  element?: ElementId,
): HTMLCanvasElement | null {
  if (loadCustomSprites()[id]) return null;
  requestPngSprite(id);
  const entry = pngSpriteCache.get(id);
  if (!entry) return null;
  if (flashWhite) return entry.flash;
  if (!element) return entry.normal;

  const key = `${id}_${element}`;
  const cached = elementalSpriteCache.get(key);
  if (cached) return cached;

  const colored = buildElementalCanvas(entry.normal, element);
  elementalSpriteCache.set(key, colored);
  return colored;
}

export function loadCustomSprites(): Partial<Record<SpriteId, CustomSpritePixelData>> {
  try {
    const raw = localStorage.getItem(CUSTOM_SPRITE_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Partial<Record<SpriteId, CustomSpritePixelData>>;
  } catch {
    // ignore
  }
  return {};
}

export function saveCustomSprite(id: SpriteId, data: CustomSpritePixelData): void {
  const all = loadCustomSprites();
  all[id] = data;
  try {
    localStorage.setItem(CUSTOM_SPRITE_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
  for (const key of spriteCache.keys()) {
    if (key.startsWith(`${id}_`)) spriteCache.delete(key);
  }
}

export function resetCustomSprite(id: SpriteId): void {
  const all = loadCustomSprites();
  delete all[id];
  try {
    localStorage.setItem(CUSTOM_SPRITE_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
  for (const key of spriteCache.keys()) {
    if (key.startsWith(`${id}_`)) spriteCache.delete(key);
  }
}

function getFallbackDef(id: SpriteId): SpriteDefinition {
  const map = SPRITES as Partial<Record<SpriteId, SpriteDefinition>>;
  return map[id] ?? SPRITES.hero_knight;
}

export function getEditableSpriteData(id: SpriteId): {
  width: number;
  height: number;
  frames: [string[], string[]];
  paletteColors: string[];
} {
  const def = getFallbackDef(id);
  const paletteColors = Array.from(new Set(Object.values(def.palette)));
  const custom = loadCustomSprites()[id];
  if (custom) {
    return { ...custom, paletteColors };
  }

  const height = def.frames[0].length;
  const width = Math.max(...def.frames[0].map((r) => r.length));

  const decodeFrame = (rows: string[]): string[] => {
    const pixels: string[] = new Array(width * height).fill('');
    for (let y = 0; y < height; y++) {
      const row = rows[y] ?? '';
      for (let x = 0; x < width; x++) {
        const ch = row[x];
        if (!ch || ch === '.' || ch === ' ') continue;
        const color = def.palette[ch.toUpperCase()];
        if (color) pixels[y * width + x] = color;
      }
    }
    return pixels;
  };

  return {
    width,
    height,
    frames: [decodeFrame(def.frames[0]), decodeFrame(def.frames[1])],
    paletteColors,
  };
}

export function getSpriteCanvas(id: SpriteId, frameIndex: 0 | 1, flashWhite = false): HTMLCanvasElement {
  const key = `${id}_${frameIndex}_${flashWhite ? 'flash' : 'norm'}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const custom = loadCustomSprites()[id];
  if (custom) {
    const canvas = document.createElement('canvas');
    canvas.width = custom.width;
    canvas.height = custom.height;
    const ctx = canvas.getContext('2d');
    const pixels = custom.frames[frameIndex];
    if (ctx && pixels) {
      for (let y = 0; y < custom.height; y++) {
        for (let x = 0; x < custom.width; x++) {
          const color = pixels[y * custom.width + x];
          if (!color) continue;
          ctx.fillStyle = flashWhite ? '#ffffff' : color;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    spriteCache.set(key, canvas);
    return canvas;
  }

  const def = getFallbackDef(id);
  const rows = def.frames[frameIndex];
  const height = rows.length;
  const width = Math.max(...rows.map((r) => r.length));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    for (let y = 0; y < height; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const color = def.palette[ch.toUpperCase()];
        if (!color) continue;
        ctx.fillStyle = flashWhite ? '#ffffff' : color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function getSpriteScale(id: SpriteId): number {
  return getFallbackDef(id).scale;
}
