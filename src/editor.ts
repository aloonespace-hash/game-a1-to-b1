import { ELEMENTS } from './data/elements';
import { MONSTER_TEMPLATES } from './data/monsters';
import {
  buildElementalCanvas,
  getEditableSpriteData,
  loadCustomSprites,
  resetCustomSprite,
  saveCustomSprite,
  type SpriteId,
} from './engine/pixelSprites';
import type { ElementId } from './types';

type ToolMode = 'draw' | 'erase' | 'fill' | 'pick';
type FilterElement = 'all' | ElementId;

interface RosterItem {
  key: string;
  spriteId: SpriteId;
  element?: ElementId;
  name: string;
  tag: string;
  borderColor?: string;
  isBoss?: boolean;
}

const ROSTER: RosterItem[] = [
  {
    key: 'hero_knight',
    spriteId: 'hero_knight',
    name: 'Hiệp Sĩ',
    tag: '🛡️ Nhân vật chính',
    borderColor: '#38e8ff',
  },
  ...MONSTER_TEMPLATES.map((m) => {
    const el = ELEMENTS[m.element];
    return {
      key: m.id,
      spriteId: m.spriteId,
      element: m.element,
      name: m.nameVi,
      tag: m.isBoss ? `👑 Boss ${el.icon} ${el.nameVi}` : `${el.icon} ${el.nameVi} • ${m.baseHp}HP`,
      borderColor: el.badgeBorder,
      isBoss: m.isBoss,
    };
  }),
];

const bestiaryGrid = document.getElementById('bestiary-grid')!;
const drawCanvas = document.getElementById('draw-canvas') as HTMLCanvasElement;
const drawCtx = drawCanvas.getContext('2d')!;
const previewCanvas = document.getElementById('preview-canvas') as HTMLCanvasElement;
const previewCtx = previewCanvas.getContext('2d')!;

const editingLabel = document.getElementById('editing-label')!;
const previewName = document.getElementById('preview-name')!;
const previewSize = document.getElementById('preview-size')!;
const colorPicker = document.getElementById('color-picker') as HTMLInputElement;
const colorHex = document.getElementById('color-hex')!;
const paletteGrid = document.getElementById('palette-grid')!;
const statusToast = document.getElementById('status-toast')!;
const uploadInput = document.getElementById('input-upload-png') as HTMLInputElement;

let activeFilter: FilterElement = 'all';
let currentItem: RosterItem = ROSTER[0];
let width = 28;
let height = 28;
let pixels: string[] = [];
let activeTool: ToolMode = 'draw';
let activeColor = '#38e8ff';
let showGrid = true;
let isPointerDown = false;
let animTick = 0;
let previewSkillTimer = 0;

// Cache raw loaded base PNGs so generating all 45 elemental thumbnails is instantaneous
const rawImageCache = new Map<SpriteId, HTMLImageElement>();

function loadBaseImage(spriteId: SpriteId): Promise<HTMLImageElement> {
  const existing = rawImageCache.get(spriteId);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      rawImageCache.set(spriteId, img);
      resolve(img);
    };
    img.onerror = reject;
    img.src = `./sprites/${spriteId}.png?t=${Date.now()}`;
  });
}

function getElementalThumbDataUrl(img: HTMLImageElement, element?: ElementId): string {
  const base = document.createElement('canvas');
  base.width = img.naturalWidth;
  base.height = img.naturalHeight;
  const bctx = base.getContext('2d')!;
  bctx.imageSmoothingEnabled = false;
  bctx.drawImage(img, 0, 0);
  const finalCanvas = element ? buildElementalCanvas(base, element) : base;
  return finalCanvas.toDataURL('image/png');
}

function showToast(msg: string): void {
  statusToast.textContent = msg;
  window.setTimeout(() => {
    if (statusToast.textContent === msg) statusToast.textContent = '';
  }, 3000);
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function setColor(hex: string): void {
  activeColor = hex.toLowerCase();
  colorPicker.value = activeColor;
  colorHex.textContent = activeColor;
  document.querySelectorAll<HTMLButtonElement>('.swatch').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.color?.toLowerCase() === activeColor);
  });
}

function setTool(tool: ToolMode): void {
  activeTool = tool;
  document.querySelectorAll<HTMLButtonElement>('.tool-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === tool);
  });
}

