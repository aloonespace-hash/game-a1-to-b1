import { getCaveMap } from './caveMaps';
import { ELEMENT_ORDER, ELEMENTS } from './elements';
import type { DungeonZoneId, ElementId, MonsterSpriteId, MonsterTemplate } from '../types';

export interface DungeonZoneMeta {
  id: DungeonZoneId;
  nameVi: string;
  nameEn: string;
  wallColor: string;
  brickColor: string;
  floorColor: string;
  accentColor: string;
  torchColor: string;
}

export const DUNGEON_ZONES: Record<DungeonZoneId, DungeonZoneMeta> = {
  1: {
    id: 1,
    nameVi: 'Tầng 1 • Cửa Hang Ánh Sáng (A1)',
    nameEn: 'Sunlit Cavern (0–300m)',
    wallColor: '#261d17',
    brickColor: '#382a21',
    floorColor: '#2e241c',
    accentColor: '#4e6e44', // mossy green ledge
    torchColor: '#ffd875', // warm skylight glow
  },
  2: {
    id: 2,
    nameVi: 'Tầng 2 • Thành Phố Ngầm (A2)',
    nameEn: 'Subterranean Ruins (300–1200m)',
    wallColor: '#191b2b',
    brickColor: '#272a42',
    floorColor: '#202236',
    accentColor: '#5c4fa3', // amethyst quartz
    torchColor: '#54d8ff', // lantern & crystal blue
  },
  3: {
    id: 3,
    nameVi: 'Tầng 3 • Thánh Địa Pha Lê (B1)',
    nameEn: 'Crystal Core (1200–3000m)',
    wallColor: '#1f131a',
    brickColor: '#301d28',
    floorColor: '#261720',
    accentColor: '#2ea89c', // teal crystal glow
    torchColor: '#ff7a3d', // soft magma glow
  },
};

interface BaseArchetype {
  spriteId: MonsterSpriteId;
  nameEn: string;
  nameVi: string;
  zone: DungeonZoneId;
  isBoss: boolean;
  baseHp: number;
  baseAtk: number;
  goldReward: number;
  xpReward: number;
  tauntVi: string;
  /** 3 curated elements per archetype -> 15 distinct shapes x 3 = 45 varied monsters (9 per element!) */
  elements: [ElementId, ElementId, ElementId];
}

