import { CAVE_MAPS, type CaveMapDef } from '../data/caveMaps';

export interface CastlevaniaRoomNode {
  kind: 'map' | 'camp';
  mapDef?: CaveMapDef;
  campIndex?: number;
  gx: number; // grid column (0..9)
  gy: number; // grid row (0..26)
  gw: number; // width in cells (1 or 2 for Boss!)
  gh: number; // height in cells (1)
  px: number;
  py: number;
  pw: number;
  ph: number;
}

export class CastlevaniaMapRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private nodes: CastlevaniaRoomNode[] = [];
  private links: { x1: number; y1: number; x2: number; y2: number; tier: number }[] = [];

  private currentFloor = 1;
  private bestFloor = 1;
  private selectedMap = 1;
  private blinkPhase = 0;
  private blinkTimer = 0;

  // Crisp Castlevania pixel grid constants
  private readonly CELL_W = 30;
  private readonly CELL_H = 22;
  private readonly LEFT_MARGIN = 54; // Depth ruler (0m -> 3000m)
  private readonly TOP_MARGIN = 22;

  constructor(canvas: HTMLCanvasElement, onSelectMap: (mapDef: CaveMapDef) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D unavailable');
    this.ctx = context;

    this.buildMetroidvaniaLayout();

    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;

      for (const node of this.nodes) {
        if (
          node.kind === 'map' &&
          node.mapDef &&
          x >= node.px - 2 &&
          x <= node.px + node.pw + 2 &&
          y >= node.py - 2 &&
          y <= node.py + node.ph + 2
        ) {
          this.selectedMap = node.mapDef.map;
          this.draw();
          onSelectMap(node.mapDef);
          return;
        }
      }
    });
  }

  private buildMetroidvaniaLayout(): void {
    this.nodes = [];
    this.links = [];

    // 12 Clusters (5 maps + 1 Base Camp Save Room per cluster), snaking left<->right down vertical shafts!
    // Each cluster occupies 2 grid rows (a horizontal corridor + a vertical drop shaft) for authentic Castlevania geometry.
    let prevCenter: { x: number; y: number; tier: number } | null = null;

    for (let cluster = 0; cluster < 12; cluster++) {
      const goingRight = cluster % 2 === 0;
      const rowY = cluster * 2;
      const baseCols = goingRight ? [1, 2, 3, 4, 6] : [7, 6, 5, 4, 2];
      // Add vertical step variation inside each cluster so it feels like organic Castlevania cave chambers!
      const yOffsets = [0, 0, 1, 1, 0];

      for (let i = 0; i < 5; i++) {
        const mapIdx = cluster * 5 + i;
        const def = CAVE_MAPS[mapIdx];
        if (!def) continue;

        const isBoss = def.isBossMap;
        const gw = isBoss ? 2 : 1;
        const gx = isBoss ? (goingRight ? 6 : 1) : baseCols[i];
        const gy = rowY + yOffsets[i];

        const px = this.LEFT_MARGIN + gx * this.CELL_W;
        const py = this.TOP_MARGIN + gy * this.CELL_H;
        const pw = gw * this.CELL_W;
        const ph = this.CELL_H;

        const node: CastlevaniaRoomNode = {
          kind: 'map',
          mapDef: def,
          gx,
          gy,
          gw,
          gh: 1,
          px,
          py,
          pw,
          ph,
        };
        this.nodes.push(node);

        const cx = px + pw / 2;
        const cy = py + ph / 2;
        if (prevCenter) {
          this.links.push({
            x1: prevCenter.x,
            y1: prevCenter.y,
            x2: cx,
            y2: cy,
            tier: def.tier,
          });
        }
        prevCenter = { x: cx, y: cy, tier: def.tier };
      }

      // Add glowing Castlevania Save Room (Trại Lửa Trại) at the vertical drop shaft!
      const campGx = goingRight ? 8 : 0;
      const campGy = rowY + 1;
      const cpx = this.LEFT_MARGIN + campGx * this.CELL_W;
      const cpy = this.TOP_MARGIN + campGy * this.CELL_H;
      const campNode: CastlevaniaRoomNode = {
        kind: 'camp',
        campIndex: cluster + 1,
        gx: campGx,
        gy: campGy,
        gw: 1,
        gh: 1,
        px: cpx,
        py: cpy,
        pw: this.CELL_W,
        ph: this.CELL_H,
      };
      this.nodes.push(campNode);

      const ccx = cpx + this.CELL_W / 2;
      const ccy = cpy + this.CELL_H / 2;
      if (prevCenter) {
        this.links.push({
          x1: prevCenter.x,
          y1: prevCenter.y,
          x2: ccx,
          y2: ccy,
          tier: prevCenter.tier,
        });
      }
      prevCenter = { x: ccx, y: ccy, tier: prevCenter?.tier ?? 1 };
    }

    this.canvas.width = this.LEFT_MARGIN + 9 * this.CELL_W + 22;
    this.canvas.height = this.TOP_MARGIN + 24 * this.CELL_H + 28;
  }

  public open(currentFloor: number, bestFloor: number): void {
    this.currentFloor = currentFloor;
    this.bestFloor = bestFloor;
    this.selectedMap = Math.min(60, Math.max(1, currentFloor));
    this.draw();

    window.clearInterval(this.blinkTimer);
    this.blinkTimer = window.setInterval(() => {
      this.blinkPhase = (this.blinkPhase + 1) % 2;
      this.draw();
    }, 380);
  }

  public close(): void {
    window.clearInterval(this.blinkTimer);
  }

  public getSelectedMapDef(): CaveMapDef {
    return CAVE_MAPS[Math.min(59, Math.max(0, this.selectedMap - 1))];
  }

  public draw(): void {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.imageSmoothingEnabled = false;

    // 1. Classic Castlevania deep midnight-navy map background
    ctx.fillStyle = '#060916';
    ctx.fillRect(0, 0, W, H);

    // Subtle Castlevania blue blueprint gridlines
    ctx.strokeStyle = '#111936';
    ctx.lineWidth = 1;
    for (let x = this.LEFT_MARGIN; x < W; x += this.CELL_W) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
      ctx.stroke();
    }
    for (let y = this.TOP_MARGIN; y < H; y += this.CELL_H) {
      ctx.beginPath();
      ctx.moveTo(this.LEFT_MARGIN, y + 0.5);
      ctx.lineTo(W, y + 0.5);
      ctx.stroke();
    }

    // 2. Geological Tier horizontal dividers & depth ruler (0m -> 3000m)
    const tierDividers = [
      { row: 0, label: '0m', tag: 'A1 • CỬA HANG', color: '#7ef0b2' },
      { row: 6, label: '300m', tag: 'A2 • PHỐ NGẦM', color: '#7cd8ff' },
      { row: 14, label: '1200m', tag: 'B1 • PHA LÊ', color: '#ff8ad4' },
      { row: 23, label: '3000m', tag: 'LÕI CỔ NGỮ', color: '#ffd147' },
    ];
    for (const d of tierDividers) {
      const y = this.TOP_MARGIN + d.row * this.CELL_H;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(0, y, W, 1);

      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.fillStyle = d.color;
      ctx.textAlign = 'right';
      ctx.fillText(d.label, this.LEFT_MARGIN - 6, y + 10);

      ctx.textAlign = 'left';
      ctx.globalAlpha = 0.72;
      ctx.fillText(d.tag, this.LEFT_MARGIN + 4, y - 4 > 10 ? y - 4 : y + 10);
      ctx.globalAlpha = 1;
    }

    // Depth vertical ruler line
    ctx.fillStyle = '#24356b';
    ctx.fillRect(this.LEFT_MARGIN - 2, 0, 2, H);

    // 3. Draw Castlevania corridor shafts & doorways connecting rooms
    for (const link of this.links) {
      ctx.strokeStyle =
        link.tier === 1 ? '#367559' : link.tier === 2 ? '#2e5ec9' : '#8c2d64';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(link.x1, link.y1);
      // Orthogonal right-angle Castlevania corridor path!
      ctx.lineTo(link.x2, link.y1);
      ctx.lineTo(link.x2, link.y2);
      ctx.stroke();

      // Inner bright passage line
      ctx.strokeStyle = '#9ee8ff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 4. Draw all 60 Map Rooms + 12 Save Rooms (Base Camps)
    for (const node of this.nodes) {
      const x = node.px + 2;
      const y = node.py + 2;
      const w = node.pw - 4;
      const h = node.ph - 4;

      if (node.kind === 'camp') {
        // Classic Castlevania Orange-Red SAVE ROOM!
        ctx.fillStyle = '#b8321d';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#ffd147';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

        // Tiny pixel campfire flame icon inside Save Room
        ctx.fillStyle = '#ffd147';
        ctx.fillRect(x + w / 2 - 2, y + h / 2 - 3, 4, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + w / 2 - 1, y + h / 2 - 1, 2, 3);
        continue;
      }

      const def = node.mapDef!;
      const visited = def.map <= this.bestFloor;
      const isCurrent = def.map === this.currentFloor;
      const isSelected = def.map === this.selectedMap;

      // Room fill color by CEFR geological tier (brighter if visited)
      let fill = '#1a3880';
      let border = '#6ccfff';
      if (def.isBossMap) {
        fill = def.map === 60 ? '#8c5411' : visited ? '#9e1c36' : '#571222';
        border = '#ffd147';
      } else if (def.tier === 1) {
        fill = visited ? '#226b4c' : '#163d2d';
        border = visited ? '#82f5bc' : '#3d7d60';
      } else if (def.tier === 2) {
        fill = visited ? '#1f4ec2' : '#132b6b';
        border = visited ? '#7cd8ff' : '#3c62b5';
      } else {
        fill = visited ? '#7a2054' : '#401430';
        border = visited ? '#ff8ad4' : '#873e6c';
      }

      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);

      // Inner top pixel bevel highlight (authentic SOTN room look)
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x + 1, y + 1, w - 2, 2);

      // Room pixel border
      ctx.strokeStyle = isSelected ? '#ffffff' : border;
      ctx.lineWidth = isSelected ? 2 : 1.5;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

      // Room number / Boss crown label
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = def.isBossMap ? '#ffe985' : '#eaf6ff';
      const label = def.isBossMap ? `★${String(def.map).padStart(2, '0')}` : String(def.map).padStart(2, '0');
      ctx.fillText(label, x + w / 2, y + h / 2 + 3);

      // Blinking Castlevania player indicator on current room!
      if (isCurrent && this.blinkPhase === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 3, y + 3, 5, 5);
        ctx.strokeStyle = '#38e8ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3);
      }
    }
  }
}