function renderBestiaryGrid(): void {
  bestiaryGrid.innerHTML = '';
  const customs = loadCustomSprites();

  const filtered = ROSTER.filter((item) => {
    if (activeFilter === 'all') return true;
    return item.element === activeFilter;
  });

  for (const item of filtered) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bestiary-slot';
    if (item.key === currentItem.key) btn.classList.add('selected');
    if (item.borderColor && item.key !== currentItem.key) {
      btn.style.borderColor = item.borderColor;
    }

    const img = document.createElement('img');
    img.className = 'slot-thumb';
    img.alt = item.name;

    const custom = !item.element ? customs[item.spriteId] : undefined;
    if (custom) {
      const c = document.createElement('canvas');
      c.width = custom.width;
      c.height = custom.height;
      const ctx = c.getContext('2d')!;
      const arr = custom.frames[0];
      for (let y = 0; y < custom.height; y++) {
        for (let x = 0; x < custom.width; x++) {
          const col = arr[y * custom.width + x];
          if (!col) continue;
          ctx.fillStyle = col;
          ctx.fillRect(x, y, 1, 1);
        }
      }
      img.src = c.toDataURL('image/png');
    } else {
      void loadBaseImage(item.spriteId).then((loaded) => {
        img.src = getElementalThumbDataUrl(loaded, item.element);
      });
    }

    const nameEl = document.createElement('span');
    nameEl.className = 'slot-name';
    nameEl.textContent = item.name;

    const tagEl = document.createElement('span');
    tagEl.className = `slot-tag ${item.isBoss ? 'boss' : ''}`;
    tagEl.textContent = item.tag;

    btn.append(img, nameEl, tagEl);
    btn.addEventListener('click', () => {
      void selectItem(item);
    });
    bestiaryGrid.appendChild(btn);
  }
}

function extractPaletteFromPixels(pxArr: string[]): string[] {
  const counts = new Map<string, number>();
  for (const c of pxArr) {
    if (!c) continue;
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([hex]) => hex);
}

function renderPalette(colors: string[]): void {
  paletteGrid.innerHTML = '';
  for (const c of colors) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch';
    btn.dataset.color = c;
    btn.style.backgroundColor = c;
    btn.title = c;
    btn.addEventListener('click', () => {
      setColor(c);
      setTool('draw');
    });
    paletteGrid.appendChild(btn);
  }
  if (colors.length > 0) setColor(colors[0]);
}

function configureDrawCanvas(): void {
  const cellPx = Math.max(8, Math.floor(440 / Math.max(width, height)));
  drawCanvas.width = width * cellPx;
  drawCanvas.height = height * cellPx;
  drawCanvas.style.aspectRatio = `${width} / ${height}`;
  previewSize.textContent = `Lưới ${width}×${height} px`;
}

function loadCanvasIntoEditableGrid(sourceCanvas: HTMLCanvasElement, maxDim = 32): void {
  const scale = Math.min(1, maxDim / Math.max(sourceCanvas.width, sourceCanvas.height));
  width = Math.max(12, Math.round(sourceCanvas.width * scale));
  height = Math.max(12, Math.round(sourceCanvas.height * scale));

  const tmp = document.createElement('canvas');
  tmp.width = width;
  tmp.height = height;
  const tctx = tmp.getContext('2d')!;
  tctx.imageSmoothingEnabled = false;
  tctx.drawImage(sourceCanvas, 0, 0, width, height);

  const imgData = tctx.getImageData(0, 0, width, height).data;
  pixels = new Array(width * height).fill('');
  for (let i = 0; i < width * height; i++) {
    const a = imgData[i * 4 + 3];
    if (a >= 120) {
      pixels[i] = rgbToHex(imgData[i * 4], imgData[i * 4 + 1], imgData[i * 4 + 2]);
    }
  }

  configureDrawCanvas();
  renderPalette(extractPaletteFromPixels(pixels));
  renderEditorCanvas();
  renderPreview();
}

async function selectItem(item: RosterItem): Promise<void> {
  currentItem = item;
  editingLabel.textContent = `Đang xem/sửa: ${item.name}`;
  previewName.textContent = item.name;
  renderBestiaryGrid();

  const custom = !item.element ? loadCustomSprites()[item.spriteId] : undefined;
  if (custom) {
    width = custom.width;
    height = custom.height;
    pixels = [...custom.frames[0]];
    configureDrawCanvas();
    renderPalette(extractPaletteFromPixels(pixels));
    renderEditorCanvas();
    renderPreview();
    return;
  }

  try {
    const loaded = await loadBaseImage(item.spriteId);
    const base = document.createElement('canvas');
    base.width = loaded.naturalWidth;
    base.height = loaded.naturalHeight;
    const bctx = base.getContext('2d')!;
    bctx.imageSmoothingEnabled = false;
    bctx.drawImage(loaded, 0, 0);
    const colored = item.element ? buildElementalCanvas(base, item.element) : base;
    loadCanvasIntoEditableGrid(colored, 32);
  } catch {
    const fallback = getEditableSpriteData(item.spriteId);
    width = fallback.width;
    height = fallback.height;
    pixels = [...fallback.frames[0]];
    configureDrawCanvas();
    renderPalette(fallback.paletteColors);
    renderEditorCanvas();
    renderPreview();
  }
}

