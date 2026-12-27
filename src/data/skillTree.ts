export type SkillBranchId =
  | 'a1_survival'
  | 'a2_travel_trade'
  | 'b1_action_verbs'
  | 'b1_work_logic'
  | 'b1_emotion_nuance'
  | 'b1_ancient_mastery';

export interface SkillBranchNode {
  id: SkillBranchId;
  icon: string;
  nameVi: string;
  cefr: 'A1' | 'A2' | 'B1';
  costGold: number;
  parentId?: SkillBranchId;
  passiveVi: string;
  /** Word IDs belonging to this branch (unmasks answers once unlocked!) */
  wordIds: string[];
}

export const SKILL_TREE_BRANCHES: SkillBranchNode[] = [
  {
    id: 'a1_survival',
    icon: '☀️',
    nameVi: 'Sinh Tồn Cửa Hang',
    cefr: 'A1',
    costGold: 0,
    passiveVi: 'Mở sẵn: Hiện rõ từ A1',
    wordIds: [
      'a1_introduce',
      'a1_backpack',
      'a1_quiet',
      'a1_borrow',
      'a1_weather',
      'a1_delicious',
      'a1_between',
      'a1_headache',
      'a1_careful',
      'a1_remember',
    ],
  },
  {
    id: 'a2_travel_trade',
    icon: '💎',
    nameVi: 'Thương Mại & Địa Đạo',
    cefr: 'A2',
    costGold: 15,
    parentId: 'a1_survival',
    passiveVi: 'Giải mờ A2 • +10% Vàng',
    wordIds: [
      'a2_receipt',
      'a2_luggage',
      'a2_delay',
      'a2_comfortable',
      'a2_invitation',
      'a2_advice',
      'a2_turn_on',
      'a2_look_for',
      'a2_exchange',
      'a2_prepare',
    ],
  },
  {
    id: 'b1_action_verbs',
    icon: '⚡',
    nameVi: 'Hành Động & Ý Chí',
    cefr: 'B1',
    costGold: 25,
    parentId: 'a2_travel_trade',
    passiveVi: 'Giải mờ động từ B1 • +3 ATK',
    wordIds: [
      'accomplish',
      'persuade',
      'postpone',
      'afford',
      'appreciate',
      'encourage',
      'concentrate',
      'prevent',
      'purchase',
      'hesitate',
      'overcome',
      'reduce',
      'recognize',
      'struggle',
      'guarantee',
      'adapt',
      'ignore',
    ],
  },
  {
    id: 'b1_work_logic',
    icon: '🧠',
    nameVi: 'Tư Duy & Đàm Phán',
    cefr: 'B1',
    costGold: 35,
    parentId: 'b1_action_verbs',
    passiveVi: 'Giải mờ logic B1 • +10% Nộ',
    wordIds: [
      'obstacle',
      'consequence',
      'negotiate',
      'accurate',
      'efficient',
      'essential',
      'obvious',
      'permanent',
      'temporary',
      'potential',
      'valuable',
      'urgent',
    ],
  },
  {
    id: 'b1_emotion_nuance',
    icon: '🎭',
    nameVi: 'Cảm Xúc & Sắc Thái',
    cefr: 'B1',
    costGold: 45,
    parentId: 'b1_action_verbs',
    passiveVi: 'Giải mờ cảm xúc B1 • +15 HP',
    wordIds: [
      'reliable',
      'exhausted',
      'generous',
      'familiar',
      'anxious',
      'flexible',
      'reluctant',
      'fragile',
      'ambitious',
      'scarce',
      'massive',
    ],
  },
  {
    id: 'b1_ancient_mastery',
    icon: '🔮',
    nameVi: 'Cổ Ngữ Thánh Địa',
    cefr: 'B1',
    costGold: 60,
    parentId: 'b1_work_logic',
    passiveVi: 'Giải mờ Boss B1 • +15% CRIT',
    wordIds: ['survive', 'vanish', 'resist', 'betray', 'witness'],
  },
];

export function getBranchForWord(wordId: string): SkillBranchNode {
  return (
    SKILL_TREE_BRANCHES.find((b) => b.wordIds.includes(wordId)) ??
    SKILL_TREE_BRANCHES[SKILL_TREE_BRANCHES.length - 1]
  );
}

/**
 * Masks an answer option so ONLY the first and last letters (or first & last words for multi-word Vietnamese)
 * remain visible as hints!
 */
export function maskFirstLastHint(text: string): string {
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/);

  // Single English word (e.g. "accomplish" -> "a _ _ _ _ _ _ _ _ h")
  if (words.length === 1) {
    if (trimmed.length <= 2) return trimmed;
    const first = trimmed[0];
    const last = trimmed[trimmed.length - 1];
    const middleCount = Math.min(8, trimmed.length - 2);
    return `${first} ${'•'.repeat(middleCount)} ${last}`;
  }

  // Two words (e.g. "worn out" -> "w••n o•t" or "hoãn lại" -> "hoãn ••• lại" / first & last letter)
  if (words.length === 2) {
    const maskOne = (w: string) =>
      w.length <= 2 ? w : `${w[0]}${'•'.repeat(Math.min(4, w.length - 2))}${w[w.length - 1]}`;
    return `${maskOne(words[0])}  ${maskOne(words[1])}`;
  }

  // Multi-word Vietnamese phrase (e.g. "hoàn thành, đạt được" -> "hoàn ••• được")
  const firstWord = words[0].replace(/,$/, '');
  const lastWord = words[words.length - 1];
  return `${firstWord} ••• ${lastWord}`;
}
