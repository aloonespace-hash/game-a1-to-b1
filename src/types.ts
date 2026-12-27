export type QuestionMode = 'context_meaning' | 'fill_blank' | 'synonym' | 'antonym';

export type DungeonZoneId = 1 | 2 | 3;

export type ElementId = 'shadow' | 'holy' | 'earth' | 'water' | 'fire';

export interface VocabEntry {
  id: string;
  word: string;
  pos: 'v.' | 'n.' | 'adj.' | 'adv.' | 'phr. v.';
  ipa: string;
  vi: string;
  zone: DungeonZoneId;
  /** Sentence with the target word wrapped in **word** (exact form in sentence) */
  contextEn: string;
  /** Vietnamese translation of the context sentence */
  contextVi: string;
  /** The exact inflected form appearing inside **...** in contextEn */
  targetInSentence: string;
  /** Plausible Vietnamese distractors for context_meaning mode */
  viDistractors: [string, string, string];
  /** Plausible English B1 distractors for fill_blank mode (matching part of speech/tense) */
  blankDistractors: [string, string, string];
  /** Optional B1 synonym question */
  synonym?: {
    answer: string;
    distractors: [string, string, string];
  };
  /** Optional B1 antonym question */
  antonym?: {
    answer: string;
    distractors: [string, string, string];
  };
}

export interface BattleQuestion {
  vocab: VocabEntry;
  mode: QuestionMode;
  badgeText: string;
  promptHtml: string;
  subPrompt?: string;
  options: {
    label: string;
    isCorrect: boolean;
  }[];
  speakText: string;
}

export interface SrsRecord {
  wordId: string;
  box: number; // 1 (needs review) -> 5 (mastered)
  correct: number;
  wrong: number;
  nextDueTurn: number;
  lastSeenAt: number;
}

export type MonsterSpriteId =
  | 'dire_wolf'
  | 'spore_cap'
  | 'snap_vine'
  | 'mycelium_king'
  | 'lantern_gourd'
  | 'mandrake_shrieker'
  | 'hollow_harvester'
  | 'nightshade_bloom'
  | 'bark_stalker'
  | 'blight_treant'
  | 'crystal_spider'
  | 'venom_scorpion'
  | 'blade_mantis'
  | 'dread_bat'
  | 'tusk_boar'
  | 'stone_gargoyle'
  | 'shell_snail'
  | 'frost_wraith'
  | 'hornet_stinger'
  | 'bog_toad'
  | 'plague_rat';

export interface MonsterTemplate {
  id: string;
  spriteId: MonsterSpriteId;
  element: ElementId;
  nameEn: string;
  nameVi: string;
  zone: DungeonZoneId;
  isBoss: boolean;
  baseHp: number;
  baseAtk: number;
  goldReward: number;
  xpReward: number;
  tauntVi: string;
}

export interface ActiveMonster {
  template: MonsterTemplate;
  floor: number;
  maxHp: number;
  hp: number;
  atk: number;
  stunnedTurns: number;
  enraged: boolean;
}

export interface PlayerState {
  level: number;
  xp: number;
  xpToNext: number;
  maxHp: number;
  hp: number;
  atk: number;
  rage: number; // 0..100
  light: number; // 0..100 Lantern Light Gauge
  lanternLevel: number;
  gold: number;
  potions: number;
  runes: number;
  combo: number;
  bestCombo: number;
  floor: number; // Current Cave Map (1..60+)
  bestFloor: number;
  monstersDefeated: number;
  swordLevel: number;
  armorLevel: number;
  turnCounter: number;
  unlockedBranches: string[];
  fogChallengeMode: boolean;
}

export interface SaveData {
  player: PlayerState;
  srs: Record<string, SrsRecord>;
  settings: {
    sfxEnabled: boolean;
    autoSpeak: boolean;
  };
}
