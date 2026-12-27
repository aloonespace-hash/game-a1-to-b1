import { ELEMENTS } from '../data/elements';
import { DUNGEON_ZONES } from '../data/monsters';
import type { DungeonZoneId, ElementId, MonsterSpriteId } from '../types';
import { getHdSpriteCanvas, getSpriteCanvas, getSpriteScale } from './pixelSprites';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface SlashEffect {
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
  ultimate: boolean;
}

interface ElementalSkillVfx {
  element: ElementId;
  progress: number; // 0..1
  duration: number;
}

export type HeroActionState =
  | 'idle'
  | 'armed'
  | 'attack'
  | 'crit'
  | 'ultimate'
  | 'hit'
  | 'heal'
  | 'victory'
  | 'walk_out'
  | 'walk_in'
  | 'defeat';

export type MoveDirection = 'straight' | 'down' | 'up';

interface CaveBiomePalette {
  id: number;
  wall: string;
  brick: string;
  floor: string;
  trim: string;
  torch: string;
  accent: string;
  waterOrLava?: string;
}

function getCaveBiomeForFloor(floor: number): CaveBiomePalette {
  if (floor <= 5) {
    // 1. Giếng Trời & Rêu Cổ (Map 01-05)
    return {
      id: 1,
      wall: '#2b2119',
      brick: '#3d2e23',
      floor: '#33271e',
      trim: '#527846',
      torch: '#ffd875',
      accent: '#76b35b',
    };
  }
  if (floor <= 15) {
    // 2. Suối Ngầm & Hang Nấm (Map 06-15)
    return {
      id: 2,
      wall: '#192229',
      brick: '#24323d',
      floor: '#1f2b33',
      trim: '#3a7a78',
      torch: '#5ce6d8',
      accent: '#7ef0b2',
      waterOrLava: '#237a8c',
    };
  }
  if (floor <= 25) {
    // 3. Phố Hang Đèn Lồng & Đường Ray (Map 16-25)
    return {
      id: 3,
      wall: '#211c29',
      brick: '#30283d',
      floor: '#282233',
      trim: '#7a5a42',
      torch: '#ffaa42',
      accent: '#e8b658',
    };
  }
  if (floor <= 35) {
    // 4. Hầm Mộ Thạch Anh Tím (Map 26-35)
    return {
      id: 4,
      wall: '#18182e',
      brick: '#242447',
      floor: '#1d1d38',
      trim: '#6952b8',
      torch: '#66d9ff',
      accent: '#9f6bff',
    };
  }
  if (floor <= 50) {
    // 5. Hồ Gương & Di Tích Pha Lê (Map 36-50)
    return {
      id: 5,
      wall: '#11212b',
      brick: '#193240',
      floor: '#152b38',
      trim: '#32b8b3',
      torch: '#5cf5ff',
      accent: '#42f2d2',
      waterOrLava: '#1c6d80',
    };
  }
  // 6. Lò Địa Nhiệt & Lõi Cổ Ngữ (Map 51-60+)
  return {
    id: 6,
    wall: '#241218',
    brick: '#381b24',
    floor: '#2b151c',
    trim: '#9e382e',
    torch: '#ff6e38',
    accent: '#ffd147',
    waterOrLava: '#d94826',
  };
}