function renderEditorCanvas(): void {
  const cw = drawCanvas.width;
  const ch = drawCanvas.height;
  const cellW = cw / width;
  const cellH = ch / height;

  drawCtx.clearRect(0, 0, cw, ch);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = pixels[y * width + x];
      if (!color) continue;
      drawCtx.fillStyle = color;
      drawCtx.fillRect(Math.floor(x * cellW), Math.floor(y * cellH), Math.ceil(cellW), Math.ceil(cellH));
    }
  }

  if (showGrid) {
    drawCtx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    drawCtx.lineWidth = 1;
    for (let x = 0; x <= width; x++) {
      const px = Math.round(x * cellW) + 0.5;
      drawCtx.beginPath();
      drawCtx.moveTo(px, 0);
      drawCtx.lineTo(px, ch);
      drawCtx.stroke();
    }
    for (let y = 0; y <= height; y++) {
      const py = Math.round(y * cellH) + 0.5;
      drawCtx.beginPath();
      drawCtx.moveTo(0, py);
      drawCtx.lineTo(cw, py);
      drawCtx.stroke();
    }
  }
}

function renderPreview(): void {
  previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  previewCtx.imageSmoothingEnabled = false;
  if (!width || !height) return;

  const scale = Math.min((previewCanvas.width - 14) / width, (previewCanvas.height - 14) / height);
  const drawW = Math.round(width * scale);
  const drawH = Math.round(height * scale);
  const lunge = previewSkillTimer > 0 ? Math.round(Math.sin(previewSkillTimer * Math.PI) * 14) : 0;
  const dir = currentItem.spriteId === 'hero_knight' ? 1 : -1;
  const bob = previewSkillTimer > 0 ? 0 : animTick % 2 === 0 ? 0 : 2;
  const offsetX = Math.floor((previewCanvas.width - drawW) / 2) + lunge * dir;
  const offsetY = Math.floor(previewCanvas.height - 4 - drawH + bob);

  const tmp = document.createElement('canvas');
  tmp.width = width;
  tmp.height = height;
  const tctx = tmp.getContext('2d')!;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = pixels[y * width + x];
      if (!c) continue;
      tctx.fillStyle = c;
      tctx.fillRect(x, y, 1, 1);
    }
  }

  previewCtx.drawImage(tmp, offsetX, offsetY, drawW, drawH - bob);

  // Draw elemental skill VFX preview when Test Chiêu is clicked!
  if (previewSkillTimer > 0) {
    const t = 1 - previewSkillTimer;
    const el = currentItem.element;
    if (!el) {
      // Hero slash arc
      previewCtx.strokeStyle = '#38e8ff';
      previewCtx.lineWidth = 4;
      previewCtx.beginPath();
      previewCtx.moveTo(64, 18);
      previewCtx.lineTo(88, 76);
      previewCtx.stroke();
    } else if (el === 'fire') {
      const fx = Math.round(48 - t * 44);
      previewCtx.fillStyle = '#ff5d38';
      previewCtx.fillRect(fx, 40, 16, 16);
      previewCtx.fillStyle = '#ffe46b';
      previewCtx.fillRect(fx + 4, 44, 8, 8);
    } else if (el === 'water') {
      const ix = Math.round(52 - t * 48);
      previewCtx.fillStyle = '#38d9ff';
      previewCtx.fillRect(ix, 32, 22, 4);
      previewCtx.fillRect(ix + 6, 48, 22, 4);
      previewCtx.fillRect(ix + 2, 64, 22, 4);
    } else if (el === 'shadow') {
      previewCtx.strokeStyle = '#c96bff';
      previewCtx.lineWidth = 4;
      previewCtx.beginPath();
      previewCtx.moveTo(22, 0);
      previewCtx.lineTo(12, 44);
      previewCtx.lineTo(26, 96);
      previewCtx.stroke();
    } else if (el === 'holy') {
      previewCtx.fillStyle = 'rgba(255, 224, 102, 0.7)';
      previewCtx.fillRect(10, 0, 24, 96);
    } else if (el === 'earth') {
      const sh = Math.round(Math.sin(t * Math.PI) * 44);
      previewCtx.fillStyle = '#68cf5b';
      previewCtx.fillRect(8, 96 - sh, 10, sh);
      previewCtx.fillRect(22, 96 - Math.round(sh * 0.75), 10, Math.round(sh * 0.75));
    }
  }
}