const BASE_ARCHETYPES: BaseArchetype[] = [
  // 11 Distinct Regular Monster Silhouettes
  {
    spriteId: 'dire_wolf',
    nameEn: 'Dire Wolf',
    nameVi: 'Sói Hoang',
    zone: 1,
    isBoss: false,
    baseHp: 82,
    baseAtk: 15,
    goldReward: 24,
    xpReward: 32,
    tauntVi: 'Cổ ngữ trên vai Sói Hoang rực sáng trước cú vồ!',
    elements: ['shadow', 'holy', 'water'],
  },
  {
    spriteId: 'spore_cap',
    nameEn: 'Spore Cap',
    nameVi: 'Quái Nấm Gai',
    zone: 1,
    isBoss: false,
    baseHp: 76,
    baseAtk: 14,
    goldReward: 22,
    xpReward: 30,
    tauntVi: 'Bào tử bay mù mịt khi Quái Nấm Gai lao tới!',
    elements: ['earth', 'fire', 'shadow'],
  },
  {
    spriteId: 'snap_vine',
    nameEn: 'Snapjaw Vine',
    nameVi: 'Cây Ăn Thịt',
    zone: 1,
    isBoss: false,
    baseHp: 90,
    baseAtk: 16,
    goldReward: 28,
    xpReward: 36,
    tauntVi: 'Hàm răng sắc nhọn của Cây Ăn Thịt mở rộng đe dọa!',
    elements: ['earth', 'water', 'fire'],
  },
  {
    spriteId: 'dread_bat',
    nameEn: 'Dread Bat',
    nameVi: 'Dơi Quỷ Cánh Rách',
    zone: 1,
    isBoss: false,
    baseHp: 78,
    baseAtk: 16,
    goldReward: 26,
    xpReward: 34,
    tauntVi: 'Đôi cánh rách rít lên từ trên cao bổ nhào xuống!',
    elements: ['shadow', 'fire', 'water'],
  },
  {
    spriteId: 'tusk_boar',
    nameEn: 'Tusk Boar',
    nameVi: 'Lợn Rừng Chiến Giáp',
    zone: 1,
    isBoss: false,
    baseHp: 96,
    baseAtk: 17,
    goldReward: 30,
    xpReward: 38,
    tauntVi: 'Cặp ngà cong sắc lẹm húc tung mặt sàn đá!',
    elements: ['earth', 'fire', 'holy'],
  },
  {
    spriteId: 'lantern_gourd',
    nameEn: 'Lantern Gourd',
    nameVi: 'Bí Ngô Đèn Lồng',
    zone: 2,
    isBoss: false,
    baseHp: 112,
    baseAtk: 19,
    goldReward: 36,
    xpReward: 48,
    tauntVi: 'Ánh lửa ma quái bùng lên từ nụ cười Bí Ngô!',
    elements: ['fire', 'shadow', 'holy'],
  },
  {
    spriteId: 'mandrake_shrieker',
    nameEn: 'Mandrake',
    nameVi: 'Củ Ma Rễ Độc',
    zone: 2,
    isBoss: false,
    baseHp: 120,
    baseAtk: 21,
    goldReward: 40,
    xpReward: 52,
    tauntVi: 'Tiếng thét chói tai của Củ Ma làm rung chuyển mặt đất!',
    elements: ['earth', 'holy', 'water'],
  },
  {
    spriteId: 'crystal_spider',
    nameEn: 'Crystal Spider',
    nameVi: 'Nhện Pha Lê',
    zone: 2,
    isBoss: false,
    baseHp: 126,
    baseAtk: 22,
    goldReward: 44,
    xpReward: 56,
    tauntVi: 'Các gai tinh thể trên lưng Nhện lóe tia sáng sắc lạnh!',
    elements: ['shadow', 'water', 'holy'],
  },
  {
    spriteId: 'venom_scorpion',
    nameEn: 'Venom Scorpion',
    nameVi: 'Bọ Cạp Hầm Mộ',
    zone: 2,
    isBoss: false,
    baseHp: 134,
    baseAtk: 23,
    goldReward: 46,
    xpReward: 60,
    tauntVi: 'Ngòi đuôi cong vút nhỏ giọt độc tố nóng rẫy!',
    elements: ['fire', 'earth', 'shadow'],
  },
  {
    spriteId: 'blade_mantis',
    nameEn: 'Blade Mantis',
    nameVi: 'Bọ Ngựa Song Kiếm',
    zone: 3,
    isBoss: false,
    baseHp: 148,
    baseAtk: 25,
    goldReward: 52,
    xpReward: 66,
    tauntVi: 'Cặp lưỡi liềm xanh biếc chém gió vun vút!',
    elements: ['earth', 'water', 'holy'],
  },
  {
    spriteId: 'nightshade_bloom',
    nameEn: 'Nightshade Bloom',
    nameVi: 'Hoa Độc Ánh Trăng',
    zone: 3,
    isBoss: false,
    baseHp: 156,
    baseAtk: 26,
    goldReward: 56,
    xpReward: 70,
    tauntVi: 'Con mắt cổ ngữ giữa đài hoa thôi miên con mồi!',
    elements: ['water', 'shadow', 'holy'],
  },
  {
    spriteId: 'shell_snail',
    nameEn: 'Spiral Snail',
    nameVi: 'Ốc Sên Giáp Xoắn',
    zone: 1,
    isBoss: false,
    baseHp: 104,
    baseAtk: 13,
    goldReward: 26,
    xpReward: 34,
    tauntVi: 'Lớp vỏ xoắn cứng như đá chặn đứng mọi đòn yếu!',
    elements: ['earth', 'water', 'holy'],
  },
  {
    spriteId: 'frost_wraith',
    nameEn: 'Frost Wraith',
    nameVi: 'Bóng Ma Băng Giá',
    zone: 2,
    isBoss: false,
    baseHp: 118,
    baseAtk: 22,
    goldReward: 42,
    xpReward: 54,
    tauntVi: 'Hàn khí băng tinh tỏa ra lạnh buốt sống lưng!',
    elements: ['water', 'shadow', 'holy'],
  },
  {
    spriteId: 'hornet_stinger',
    nameEn: 'Abyssal Hornet',
    nameVi: 'Ong Bắp Cày Hầm Mộ',
    zone: 2,
    isBoss: false,
    baseHp: 102,
    baseAtk: 24,
    goldReward: 40,
    xpReward: 52,
    tauntVi: 'Tiếng vo ve rợn người kèm ngòi chích sắc lẹm!',
    elements: ['fire', 'earth', 'shadow'],
  },
  {
    spriteId: 'bog_toad',
    nameEn: 'Mossy Bog Toad',
    nameVi: 'Cóc Rêu Đầm Lầy',
    zone: 3,
    isBoss: false,
    baseHp: 164,
    baseAtk: 24,
    goldReward: 52,
    xpReward: 66,
    tauntVi: 'Cóc Rêu khổng lồ phồng cổ họng chuẩn bị phun độc!',
    elements: ['earth', 'water', 'fire'],
  },
  {
    spriteId: 'plague_rat',
    nameEn: 'Bloodclaw Rat',
    nameVi: 'Chuột Chiến Móng Đỏ',
    zone: 1,
    isBoss: false,
    baseHp: 84,
    baseAtk: 17,
    goldReward: 28,
    xpReward: 35,
    tauntVi: 'Bộ móng vuốt đỏ rực lao xẹt qua trong bóng tối!',
    elements: ['shadow', 'fire', 'earth'],
  },

  // 4 Distinct Boss Silhouettes (12 Elemental Bosses total across 5 elements!)
  {
    spriteId: 'mycelium_king',
    nameEn: 'Mycelium King',
    nameVi: 'Vua Nấm Cổ Thụ',
    zone: 1,
    isBoss: true,
    baseHp: 160,
    baseAtk: 21,
    goldReward: 68,
    xpReward: 88,
    tauntVi: 'BOSS! Vương miện nấm tỏa hào quang nguyên tố áp đảo!',
    elements: ['earth', 'shadow', 'fire'],
  },
  {
    spriteId: 'hollow_harvester',
    nameEn: 'Hollow Harvester',
    nameVi: 'Bù Nhìn Bí Ngô',
    zone: 2,
    isBoss: true,
    baseHp: 215,
    baseAtk: 27,
    goldReward: 96,
    xpReward: 122,
    tauntVi: 'BOSS! Lưỡi hái nguyên tố lóe sáng sau lớp áo choàng rách!',
    elements: ['fire', 'shadow', 'holy'],
  },
  {
    spriteId: 'stone_gargoyle',
    nameEn: 'Stone Gargoyle',
    nameVi: 'Thạch Quỷ Canh Cổng',
    zone: 2,
    isBoss: true,
    baseHp: 245,
    baseAtk: 29,
    goldReward: 118,
    xpReward: 145,
    tauntVi: 'BOSS! Đôi cánh đá cổ nứt toác bừng cháy cổ ngữ!',
    elements: ['holy', 'water', 'earth'],
  },
  {
    spriteId: 'blight_treant',
    nameEn: 'Blightroot Ancient',
    nameVi: 'Cổ Thụ Ma Vương',
    zone: 3,
    isBoss: true,
    baseHp: 285,
    baseAtk: 32,
    goldReward: 150,
    xpReward: 180,
    tauntVi: 'BOSS ĐẠI TẦNG! Trái tim cổ ngữ rực sáng giữa thân cổ thụ!',
    elements: ['fire', 'water', 'holy'],
  },
];

