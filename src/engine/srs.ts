import { VOCAB_A1_A2 } from '../data/vocabA1A2';
import { VOCAB_B1 } from '../data/vocabB1';
import type {
  BattleQuestion,
  DungeonZoneId,
  PlayerState,
  QuestionMode,
  SaveData,
  SrsRecord,
  VocabEntry,
} from '../types';

export const ALL_VOCAB: VocabEntry[] = [...VOCAB_A1_A2, ...VOCAB_B1];

const STORAGE_KEY = 'lexicon_blade_b1_save_v1';

export function createInitialPlayer(): PlayerState {
  return {
    level: 1,
    xp: 0,
    xpToNext: 80,
    maxHp: 110,
    hp: 110,
    atk: 26,
    rage: 0,
    light: 100,
    lanternLevel: 1,
    gold: 20,
    potions: 2,
    runes: 2,
    combo: 0,
    bestCombo: 0,
    floor: 1,
    bestFloor: 1,
    monstersDefeated: 0,
    swordLevel: 1,
    armorLevel: 1,
    turnCounter: 0,
    unlockedBranches: ['a1_survival'],
    fogChallengeMode: false,
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        player: { ...createInitialPlayer(), ...(parsed.player ?? {}) },
        srs: parsed.srs ?? {},
        settings: {
          sfxEnabled: parsed.settings?.sfxEnabled ?? true,
          autoSpeak: parsed.settings?.autoSpeak ?? false,
        },
      };
    }
  } catch {
    // Fallback to clean save if storage is corrupted or unavailable
  }

  return {
    player: createInitialPlayer(),
    srs: {},
    settings: {
      sfxEnabled: true,
      autoSpeak: false,
    },
  };
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors in restricted webviews
  }
}