function floodFill(startX: number, startY: number, replacement: string): void {
  const target = pixels[startY * width + startX];
  if (target === replacement) return;
  const stack: [number, number][] = [[startX, startY]];
  while (stack.length > 0) {
    const [x, y] = stack.pop()!;
    if (x < 0 || y < 0 || x >= width || y >= height) continue;
    const idx = y * width + x;
    if (pixels[idx] !== target) continue;
    pixels[idx] = replacement;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
}

function applyAtPointer(e: PointerEvent): void {
  const rect = drawCanvas.getBoundingClientRect();
  const x = Math.floor(((e.clientX - rect.left) / rect.width) * width);
  const y = Math.floor(((e.clientY - rect.top) / rect.height) * height);
  if (x < 0 || y < 0 || x >= width || y >= height) return;

  const idx = y * width + x;
  if (activeTool === 'draw') {
    pixels[idx] = activeColor;
  } else if (activeTool === 'erase') {
    pixels[idx] = '';
  } else if (activeTool === 'pick') {
    const picked = pixels[idx];
    if (picked) {
      setColor(picked);
      setTool('draw');
    }
    return;
  } else if (activeTool === 'fill') {
    floodFill(x, y, activeColor);
  }
  renderEditorCanvas();
  renderPreview();
}

drawCanvas.addEventListener('pointerdown', (e) => {
  isPointerDown = true;
  drawCanvas.setPointerCapture(e.pointerId);
  applyAtPointer(e);
});

drawCanvas.addEventListener('pointermove', (e) => {
  if (!isPointerDown || activeTool === 'fill' || activeTool === 'pick') return;
  applyAtPointer(e);
});

drawCanvas.addEventListener('pointerup', () => {
  isPointerDown = false;
});

colorPicker.addEventListener('input', () => {
  setColor(colorPicker.value);
  setTool('draw');
});

document.querySelectorAll<HTMLButtonElement>('.tool-btn').forEach((btn) => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool as ToolMode));
});

document.querySelectorAll<HTMLButtonElement>('.el-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.el as FilterElement;
    document.querySelectorAll('.el-tab').forEach((t) => t.classList.remove('active'));
    btn.classList.add('active');
    renderBestiaryGrid();
  });
});

const gridToggleBtn = document.getElementById('btn-grid-toggle')!;
gridToggleBtn.addEventListener('click', () => {
  showGrid = !showGrid;
  gridToggleBtn.classList.toggle('active', showGrid);
  renderEditorCanvas();
});

document.getElementById('btn-save')!.addEventListener('click', () => {
  saveCustomSprite(currentItem.spriteId, { width, height, frames: [[...pixels], [...pixels]] });
  renderBestiaryGrid();
  showToast('✅ Đã lưu chỉnh sửa! Quay lại Game là thấy nhân vật mới ngay.');
});

document.getElementById('btn-reset')!.addEventListener('click', () => {
  resetCustomSprite(currentItem.spriteId);
  void selectItem(currentItem);
  showToast('↩️ Đã khôi phục ảnh gốc.');
});

uploadInput.addEventListener('change', () => {
  const file = uploadInput.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d')!.drawImage(img, 0, 0);
      loadCanvasIntoEditableGrid(c, 32);
      showToast('📤 Đã nạp ảnh của bạn! Bấm "Lưu chỉnh sửa vào Game" để áp dụng.');
    };
    img.src = String(reader.result);
  };
  reader.readAsDataURL(file);
  uploadInput.value = '';
});

document.getElementById('btn-export-png')!.addEventListener('click', () => {
  const out = document.createElement('canvas');
  out.width = width * 5;
  out.height = height * 5;
  const octx = out.getContext('2d')!;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = pixels[y * width + x];
      if (!c) continue;
      octx.fillStyle = c;
      octx.fillRect(x * 5, y * 5, 5, 5);
    }
  }
  const link = document.createElement('a');
  link.download = `${currentItem.key}.png`;
  link.href = out.toDataURL('image/png');
  link.click();
});

document.getElementById('btn-test-skill')!.addEventListener('click', () => {
  previewSkillTimer = 1;
});

void selectItem(ROSTER[0]);
window.setInterval(() => {
  animTick++;
  renderPreview();
}, 420);
window.setInterval(() => {
  if (previewSkillTimer > 0) {
    previewSkillTimer = Math.max(0, previewSkillTimer - 0.08);
    renderPreview();
  }
}, 35);