/**
 * 15 Distinct 16-bit Monster Silhouettes × 3 Curated Elements = 45 Unique Elemental Monsters!
 * (Exactly 9 monsters per element: Shadow 9, Holy 9, Earth 9, Water 9, Fire 9)
 */
export const MONSTER_TEMPLATES: MonsterTemplate[] = BASE_ARCHETYPES.flatMap((base) =>
  base.elements.map((el) => {
    const meta = ELEMENTS[el];
    return {
      id: `${base.spriteId}_${el}`,
      spriteId: base.spriteId,
      element: el,
      nameEn: `${meta.nameEn} ${base.nameEn}`,
      nameVi: `${base.nameVi} ${meta.nameVi}`,
      zone: base.zone,
      isBoss: base.isBoss,
      baseHp: Math.round(base.baseHp * meta.hpMult),
      baseAtk: Math.round(base.baseAtk * meta.atkMult),
      goldReward: Math.round(base.goldReward * meta.goldMult),
      xpReward: Math.round(base.xpReward * meta.xpMult),
      tauntVi: `[${meta.icon} ${meta.nameVi}] ${base.tauntVi}`,
    };
  }),
);

export function getZoneForFloor(floor: number): DungeonZoneId {
  return getCaveMap(floor).tier;
}

export function spawnMonsterForFloor(floor: number) {
  const cave = getCaveMap(floor);
  const zone = cave.tier;
  const isBoss = cave.isBossMap;
  const cycle = Math.floor((floor - 1) / 15);

  const element = ELEMENT_ORDER[(floor - 1 + cycle * 2) % ELEMENT_ORDER.length];
  const candidates = MONSTER_TEMPLATES.filter(
    (m) => m.zone === zone && m.isBoss === isBoss && m.element === element,
  );
  const zonePool = MONSTER_TEMPLATES.filter((m) => m.zone === zone && m.isBoss === isBoss);
  const anyBossPool = MONSTER_TEMPLATES.filter((m) => m.isBoss === isBoss);
  const pool = candidates.length > 0 ? candidates : zonePool.length > 0 ? zonePool : anyBossPool;

  const pickIndex = (floor - 1 + cycle * 3) % pool.length;
  const baseTemplate = pool[pickIndex] ?? MONSTER_TEMPLATES[0];
  const template =
    isBoss && cave.bossTitleVi
      ? { ...baseTemplate, nameVi: cave.bossTitleVi }
      : baseTemplate;

  const hpScale = 1 + (floor - 1) * 0.045;
  const atkScale = 1 + (floor - 1) * 0.03;

  const maxHp = Math.round(template.baseHp * hpScale);
  const atk = Math.round(template.baseAtk * atkScale);

  return {
    template,
    floor,
    maxHp,
    hp: maxHp,
    atk,
    stunnedTurns: 0,
    enraged: false,
  };
}