export function recordSrsAnswer(
  srs: Record<string, SrsRecord>,
  wordId: string,
  isCorrect: boolean,
  currentTurn: number,
): SrsRecord {
  const prev = srs[wordId] ?? {
    wordId,
    box: 1,
    correct: 0,
    wrong: 0,
    nextDueTurn: 0,
    lastSeenAt: Date.now(),
  };

  let nextBox = prev.box;
  let intervalTurns = 3;

  if (isCorrect) {
    nextBox = Math.min(5, prev.box + 1);
    const intervals = [0, 3, 6, 12, 22, 40];
    intervalTurns = intervals[nextBox] ?? 20;
  } else {
    // Missed word returns quickly so the player truly masters it
    nextBox = 1;
    intervalTurns = 2;
  }

  const updated: SrsRecord = {
    wordId,
    box: nextBox,
    correct: prev.correct + (isCorrect ? 1 : 0),
    wrong: prev.wrong + (isCorrect ? 0 : 1),
    nextDueTurn: currentTurn + intervalTurns,
    lastSeenAt: Date.now(),
  };

  srs[wordId] = updated;
  return updated;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatHighlightedSentence(contextEn: string): string {
  const safe = escapeHtml(contextEn);
  return safe.replace(/\*\*(.+?)\*\*/g, '<mark class="q-highlight">$1</mark>');
}

function formatBlankSentence(contextEn: string): string {
  const safe = escapeHtml(contextEn);
  return safe.replace(/\*\*(.+?)\*\*/g, '<span class="q-blank">________</span>');
}

function stripMarkers(contextEn: string): string {
  return contextEn.replace(/\*\*/g, '');
}

/**
 * Picks the next B1 vocabulary word using SRS priority + zone progression.
 */
export function pickNextVocab(
  srs: Record<string, SrsRecord>,
  zone: DungeonZoneId,
  currentTurn: number,
  recentWordIds: string[],
): VocabEntry {
  const recentSet = new Set(recentWordIds.slice(-3));

  // 1. High-priority SRS review: words the player got wrong or are due now
  const dueReviews = ALL_VOCAB.filter((entry) => {
    const rec = srs[entry.id];
    if (!rec) return false;
    if (recentSet.has(entry.id)) return false;
    return rec.nextDueTurn <= currentTurn;
  }).sort((a, b) => {
    const ra = srs[a.id];
    const rb = srs[b.id];
    return ra.box - rb.box || ra.nextDueTurn - rb.nextDueTurn;
  });

  if (dueReviews.length > 0 && (srs[dueReviews[0].id].box === 1 || Math.random() < 0.65)) {
    return dueReviews[0];
  }

  // 2. Prioritize words matching current geological CEFR tier (1=A1, 2=A2, 3=B1)
  const exactTierPool = ALL_VOCAB.filter((w) => w.zone === zone && !recentSet.has(w.id));
  const unseenExact = exactTierPool.filter((w) => !srs[w.id]);
  if (unseenExact.length > 0) {
    return unseenExact[Math.floor(Math.random() * unseenExact.length)];
  }
  if (exactTierPool.length > 0 && Math.random() < 0.72) {
    return exactTierPool[Math.floor(Math.random() * exactTierPool.length)];
  }

  // 3. Any unseen word from full deck
  const anyUnseen = ALL_VOCAB.filter((w) => !srs[w.id] && !recentSet.has(w.id));
  if (anyUnseen.length > 0) {
    return anyUnseen[Math.floor(Math.random() * anyUnseen.length)];
  }

  // 4. Lowest mastery word not recently asked
  const fallback = ALL_VOCAB.filter((w) => !recentSet.has(w.id)).sort((a, b) => {
    const ba = srs[a.id]?.box ?? 0;
    const bb = srs[b.id]?.box ?? 0;
    return ba - bb;
  });

  const topSlice = fallback.slice(0, Math.min(6, fallback.length));
  return topSlice[Math.floor(Math.random() * topSlice.length)] ?? ALL_VOCAB[0];
}

/**
 * Generates a contextual B1 BattleQuestion (context_meaning, fill_blank, synonym, or antonym).
 */
export function buildBattleQuestion(
  vocab: VocabEntry,
  srsRecord: SrsRecord | undefined,
  isBoss: boolean,
): BattleQuestion {
  const availableModes: QuestionMode[] = ['context_meaning', 'fill_blank'];
  if (vocab.synonym) availableModes.push('synonym');
  if (vocab.antonym) availableModes.push('antonym');

  let mode: QuestionMode;
  if (!srsRecord || srsRecord.correct === 0) {
    // First encounter with a word: mostly contextual meaning so the player learns it cleanly
    mode = Math.random() < 0.72 ? 'context_meaning' : 'fill_blank';
  } else if (isBoss && (vocab.synonym || vocab.antonym) && Math.random() < 0.5) {
    const lexicalModes = availableModes.filter((m) => m === 'synonym' || m === 'antonym');
    mode = lexicalModes[Math.floor(Math.random() * lexicalModes.length)];
  } else {
    mode = availableModes[Math.floor(Math.random() * availableModes.length)];
  }

  if (mode === 'fill_blank') {
    const options = shuffle([
      { label: vocab.targetInSentence, isCorrect: true },
      ...vocab.blankDistractors.map((d) => ({ label: d, isCorrect: false })),
    ]);

    return {
      vocab,
      mode,
      badgeText: 'ĐIỀN TỪ',
      promptHtml: formatBlankSentence(vocab.contextEn),
      subPrompt: `(${vocab.pos}) ${vocab.vi}`,
      options,
      speakText: stripMarkers(vocab.contextEn),
    };
  }

  if (mode === 'synonym' && vocab.synonym) {
    const options = shuffle([
      { label: vocab.synonym.answer, isCorrect: true },
      ...vocab.synonym.distractors.map((d) => ({ label: d, isCorrect: false })),
    ]);

    return {
      vocab,
      mode,
      badgeText: 'ĐỒNG NGHĨA',
      promptHtml: formatHighlightedSentence(vocab.contextEn),
      subPrompt: `Đồng nghĩa với "${vocab.word}":`,
      options,
      speakText: vocab.word,
    };
  }

  if (mode === 'antonym' && vocab.antonym) {
    const options = shuffle([
      { label: vocab.antonym.answer, isCorrect: true },
      ...vocab.antonym.distractors.map((d) => ({ label: d, isCorrect: false })),
    ]);

    return {
      vocab,
      mode,
      badgeText: 'TRÁI NGHĨA',
      promptHtml: formatHighlightedSentence(vocab.contextEn),
      subPrompt: `Trái nghĩa với "${vocab.word}":`,
      options,
      speakText: vocab.word,
    };
  }

  // Default: context_meaning
  const options = shuffle([
    { label: vocab.vi, isCorrect: true },
    ...vocab.viDistractors.map((d) => ({ label: d, isCorrect: false })),
  ]);

  return {
    vocab,
    mode: 'context_meaning',
    badgeText: 'NGỮ CẢNH',
    promptHtml: formatHighlightedSentence(vocab.contextEn),
    subPrompt: `"${vocab.word}" (${vocab.pos}) ${vocab.ipa}:`,
    options,
    speakText: vocab.word,
  };
}

export function getMasteryStats(srs: Record<string, SrsRecord>) {
  const total = ALL_VOCAB.length;
  let seen = 0;
  let mastered = 0;
  let needsReview = 0;

  for (const w of ALL_VOCAB) {
    const rec = srs[w.id];
    if (!rec) continue;
    seen++;
    if (rec.box >= 3) mastered++;
    if (rec.box === 1) needsReview++;
  }

  return { total, seen, mastered, needsReview };
}
