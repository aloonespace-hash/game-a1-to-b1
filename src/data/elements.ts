import type { ElementId } from '../types';

export interface ElementMeta {
  id: ElementId;
  nameVi: string;
  nameEn: string;
  icon: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  auraRgba: string;
  /** 5-step hue-shifted 16-bit color ramp (darkest -> brightest) for sprite recoloring */
  ramp: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  /** Glowing rune / eye accent color */
  glowRgb: [number, number, number];
  /** Gameplay stat modifiers */
  hpMult: number;
  atkMult: number;
  goldMult: number;
  xpMult: number;
  speedPenaltyMs: number;
  traitVi: string;
}

export const ELEMENTS: Record<ElementId, ElementMeta> = {
  shadow: {
    id: 'shadow',
    nameVi: 'Bóng Tối',
    nameEn: 'Shadow',
    icon: '🌑',
    badgeBg: '#27143b',
    badgeBorder: '#b25cff',
    badgeText: '#e6c7ff',
    auraRgba: 'rgba(178, 92, 255, 0.25)',
    ramp: [
      [34, 18, 56],
      [62, 34, 102],
      [104, 58, 164],
      [158, 102, 224],
      [220, 184, 255],
    ],
    glowRgb: [232, 92, 255],
    hpMult: 1.0,
    atkMult: 1.15,
    goldMult: 1.05,
    xpMult: 1.2,
    speedPenaltyMs: 0,
    traitVi: '+15% ATK • +20% XP',
  },
  holy: {
    id: 'holy',
    nameVi: 'Thánh Quang',
    nameEn: 'Holy',
    icon: '✨',
    badgeBg: '#362b12',
    badgeBorder: '#ffd54f',
    badgeText: '#fff2b2',
    auraRgba: 'rgba(255, 213, 79, 0.24)',
    ramp: [
      [82, 62, 34],
      [134, 108, 56],
      [188, 162, 96],
      [234, 214, 148],
      [255, 248, 214],
    ],
    glowRgb: [255, 242, 112],
    hpMult: 1.12,
    atkMult: 1.0,
    goldMult: 1.25,
    xpMult: 1.05,
    speedPenaltyMs: 0,
    traitVi: '+12% HP • +25%G',
  },
  earth: {
    id: 'earth',
    nameVi: 'Địa Cổ',
    nameEn: 'Earth',
    icon: '🌿',
    badgeBg: '#192e1b',
    badgeBorder: '#68cf5b',
    badgeText: '#c8ffbf',
    auraRgba: 'rgba(104, 207, 91, 0.22)',
    ramp: [
      [44, 34, 22],
      [78, 62, 34],
      [124, 102, 50],
      [172, 152, 74],
      [216, 206, 118],
    ],
    glowRgb: [134, 242, 96],
    hpMult: 1.22,
    atkMult: 0.96,
    goldMult: 1.1,
    xpMult: 1.05,
    speedPenaltyMs: 0,
    traitVi: '+22% HP (Giáp dày)',
  },
  water: {
    id: 'water',
    nameVi: 'Băng Thủy',
    nameEn: 'Water',
    icon: '💧',
    badgeBg: '#12293d',
    badgeBorder: '#38d9ff',
    badgeText: '#c4f4ff',
    auraRgba: 'rgba(56, 217, 255, 0.24)',
    ramp: [
      [20, 44, 74],
      [34, 78, 128],
      [54, 124, 186],
      [96, 184, 238],
      [176, 236, 255],
    ],
    glowRgb: [96, 248, 255],
    hpMult: 1.05,
    atkMult: 1.05,
    goldMult: 1.1,
    xpMult: 1.1,
    speedPenaltyMs: 1500,
    traitVi: 'CRIT -1.5s',
  },
  fire: {
    id: 'fire',
    nameVi: 'Hỏa Ngục',
    nameEn: 'Fire',
    icon: '🔥',
    badgeBg: '#3b1515',
    badgeBorder: '#ff5d38',
    badgeText: '#ffd0c2',
    auraRgba: 'rgba(255, 93, 56, 0.26)',
    ramp: [
      [62, 18, 20],
      [118, 30, 26],
      [182, 54, 32],
      [236, 106, 44],
      [255, 196, 84],
    ],
    glowRgb: [255, 224, 74],
    hpMult: 0.96,
    atkMult: 1.2,
    goldMult: 1.15,
    xpMult: 1.15,
    speedPenaltyMs: 0,
    traitVi: '+20% ATK',
  },
};

export const ELEMENT_ORDER: ElementId[] = ['shadow', 'holy', 'earth', 'water', 'fire'];