export class BattleCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;

  private floor = 1;
  private zone: DungeonZoneId = 1;
  private monsterId: MonsterSpriteId = 'dire_wolf';
  private monsterElement: ElementId = 'shadow';
  private monsterAlive = true;
  private monsterStunned = false;
  private combo = 0;
  private heroState: HeroActionState = 'idle';
  private heroStateTimer = 0;
  private heroArmed = false;
  private heroAlive = true;
  private lightLevel = 100; // 0..100 Lantern Light Gauge

  // Room-transition walking animation state
  private walkProgress = 0; // 0..1
  private moveDir: MoveDirection = 'straight';
  private bgScrollX = 0;
  private bgScrollY = 0;
  private onWalkMidpoint: (() => void) | null = null;
  private walkSwapped = false;
  private shieldSparkTimer = 0;
  private critBeamTimer = 0;
  private shockwaveTimer = 0;

  // Animation states
  private heroLunge = 0; // 0..1
  private heroJump = 0; // 0..1
  private heroKnockback = 0; // 0..1
  private monsterLunge = 0; // 0..1
  private heroFlashTimer = 0;
  private monsterFlashTimer = 0;
  private healAuraTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private slashes: SlashEffect[] = [];
  private skillVfx: ElementalSkillVfx[] = [];

  private reducedMotion = false;

  // Crisp HD pixel-art canvas resolution for 32-bit sprites
  private readonly W = 480;
  private readonly H = 252;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  public getHeroState(): HeroActionState {
    return this.heroState;
  }

  public setScene(
    zone: DungeonZoneId,
    monsterId: MonsterSpriteId,
    combo: number,
    monsterAlive: boolean,
    monsterStunned: boolean,
    heroArmed = false,
    heroAlive = true,
    monsterElement: ElementId = 'shadow',
    lightLevel = 100,
    floor = 1,
  ): void {
    this.floor = floor;
    this.zone = zone;
    this.monsterId = monsterId;
    this.monsterElement = monsterElement;
    this.lightLevel = lightLevel;
    this.combo = combo;
    this.monsterAlive = monsterAlive;
    this.monsterStunned = monsterStunned;
    this.heroArmed = heroArmed;
    this.heroAlive = heroAlive;
    if (!heroAlive) {
      this.heroState = 'defeat';
    } else if (this.heroState === 'defeat') {
      this.heroState = 'idle';
    } else if (
      this.heroStateTimer <= 0 &&
      this.heroState !== 'walk_out' &&
      this.heroState !== 'walk_in'
    ) {
      this.heroState = heroArmed ? 'armed' : 'idle';
    }
  }

  /**
   * Animates the Hero Knight moving in the chosen direction:
   * - 'straight': marches right through the cave exit archway
   * - 'down': rappels down a glowing rope pit into a deeper chamber
   * - 'up': climbs up a skylight rope to an upper chamber
   */
  public triggerRoomTransition(direction: MoveDirection, onRoomSwap: () => void): void {
    if (this.reducedMotion) {
      onRoomSwap();
      return;
    }
    this.moveDir = direction;
    this.heroState = 'walk_out';
    this.walkProgress = 0;
    this.walkSwapped = false;
    this.onWalkMidpoint = onRoomSwap;
  }

  public start(): void {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt);
      this.draw();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  public triggerHeroAttack(damage: number, isCrit: boolean, isUltimate: boolean): void {
    this.heroLunge = 1;
    if (isUltimate) {
      this.heroJump = 1;
      this.shockwaveTimer = 0.55;
    } else if (isCrit) {
      this.critBeamTimer = 0.36;
    }
    this.heroState = isUltimate ? 'ultimate' : isCrit ? 'crit' : 'attack';
    this.heroStateTimer = isUltimate ? 0.68 : isCrit ? 0.48 : 0.42;
    this.monsterFlashTimer = 0.26;
    this.shakeTimer = isUltimate ? 0.36 : isCrit ? 0.24 : 0.14;
    this.shakeIntensity = isUltimate ? 8 : isCrit ? 5 : 3;

    const targetX = 350;
    const targetY = 148;

    this.slashes.push({
      x: targetX,
      y: targetY,
      color: isUltimate ? '#ffcf40' : isCrit ? '#38e8ff' : '#ffffff',
      life: isUltimate ? 0.36 : 0.28,
      maxLife: isUltimate ? 0.36 : 0.28,
      ultimate: isUltimate,
    });

    this.spawnBurst(
      targetX,
      targetY,
      isUltimate ? '#ff8b2b' : isCrit ? '#38e8ff' : '#ffd147',
      isUltimate ? 28 : isCrit ? 20 : 14,
    );

    const label = isUltimate
      ? `-${damage} THÁNH QUANG!`
      : isCrit
        ? `-${damage} ĐÂM XUYÊN CRIT!`
        : `-${damage}`;

    this.floatingTexts.push({
      x: targetX,
      y: targetY - 38,
      vy: -36,
      text: label,
      color: isUltimate ? '#ff9f2e' : isCrit ? '#38e8ff' : '#ffe066',
      scale: isUltimate ? 1.25 : isCrit ? 1.15 : 1,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  public triggerMonsterAttack(damage: number): void {
    const el = this.monsterElement;
    // Different attack kinematics per element!
    if (el === 'earth' || el === 'shadow') {
      this.monsterLunge = 1;
    } else {
      // Ranged caster/elemental recoil for fire/water/holy
      this.monsterLunge = 0.45;
    }
    this.skillVfx.push({
      element: el,
      progress: 0,
      duration: el === 'fire' || el === 'water' ? 0.48 : 0.52,
    });

    this.heroKnockback = 1;
    this.shieldSparkTimer = 0.32;
    this.heroState = 'hit';
    this.heroStateTimer = 0.48;
    this.heroFlashTimer = 0.28;
    this.shakeTimer = 0.24;
    this.shakeIntensity = el === 'earth' || el === 'fire' ? 6 : 4;

    const targetX = 128;
    const targetY = 152;
    const elColors: Record<ElementId, string> = {
      fire: '#ff6a26',
      water: '#38e8ff',
      shadow: '#c96bff',
      holy: '#ffe066',
      earth: '#7de05a',
    };
    const skillLabel: Record<ElementId, string> = {
      fire: `-${damage} HỎA CẦU!`,
      water: `-${damage} BĂNG TIỄN!`,
      shadow: `-${damage} HẮC LÔI!`,
      holy: `-${damage} THIÊN PHẠT!`,
      earth: `-${damage} GAI ĐẤT!`,
    };

    this.spawnBurst(targetX, targetY, elColors[el], 18);
    this.floatingTexts.push({
      x: targetX,
      y: targetY - 38,
      vy: -34,
      text: skillLabel[el],
      color: elColors[el],
      scale: 1.12,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  public triggerHeal(amount: number): void {
    const heroX = 128;
    const heroY = 152;
    this.heroState = 'heal';
    this.heroStateTimer = 0.6;
    this.healAuraTimer = 0.65;
    this.spawnBurst(heroX, heroY, '#49f28c', 18);
    this.floatingTexts.push({
      x: heroX,
      y: heroY - 46,
      vy: -32,
      text: `+${amount} HP`,
      color: '#49f28c',
      scale: 1.15,
      life: 1.0,
      maxLife: 1.0,
    });
  }

  public triggerMonsterDefeated(): void {
    this.heroState = 'victory';
    this.heroStateTimer = 0.9;
    this.heroJump = 1;
    this.spawnBurst(350, 148, '#ffd147', 28);
    this.spawnBurst(350, 148, '#c76bff', 16);
    this.spawnBurst(122, 120, '#ffd147', 12);
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 115;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: Math.random() < 0.5 ? 3 : 4,
        color,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
      });
    }
  }

  private update(dt: number): void {
    this.elapsed += dt;

    if (this.heroLunge > 0) this.heroLunge = Math.max(0, this.heroLunge - dt * 4.2);
    if (this.heroJump > 0) this.heroJump = Math.max(0, this.heroJump - dt * 2.8);
    if (this.heroKnockback > 0) this.heroKnockback = Math.max(0, this.heroKnockback - dt * 4.5);
    if (this.monsterLunge > 0) this.monsterLunge = Math.max(0, this.monsterLunge - dt * 4.5);
    if (this.heroFlashTimer > 0) this.heroFlashTimer = Math.max(0, this.heroFlashTimer - dt);
    if (this.monsterFlashTimer > 0) this.monsterFlashTimer = Math.max(0, this.monsterFlashTimer - dt);
    if (this.healAuraTimer > 0) this.healAuraTimer = Math.max(0, this.healAuraTimer - dt);
    if (this.shieldSparkTimer > 0) this.shieldSparkTimer = Math.max(0, this.shieldSparkTimer - dt);
    if (this.critBeamTimer > 0) this.critBeamTimer = Math.max(0, this.critBeamTimer - dt);
    if (this.shockwaveTimer > 0) this.shockwaveTimer = Math.max(0, this.shockwaveTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.heroState === 'walk_out') {
      this.walkProgress += dt * 1.85;
      if (this.moveDir === 'straight') {
        this.bgScrollX = (this.bgScrollX + dt * 130) % 44;
      } else if (this.moveDir === 'down') {
        this.bgScrollY = (this.bgScrollY + dt * 90) % 20;
      } else {
        this.bgScrollY = (this.bgScrollY - dt * 90 + 20) % 20;
      }
      if (Math.random() < dt * 14) {
        const dustX = this.moveDir === 'straight' ? 122 + this.walkProgress * 320 : 122;
        const dustY = this.moveDir === 'straight' ? 214 : 160;
        this.particles.push({
          x: dustX - 10,
          y: dustY,
          vx: (Math.random() - 0.5) * 40,
          vy: -14 - Math.random() * 14,
          size: 3,
          color: this.moveDir === 'up' ? '#7ef0b2' : this.moveDir === 'down' ? '#ffd147' : '#b8a898',
          life: 0.35,
          maxLife: 0.35,
        });
      }
      if (this.walkProgress >= 1 && !this.walkSwapped) {
        this.walkSwapped = true;
        const cb = this.onWalkMidpoint;
        this.onWalkMidpoint = null;
        if (cb) cb();
        this.heroState = 'walk_in';
        this.walkProgress = 0;
      }
    } else if (this.heroState === 'walk_in') {
      this.walkProgress += dt * 2.1;
      if (this.moveDir === 'straight') {
        this.bgScrollX = (this.bgScrollX + dt * 90) % 44;
      } else if (this.moveDir === 'down') {
        this.bgScrollY = (this.bgScrollY + dt * 70) % 20;
      } else {
        this.bgScrollY = (this.bgScrollY - dt * 70 + 20) % 20;
      }
      if (this.walkProgress >= 1) {
        this.walkProgress = 0;
        this.bgScrollY = 0;
        this.heroState = this.heroArmed ? 'armed' : 'idle';
      }
    }

    if (this.heroStateTimer > 0) {
      this.heroStateTimer = Math.max(0, this.heroStateTimer - dt);
      if (
        this.heroStateTimer <= 0 &&
        this.heroState !== 'walk_out' &&
        this.heroState !== 'walk_in'
      ) {
        this.heroState = !this.heroAlive ? 'defeat' : this.heroArmed ? 'armed' : 'idle';
      }
    }

    // Ambient dungeon embers/dust
    if (!this.reducedMotion && Math.random() < dt * 7) {
      const meta = DUNGEON_ZONES[this.zone];
      this.particles.push({
        x: Math.random() * this.W,
        y: this.H - 42,
        vx: (Math.random() - 0.5) * 14,
        vy: -14 - Math.random() * 20,
        size: 2,
        color: meta.torchColor,
        life: 1.4,
        maxLife: 1.4,
      });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 65 * dt;
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life -= dt;
      if (s.life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.skillVfx.length - 1; i >= 0; i--) {
      const v = this.skillVfx[i];
      v.progress += dt / v.duration;
      if (v.progress >= 1) this.skillVfx.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
    }
  }

  private draw(): void {
    const ctx = this.ctx;
    const biome = getCaveBiomeForFloor(this.floor);
    const scrollPx = Math.round(this.bgScrollX);
    const scrollPy = Math.round(this.bgScrollY);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (!this.reducedMotion && this.shakeTimer > 0) {
      const ox = Math.round((Math.random() - 0.5) * this.shakeIntensity * 2);
      const oy = Math.round((Math.random() - 0.5) * this.shakeIntensity * 2);
      ctx.translate(ox, oy);
    }

    // 1. Dynamic Cave Background per Floor/Biome (parallax brick wall)
    ctx.fillStyle = biome.wall;
    ctx.fillRect(0, 0, this.W, this.H);

    ctx.fillStyle = biome.brick;
    for (let row = -1; row < 11; row++) {
      const y = row * 20 - scrollPy;
      const offset = (row % 2 === 0 ? 0 : 22) - scrollPx;
      for (let col = -1; col < 14; col++) {
        ctx.fillRect(col * 44 + offset + 2, y + 2, 40, 16);
      }
    }

    // Background pillars / support beams (subtle floor-number offset for variety per map!)
    const pillarShift = ((this.floor * 17) % 30) - 15;
    ctx.fillStyle = '#120e1c';
    ctx.fillRect(36 + pillarShift, 0, 24, 188);
    ctx.fillRect(228 + pillarShift, 0, 24, 188);
    ctx.fillStyle = biome.trim;
    ctx.fillRect(38 + pillarShift, 0, 4, 188);
    ctx.fillRect(230 + pillarShift, 0, 4, 188);

    // Glowing Cave Exit Archway on the right wall (lights up when room is cleared!)
    ctx.fillStyle = '#090710';
    ctx.fillRect(422, 94, 52, 94);
    ctx.fillStyle = this.monsterAlive ? biome.trim : '#ffd147';
    ctx.fillRect(418, 90, 60, 6);
    ctx.fillRect(418, 90, 5, 98);
    if (!this.monsterAlive) {
      // Bright inviting passage light once monster is defeated
      ctx.fillStyle = 'rgba(255, 224, 120, 0.24)';
      ctx.fillRect(424, 96, 48, 92);
    }

    // Hanging cave stalactites along ceiling (varied per floor!)
    ctx.fillStyle = '#120c14';
    const stalactites = [
      [14, 24], [58, 34], [108, 20], [184, 30], [268, 22], [322, 36], [392, 26], [446, 30],
    ];
    for (let i = 0; i < stalactites.length; i++) {
      const [sx, baseH] = stalactites[i];
      const sh = baseH + ((this.floor * 7 + i * 5) % 12) - 4;
      ctx.fillRect(sx, 0, 14, Math.round(sh * 0.55));
      ctx.fillRect(sx + 3, Math.round(sh * 0.55), 8, Math.round(sh * 0.3));
      ctx.fillRect(sx + 5, Math.round(sh * 0.85), 4, Math.round(sh * 0.25));
    }

    // Biome-specific environmental props & lighting!
    if (biome.id === 1) {
      // Biome 1 (01-05): Skylight sunbeams + hanging green forest vines + explorer rope
      ctx.fillStyle = 'rgba(255, 224, 130, 0.1)';
      ctx.beginPath();
      ctx.moveTo(145, 0);
      ctx.lineTo(255, 0);
      ctx.lineTo(315, 218);
      ctx.lineTo(85, 218);
      ctx.closePath();
      ctx.fill();
      // Hanging pixel vines
      ctx.fillStyle = biome.accent;
      for (const vx of [72, 162, 298, 378]) {
        ctx.fillRect(vx, 0, 4, 48 + ((vx + this.floor * 9) % 28));
        ctx.fillRect(vx + 4, 18, 4, 10);
      }
      // Climbing rope dangling from skylight
      ctx.fillStyle = '#b88b52';
      ctx.fillRect(198, 0, 3, 148);
    } else if (biome.id === 2) {
      // Biome 2 (06-15): Glowing mushrooms & underground turquoise stream
      ctx.fillStyle = biome.accent;
      ctx.fillRect(68, 174, 10, 6);
      ctx.fillRect(71, 180, 4, 6);
      ctx.fillRect(388, 172, 12, 6);
      ctx.fillRect(392, 178, 4, 8);
    } else if (biome.id === 3) {
      // Biome 3 (16-25): Subterranean stone town lantern chain + minecart rails
      ctx.fillStyle = '#3c324a';
      ctx.fillRect(0, 42, this.W, 2);
      for (const lx of [84, 210, 340]) {
        ctx.fillStyle = '#ffaa42';
        ctx.fillRect(lx, 44, 8, 10);
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(lx + 2, 46, 4, 6);
      }
    } else if (biome.id === 4) {
      // Biome 4 (26-35): Towering amethyst & sapphire quartz clusters
      ctx.fillStyle = '#8b5cff';
      ctx.fillRect(16, 144, 10, 42);
      ctx.fillRect(28, 158, 7, 28);
      ctx.fillStyle = '#54d8ff';
      ctx.fillRect(398, 148, 10, 38);
      ctx.fillRect(388, 164, 7, 22);
    } else if (biome.id === 5) {
      // Biome 5 (36-50): Mirror crystal lake + cyan rune monoliths
      ctx.fillStyle = '#38f2d8';
      ctx.fillRect(18, 138, 10, 48);
      ctx.fillRect(396, 142, 10, 44);
      ctx.fillStyle = 'rgba(66, 242, 210, 0.16)';
      ctx.fillRect(0, 196, this.W, 18);
    } else {
      // Biome 6 (51-60+): Volcanic obsidian & glowing magma rivers
      ctx.fillStyle = '#ff6e38';
      ctx.fillRect(18, 152, 8, 34);
      ctx.fillStyle = '#ffd147';
      ctx.fillRect(20, 158, 4, 18);
      ctx.fillStyle = 'rgba(255, 92, 38, 0.45)';
      ctx.fillRect(150, 224, 130, 5);
      ctx.fillRect(310, 234, 90, 4);
    }

    // Flickering cave lanterns
    this.drawTorch(ctx, 136, 62, biome.torch);
    this.drawTorch(ctx, 344, 62, biome.torch);

    // 2. Cave floor tiles
    ctx.fillStyle = biome.floor;
    ctx.fillRect(0, 184, this.W, this.H - 184);
    ctx.fillStyle = biome.trim;
    ctx.fillRect(0, 184, this.W, 4);

    if (biome.waterOrLava) {
      ctx.fillStyle = biome.waterOrLava;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(0, 232, this.W, 20);
      ctx.globalAlpha = 1;
    }

    // Perspective stone tile joints (scrolls when walking!)
    ctx.fillStyle = '#14101f';
    for (let x = -scrollPx; x < this.W + 48; x += 48) {
      ctx.fillRect(x, 188, 2, 64);
    }
    ctx.fillRect(0, 218, this.W, 2);

    const animFrame: 0 | 1 = Math.floor(this.elapsed * 2.6) % 2 === 0 ? 0 : 1;
    const breatheY = this.reducedMotion ? 0 : Math.round(Math.sin(this.elapsed * 4.2) * 2);
    const monBreatheY = this.reducedMotion ? 0 : Math.round(Math.sin(this.elapsed * 4.2 + 1.4) * 2);

    // 3. Shadows under Hero & Monster
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(74, 210, 96, 14);
    if (this.monsterAlive) {
      ctx.fillRect(298, 210, 108, 14);
    }

    // Combo / Ultimate Armed / Heal auras around Hero
    if (this.heroArmed && this.heroAlive) {
      const pulse = Math.sin(this.elapsed * 10) * 5;
      ctx.fillStyle = 'rgba(255, 209, 71, 0.28)';
      ctx.fillRect(66 - pulse, 84 - pulse, 112 + pulse * 2, 134 + pulse);
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(72 - pulse * 0.5, 90 - pulse * 0.5, 100 + pulse, 126 + pulse * 0.5);
    } else if (this.combo >= 3 && this.heroAlive) {
      const pulse = Math.sin(this.elapsed * 8) * 4;
      ctx.fillStyle = this.combo >= 5 ? 'rgba(255, 166, 43, 0.25)' : 'rgba(56, 232, 255, 0.22)';
      ctx.fillRect(72 - pulse, 92 - pulse, 102 + pulse * 2, 126 + pulse);
    }
    if (this.healAuraTimer > 0) {
      ctx.fillStyle = `rgba(73, 242, 140, ${Math.min(0.42, this.healAuraTimer * 0.7)})`;
      ctx.fillRect(76, 86, 92, 134);
    }

    // 4. Draw Hero Knight (left) with full directional transition (straight / down rope / up rope)
    const lungeX = Math.round(Math.sin(this.heroLunge * Math.PI) * 84);
    const knockX = -Math.round(Math.sin(this.heroKnockback * Math.PI) * 24);
    let walkX = 0;
    let walkY = 0;

    if (this.heroState === 'walk_out') {
      if (this.moveDir === 'straight') {
        walkX = Math.round(this.walkProgress * 340);
      } else if (this.moveDir === 'down') {
        walkY = Math.round(this.walkProgress * 185);
      } else {
        walkY = -Math.round(this.walkProgress * 220);
      }
    } else if (this.heroState === 'walk_in') {
      if (this.moveDir === 'straight') {
        walkX = Math.round(-150 * (1 - this.walkProgress));
      } else if (this.moveDir === 'down') {
        walkY = -Math.round(170 * (1 - this.walkProgress));
      } else {
        walkY = Math.round(140 * (1 - this.walkProgress));
      }
    }

    // Draw climbing/rappelling rope during vertical transitions ('up' or 'down')
    if (
      (this.heroState === 'walk_out' || this.heroState === 'walk_in') &&
      (this.moveDir === 'up' || this.moveDir === 'down')
    ) {
      ctx.fillStyle = '#d4a359';
      ctx.fillRect(121, 0, 4, this.H);
      ctx.fillStyle = '#8c6129';
      ctx.fillRect(123, 0, 2, this.H);
    }

    const walkBounceY =
      (this.heroState === 'walk_out' || this.heroState === 'walk_in') && this.moveDir === 'straight'
        ? -Math.abs(Math.round(Math.sin(this.elapsed * 18) * 6))
        : 0;
    const jumpY = -Math.round(Math.sin(this.heroJump * Math.PI) * 32) + walkBounceY + walkY;
    const heroOffsetX = lungeX + knockX + walkX;
    const hdHero = getHdSpriteCanvas('hero_knight', this.heroFlashTimer > 0);

    // Cyan dash afterimage during CRIT thrust!
    if (this.critBeamTimer > 0 && hdHero) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.drawImage(hdHero, Math.round(122 - hdHero.width / 2 + heroOffsetX - 28), 218 - hdHero.height);
      ctx.restore();
    }

    ctx.save();
    if (!this.heroAlive) {
      ctx.globalAlpha = 0.5;
    }
    if (hdHero) {
      const heroX = Math.round(122 - hdHero.width / 2 + heroOffsetX);
      const defeatSink = !this.heroAlive ? 18 : 0;
      const heroY = Math.round(218 - hdHero.height + breatheY + jumpY + defeatSink);
      // Subtle forward attack lean or hit recoil tilt
      const tilt =
        this.heroLunge > 0.15
          ? 0.08 * Math.sin(this.heroLunge * Math.PI)
          : this.heroKnockback > 0.15
            ? -0.1 * Math.sin(this.heroKnockback * Math.PI)
            : 0;
      if (tilt !== 0 && !this.reducedMotion) {
        ctx.translate(heroX + hdHero.width / 2, 218);
        ctx.rotate(tilt);
        ctx.drawImage(hdHero, -hdHero.width / 2, heroY - 218, hdHero.width, hdHero.height - breatheY);
      } else {
        ctx.drawImage(hdHero, heroX, heroY, hdHero.width, hdHero.height - breatheY);
      }
    } else {
      const heroSprite = getSpriteCanvas('hero_knight', animFrame, this.heroFlashTimer > 0);
      const heroScale = getSpriteScale('hero_knight') * 1.25;
      const heroW = Math.round(heroSprite.width * heroScale);
      const heroH = Math.round(heroSprite.height * heroScale);
      ctx.drawImage(heroSprite, Math.round(122 - heroW / 2 + heroOffsetX), 218 - heroH + jumpY, heroW, heroH);
    }
    ctx.restore();

    // 5. Draw Monster (right) with elemental palette & subtle elemental ground aura
    if (this.monsterAlive) {
      const elMeta = ELEMENTS[this.monsterElement];
      ctx.fillStyle = elMeta.auraRgba;
      ctx.fillRect(292, 206, 120, 18);

      const monOffsetX = -Math.round(Math.sin(this.monsterLunge * Math.PI) * 74);
      const hdMon = getHdSpriteCanvas(this.monsterId, this.monsterFlashTimer > 0, this.monsterElement);
      let monTopY = 90;
      if (hdMon) {
        const monX = Math.round(352 - hdMon.width / 2 + monOffsetX);
        const monY = Math.round(218 - hdMon.height + monBreatheY);
        monTopY = monY;
        ctx.drawImage(hdMon, monX, monY, hdMon.width, hdMon.height - monBreatheY);
      } else {
        const monSprite = getSpriteCanvas(this.monsterId, animFrame, this.monsterFlashTimer > 0);
        const monScale = getSpriteScale(this.monsterId) * 1.25;
        const monW = Math.round(monSprite.width * monScale);
        const monH = Math.round(monSprite.height * monScale);
        const monX = Math.round(352 - monW / 2 + monOffsetX);
        const monY = Math.round(218 - monH);
        monTopY = monY;
        ctx.drawImage(monSprite, monX, monY, monW, monH);
      }

      if (this.monsterStunned) {
        for (let i = 0; i < 3; i++) {
          const angle = this.elapsed * 5 + (i * Math.PI * 2) / 3;
          const sx = Math.round(352 + Math.cos(angle) * 30);
          const sy = Math.round(monTopY - 10 + Math.sin(angle) * 6);
          ctx.fillStyle = '#ffe066';
          ctx.fillRect(sx - 3, sy - 3, 6, 6);
        }
      }
    }

    // 5b. Hero Shield Guard Spark VFX on Hit
    if (this.shieldSparkTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#7cd8ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(146, 152, 34, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
    }

    // 5c. Hero CRIT Piercing Lance Beam VFX
    if (this.critBeamTimer > 0) {
      const ct = this.critBeamTimer / 0.36;
      ctx.save();
      ctx.fillStyle = `rgba(56, 232, 255, ${0.8 * ct})`;
      ctx.fillRect(156, 140, 224, Math.round(16 * ct));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(156, 145, 224, Math.max(2, Math.round(6 * ct)));
      const star = Math.round(28 * ct);
      ctx.fillStyle = '#38e8ff';
      ctx.fillRect(350 - star, 146, star * 2, 4);
      ctx.fillRect(348, 148 - star, 4, star * 2);
      ctx.restore();
    }

    // 5d. Hero Ultimate Shockwave Ground Rings & Twin Heavenly Pillar
    if (this.heroState === 'ultimate' && this.heroStateTimer > 0.16) {
      ctx.fillStyle = `rgba(255, 224, 102, ${Math.min(0.48, this.heroStateTimer)})`;
      ctx.fillRect(318, 0, 68, 218);
      ctx.fillStyle = `rgba(56, 232, 255, ${Math.min(0.4, this.heroStateTimer * 0.85)})`;
      ctx.fillRect(338, 0, 28, 218);
    }
    if (this.shockwaveTimer > 0) {
      const st = 1 - this.shockwaveTimer / 0.55;
      const rx = Math.round(24 + st * 90);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 209, 71, ${1 - st})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(350 - rx, 206, rx * 2, 12);
      ctx.restore();
    }

    // 6. Slash effects (Crescent Sword Wave & Giant Ultimate X-Cross!)
    for (const s of this.slashes) {
      const progress = 1 - s.life / s.maxLife;
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.ultimate ? 8 : 5;
      ctx.beginPath();
      if (s.ultimate) {
        const spread = 52;
        ctx.moveTo(s.x - spread, s.y - spread + progress * 10);
        ctx.lineTo(s.x + spread, s.y + spread - progress * 10);
        ctx.moveTo(s.x + spread, s.y - spread);
        ctx.lineTo(s.x - spread, s.y + spread);
      } else {
        ctx.arc(s.x - 10 + progress * 18, s.y, 34, -1.1, 1.1);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 6b. Monster Elemental Attack Skill VFX (Upgraded 5 Multi-Stage Animated Skills!)
    for (const v of this.skillVfx) {
      const t = Math.min(1, v.progress);
      ctx.save();
      if (v.element === 'fire') {
        const fx = Math.round(330 + (125 - 330) * Math.min(1, t * 1.35));
        const fy = Math.round(145 - Math.sin(t * Math.PI) * 26);
        if (t > 0.68) {
          const exp = Math.round(((t - 0.68) / 0.32) * 48);
          ctx.strokeStyle = '#ff5d38';
          ctx.lineWidth = 5;
          ctx.strokeRect(125 - exp, 148 - exp, exp * 2, exp * 2);
          ctx.fillStyle = 'rgba(255, 196, 64, 0.55)';
          ctx.fillRect(125 - exp * 0.5, 148 - exp * 0.5, exp, exp);
        } else {
          ctx.fillStyle = '#ff441a';
          ctx.fillRect(fx - 15, fy - 15, 30, 30);
          ctx.fillStyle = '#ffae2b';
          ctx.fillRect(fx - 10, fy - 10, 20, 20);
          ctx.fillStyle = '#fff3a1';
          ctx.fillRect(fx - 5, fy - 5, 10, 10);
        }
      } else if (v.element === 'water') {
        for (let k = 0; k < 3; k++) {
          const lt = Math.max(0, Math.min(1, t * 1.5 - k * 0.14));
          const ix = Math.round(335 + (115 - 335) * lt);
          const iy = 122 + k * 22;
          ctx.fillStyle = '#38d9ff';
          ctx.fillRect(ix, iy, 36, 7);
          ctx.fillStyle = '#e6fcff';
          ctx.fillRect(ix, iy + 2, 16, 3);
        }
      } else if (v.element === 'shadow') {
        ctx.strokeStyle = '#c96bff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(132, 0);
        ctx.lineTo(114, 62);
        ctx.lineTo(140, 122);
        ctx.lineTo(120, 212);
        ctx.moveTo(154, 0);
        ctx.lineTo(142, 74);
        ctx.lineTo(128, 160);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (v.element === 'holy') {
        const w = Math.round(58 * (1 - t * 0.45));
        ctx.fillStyle = `rgba(255, 224, 102, ${0.78 * (1 - t)})`;
        ctx.fillRect(122 - w / 2, 0, w, 218);
        ctx.fillStyle = `rgba(255, 255, 235, ${0.92 * (1 - t)})`;
        ctx.fillRect(122 - w / 5, 0, Math.max(4, w / 2.5), 218);
        ctx.strokeStyle = '#ffd147';
        ctx.lineWidth = 3;
        ctx.strokeRect(84, 206, 76, 12);
      } else if (v.element === 'earth') {
        for (let k = 0; k < 5; k++) {
          const st = Math.max(0, Math.min(1, t * 1.6 - k * 0.12));
          const rise = Math.sin(st * Math.PI) * (54 + k * 6);
          const sx = 280 - k * 42;
          const sh = Math.round(rise);
          if (sh <= 2) continue;
          ctx.fillStyle = '#5c4628';
          ctx.fillRect(sx - 7, 218 - sh, 14, sh);
          ctx.fillStyle = '#68cf5b';
          ctx.fillRect(sx - 4, 218 - sh - 6, 8, 10);
        }
      }
      ctx.restore();
    }

    // 7. Particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 8. Floating damage/heal text
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
      const fontSize = Math.round(13 * ft.scale);
      ctx.font = `900 ${fontSize}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      // Crisp dark pixel drop shadow
      ctx.fillStyle = '#0d0914';
      ctx.fillText(ft.text, Math.round(ft.x) + 2, Math.round(ft.y) + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      ctx.restore();
    }

    // 8b. Dynamic Lantern Light Gauge darkness vignette (dims cave edges when light drops!)
    const darkness = Math.max(0, (100 - this.lightLevel) / 100);
    if (darkness > 0.05) {
      const grad = ctx.createRadialGradient(132, 150, 55, 240, 126, 280);
      grad.addColorStop(0, 'rgba(8, 5, 14, 0)');
      grad.addColorStop(1, `rgba(6, 4, 12, ${Math.min(0.82, darkness * 0.85)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    ctx.restore();
  }

  private drawTorch(ctx: CanvasRenderingContext2D, x: number, y: number, glowColor: string): void {
    const flicker = this.reducedMotion ? 0 : Math.floor(Math.sin(this.elapsed * 14 + x) * 2);
    // Glow halo
    ctx.fillStyle = glowColor;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(x - 16 - flicker, y - 16 - flicker, 36 + flicker * 2, 36 + flicker * 2);
    ctx.globalAlpha = 1;

    // Bracket
    ctx.fillStyle = '#574f6b';
    ctx.fillRect(x, y + 6, 4, 14);
    // Flame outer
    ctx.fillStyle = glowColor;
    ctx.fillRect(x - 2, y - 2 - Math.abs(flicker), 8, 9 + Math.abs(flicker));
    // Flame core
    ctx.fillStyle = '#fff3a1';
    ctx.fillRect(x, y + 1, 4, 5);
  }
}
