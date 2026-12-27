import './styles.css';
import { getCaveMap, type CaveMapDef } from './data/caveMaps';
import { ELEMENTS } from './data/elements';
import { getZoneForFloor, spawnMonsterForFloor } from './data/monsters';
import {
  getBranchForWord,
  maskFirstLastHint,
  SKILL_TREE_BRANCHES,
} from './data/skillTree';
import { audio } from './engine/audio';
import { BattleCanvasRenderer, type MoveDirection } from './engine/battleCanvas';
import { CastlevaniaMapRenderer } from './engine/castlevaniaMap';
import {
  ALL_VOCAB,
  buildBattleQuestion,
  createInitialPlayer,
  getMasteryStats,
  loadSaveData,
  persistSaveData,
  pickNextVocab,
  recordSrsAnswer,
} from './engine/srs';
import type { ActiveMonster, BattleQuestion, SaveData } from './types';

// Progressive-enhancement fallback for <dialog closedby="any"> per Modern Web Guidance
function installDialogLightDismissFallback(): void {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const outside = (e: PointerEvent, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
}

class LexiconBladeGame {
  private save: SaveData;
  private monster: ActiveMonster;
  private currentQuestion: BattleQuestion | null = null;
  private recentWordIds: string[] = [];

  private renderer: BattleCanvasRenderer;
  private cvMap: CastlevaniaMapRenderer;

  // Turn state
  private awaitingNext = false;
  private awaitingPathChoice = false;
  private nextRoomElite = false;
  private ultimateArmed = false;
  private runeUsedThisTurn = false;
  private questionStartMs = 0;
  private speedTimerId = 0;
  private autoAdvanceTimerId = 0;
  private readonly speedWindowMs = 9000;

  // Grimoire, House (Flashcard) & Forge (Spelling) state
  private grimoireFilter: 'review' | 'mastered' | 'all' = 'review';
  private houseVocab = ALL_VOCAB[0];
  private forgeVocab = ALL_VOCAB[0];
  private forgeStreak = 0;

  // DOM Elements
  private elFloorBadge = document.getElementById('floor-badge')!;
  private elZoneName = document.getElementById('zone-name')!;
  private elHeroLevel = document.getElementById('hero-level')!;
  private elGoldCount = document.getElementById('gold-count')!;
  private elComboPill = document.getElementById('combo-pill')!;
  private elComboText = document.getElementById('combo-text')!;
  private elBossPill = document.getElementById('boss-pill')!;

  private elHeroHpText = document.getElementById('hero-hp-text')!;
  private elHeroHpFill = document.getElementById('hero-hp-fill')!;
  private elHeroRageFill = document.getElementById('hero-rage-fill')!;
  private elMonsterName = document.getElementById('monster-name')!;
  private elMonsterHpText = document.getElementById('monster-hp-text')!;
  private elMonsterHpFill = document.getElementById('monster-hp-fill')!;
  private elMonsterIntent = document.getElementById('monster-intent')!;

  private elModeBadge = document.getElementById('mode-badge')!;
  private elSpeedFill = document.getElementById('speed-fill')!;
  private elSpeedLabel = document.getElementById('speed-label')!;
  private elPromptSentence = document.getElementById('prompt-sentence')!;
  private elSubPrompt = document.getElementById('sub-prompt')!;
  private elOptionsGrid = document.getElementById('options-grid')!;

  private elFeedbackCard = document.getElementById('feedback-card')!;
  private elFeedbackStatus = document.getElementById('feedback-status')!;
  private elFeedbackWordLine = document.getElementById('feedback-word-line')!;
  private elFeedbackViLine = document.getElementById('feedback-vi-line')!;
  private elAutoNextFill = document.getElementById('auto-next-fill')!;
  private elQuestionCard = document.getElementById('question-card')!;
  private elForkCard = document.getElementById('fork-card')!;
  private elForkTitle = document.getElementById('fork-title')!;
  private elForkOptions = document.getElementById('fork-options')!;

  private elBtnUltimate = document.getElementById('btn-ultimate') as HTMLButtonElement;
  private elUltimateSub = document.getElementById('ultimate-sub')!;
  private elBtnPotion = document.getElementById('btn-potion') as HTMLButtonElement;
  private elPotionSub = document.getElementById('potion-sub')!;
  private elBtnRune = document.getElementById('btn-rune') as HTMLButtonElement;
  private elRuneSub = document.getElementById('rune-sub')!;

  // Dialogs
  private mapDialog = document.getElementById('map-dialog') as HTMLDialogElement;
  private skillTreeDialog = document.getElementById('skilltree-dialog') as HTMLDialogElement;
  private houseDialog = document.getElementById('house-dialog') as HTMLDialogElement;
  private shopDialog = document.getElementById('shop-dialog') as HTMLDialogElement;
  private grimoireDialog = document.getElementById('grimoire-dialog') as HTMLDialogElement;
  private helpDialog = document.getElementById('help-dialog') as HTMLDialogElement;
  private outcomeDialog = document.getElementById('outcome-dialog') as HTMLDialogElement;

  constructor() {
    installDialogLightDismissFallback();
    this.save = loadSaveData();
    audio.sfxEnabled = this.save.settings.sfxEnabled;

    // Ensure hero is alive when resuming
    if (this.save.player.hp <= 0) {
      this.save.player.hp = this.save.player.maxHp;
    }

    const canvas = document.getElementById('battle-canvas') as HTMLCanvasElement;
    this.renderer = new BattleCanvasRenderer(canvas);
    const mapCanvas = document.getElementById('castlevania-map-canvas') as HTMLCanvasElement;
    this.cvMap = new CastlevaniaMapRenderer(mapCanvas, (def) => {
      audio.playClick();
      this.updateCastlevaniaInspector(def);
    });
    this.monster = spawnMonsterForFloor(this.save.player.floor);

    this.bindEvents();
    this.syncSettingsUI();
    this.renderer.start();
    this.startNextQuestion();
  }

  private bindEvents(): void {
    document.getElementById('btn-speak')!.addEventListener('click', () => {
      if (this.currentQuestion) {
        audio.speakEnglish(this.currentQuestion.speakText);
      }
    });

    document.getElementById('btn-fog-toggle')!.addEventListener('click', () => {
      audio.playClick();
      this.save.player.fogChallengeMode = !this.save.player.fogChallengeMode;
      persistSaveData(this.save);
      this.syncFogButton();
      if (!this.awaitingNext && !this.awaitingPathChoice) {
        this.renderQuestion();
      }
    });

    document.getElementById('btn-skilltree')!.addEventListener('click', () => {
      audio.playClick();
      this.renderSkillTree();
      const iframe = document.getElementById('ancient-tree-iframe') as HTMLIFrameElement;
      if (!iframe.src) iframe.src = './skill-tree.html?embed=1';
      this.skillTreeDialog.showModal();
    });

    // Switch between Vocabulary Groups (6) & Ancient Rune Tree (46) inside the same dialog
    document.querySelectorAll<HTMLButtonElement>('.st-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const tab = btn.dataset.sttab;
        document.querySelectorAll('.st-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('st-groups-pane')!.classList.toggle('hidden', tab !== 'groups');
        document.getElementById('st-ancient-pane')!.classList.toggle('hidden', tab !== 'ancient');
      });
    });

    // Tapping feedback banner skips auto-advance wait immediately
    this.elFeedbackCard.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      if (!this.awaitingNext) return;
      window.clearTimeout(this.autoAdvanceTimerId);
      this.advanceAfterFeedback();
    });

    document.getElementById('btn-feedback-speak')!.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.currentQuestion) {
        audio.speakEnglish(
          `${this.currentQuestion.vocab.word}. ${this.currentQuestion.vocab.contextEn.replace(/\*\*/g, '')}`,
        );
      }
    });

    // Skills
    this.elBtnUltimate.addEventListener('click', () => {
      if (this.awaitingNext || this.save.player.rage < 100) return;
      audio.playClick();
      this.ultimateArmed = !this.ultimateArmed;
      this.renderHUD();
    });

    this.elBtnPotion.addEventListener('click', () => {
      if (this.save.player.potions <= 0 || this.save.player.hp >= this.save.player.maxHp) return;
      this.save.player.potions -= 1;
      const healAmount = Math.round(this.save.player.maxHp * 0.42);
      this.save.player.hp = Math.min(this.save.player.maxHp, this.save.player.hp + healAmount);
      audio.playHeal();
      this.renderer.triggerHeal(healAmount);
      persistSaveData(this.save);
      this.renderHUD();
    });

    this.elBtnRune.addEventListener('click', () => {
      if (this.awaitingNext || this.runeUsedThisTurn || this.save.player.runes <= 0) return;
      this.useFiftyFiftyRune();
    });

    // Top HUD modal triggers
    document.getElementById('btn-map')!.addEventListener('click', () => {
      audio.playClick();
      this.cvMap.open(this.save.player.floor, this.save.player.bestFloor);
      this.updateCastlevaniaInspector(this.cvMap.getSelectedMapDef());
      this.mapDialog.showModal();
    });

    document.getElementById('btn-house')!.addEventListener('click', () => {
      audio.playClick();
      this.loadNextHouseCard();
      this.houseDialog.showModal();
    });

    document.getElementById('btn-fc-speak')!.addEventListener('click', () => {
      audio.speakEnglish(this.houseVocab.word);
    });

    document.getElementById('btn-fc-flip')!.addEventListener('click', () => {
      audio.playClick();
      document.getElementById('fc-back')!.classList.remove('hidden');
      document.getElementById('btn-fc-flip')!.classList.add('hidden');
      document.getElementById('fc-actions')!.classList.remove('hidden');
    });

    document.getElementById('btn-fc-hard')!.addEventListener('click', () => {
      audio.playClick();
      this.save.player.turnCounter += 1;
      recordSrsAnswer(this.save.srs, this.houseVocab.id, false, this.save.player.turnCounter);
      persistSaveData(this.save);
      document.getElementById('fc-status')!.textContent = `📌 Ôn lại: "${this.houseVocab.word}"`;
      this.renderHUD();
      this.loadNextHouseCard();
    });

    document.getElementById('btn-fc-easy')!.addEventListener('click', () => {
      audio.playHeal();
      this.save.player.turnCounter += 1;
      this.save.player.gold += 5;
      recordSrsAnswer(this.save.srs, this.houseVocab.id, true, this.save.player.turnCounter);
      persistSaveData(this.save);
      document.getElementById('fc-status')!.textContent = `✅ Nhớ: "${this.houseVocab.word}" (+5G)`;
      this.renderHUD();
      this.loadNextHouseCard();
    });

    // Shop tabs: Gear vs Word Forge (Spelling)
    document.querySelectorAll<HTMLButtonElement>('.shop-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const tab = btn.dataset.shoptab;
        document.querySelectorAll('.shop-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('shop-gear-pane')!.classList.toggle('hidden', tab !== 'gear');
        document.getElementById('shop-forge-pane')!.classList.toggle('hidden', tab !== 'forge');
        if (tab === 'forge') {
          this.loadNextForgeWord();
        }
      });
    });

    document.getElementById('btn-forge-speak')!.addEventListener('click', () => {
      audio.speakEnglish(this.forgeVocab.word);
    });

    document.getElementById('forge-form')!.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleForgeSubmit();
    });

    document.getElementById('btn-travel-room')!.addEventListener('click', () => {
      audio.playClick();
      const target = this.cvMap.getSelectedMapDef();
      this.save.player.floor = target.map;
      this.save.player.bestFloor = Math.max(this.save.player.bestFloor, target.map);
      this.monster = spawnMonsterForFloor(target.map);
      persistSaveData(this.save);
      this.mapDialog.close();
      this.startNextQuestion();
    });

    this.mapDialog.addEventListener('close', () => {
      this.cvMap.close();
    });

    document.getElementById('btn-shop')!.addEventListener('click', () => {
      audio.playClick();
      this.renderShop();
      this.shopDialog.showModal();
    });

    document.getElementById('btn-grimoire')!.addEventListener('click', () => {
      audio.playClick();
      this.renderGrimoire();
      this.grimoireDialog.showModal();
    });

    document.getElementById('btn-help')!.addEventListener('click', () => {
      audio.playClick();
      this.syncSettingsUI();
      this.helpDialog.showModal();
    });

    // Reset returnValue on close per Modern Web Guidance
    for (const dlg of [
      this.mapDialog,
      this.skillTreeDialog,
      this.houseDialog,
      this.shopDialog,
      this.grimoireDialog,
      this.helpDialog,
      this.outcomeDialog,
    ]) {
      dlg.addEventListener('close', () => {
        dlg.returnValue = '';
      });
    }

    // Grimoire filter tabs (scoped strictly to #grimoire-dialog so skill-tree/shop tabs stay unaffected)
    document.querySelectorAll<HTMLButtonElement>('#grimoire-dialog .tab-btn[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const filter = btn.dataset.filter as 'review' | 'mastered' | 'all';
        this.grimoireFilter = filter;
        document
          .querySelectorAll('#grimoire-dialog .tab-btn[data-filter]')
          .forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderGrimoire();
      });
    });

    // Settings toggles
    const toggleSfx = document.getElementById('toggle-sfx') as HTMLInputElement;
    const toggleAutoSpeak = document.getElementById('toggle-autospeak') as HTMLInputElement;

    toggleSfx.addEventListener('change', () => {
      this.save.settings.sfxEnabled = toggleSfx.checked;
      audio.sfxEnabled = toggleSfx.checked;
      persistSaveData(this.save);
      if (toggleSfx.checked) audio.playClick();
    });

    toggleAutoSpeak.addEventListener('change', () => {
      this.save.settings.autoSpeak = toggleAutoSpeak.checked;
      persistSaveData(this.save);
    });

    document.getElementById('btn-reset-save')!.addEventListener('click', () => {
      audio.playClick();
      const preservedSrs = this.save.srs;
      const preservedSettings = this.save.settings;
      this.save = {
        player: createInitialPlayer(),
        srs: preservedSrs,
        settings: preservedSettings,
      };
      persistSaveData(this.save);
      this.monster = spawnMonsterForFloor(1);
      this.ultimateArmed = false;
      this.helpDialog.close();
      this.startNextQuestion();
    });

    // Keyboard shortcuts (1-4 / Enter) for fast desktop testing too
    window.addEventListener('keydown', (e) => {
      if (
        this.mapDialog.open ||
        this.skillTreeDialog.open ||
        this.houseDialog.open ||
        this.shopDialog.open ||
        this.grimoireDialog.open ||
        this.helpDialog.open ||
        this.outcomeDialog.open
      ) {
        return;
      }
      if (this.awaitingNext && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        window.clearTimeout(this.autoAdvanceTimerId);
        this.advanceAfterFeedback();
        return;
      }
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx !== -1 && !this.awaitingNext) {
        const btn = this.elOptionsGrid.querySelectorAll<HTMLButtonElement>('.option-btn')[idx];
        if (btn && !btn.disabled) btn.click();
      }
    });
  }

  private syncSettingsUI(): void {
    (document.getElementById('toggle-sfx') as HTMLInputElement).checked =
      this.save.settings.sfxEnabled;
    (document.getElementById('toggle-autospeak') as HTMLInputElement).checked =
      this.save.settings.autoSpeak;
  }

  private startNextQuestion(): void {
    window.clearTimeout(this.autoAdvanceTimerId);
    this.awaitingNext = false;
    this.awaitingPathChoice = false;
    this.runeUsedThisTurn = false;
    this.elQuestionCard.classList.remove('hidden');
    this.elOptionsGrid.classList.remove('hidden');
    this.elForkCard.classList.add('hidden');
    this.elFeedbackCard.classList.add('hidden');
    this.elFeedbackCard.classList.remove('is-correct', 'is-wrong');

    const zone = getZoneForFloor(this.save.player.floor);
    const vocab = pickNextVocab(
      this.save.srs,
      zone,
      this.save.player.turnCounter,
      this.recentWordIds,
    );
    this.recentWordIds.push(vocab.id);
    if (this.recentWordIds.length > 10) this.recentWordIds.shift();

    this.currentQuestion = buildBattleQuestion(
      vocab,
      this.save.srs[vocab.id],
      this.monster.template.isBoss,
    );

    this.renderHUD();
    this.renderQuestion();
    this.startSpeedBonusBar();

    if (this.save.settings.autoSpeak) {
      audio.speakEnglish(this.currentQuestion.speakText);
    }
  }

  private startSpeedBonusBar(): void {
    window.clearInterval(this.speedTimerId);
    this.questionStartMs = performance.now();
    this.elSpeedFill.style.width = '100%';
    this.elSpeedLabel.textContent = '⚡ CRIT';

    const elMeta = ELEMENTS[this.monster.template.element];
    const effectiveWindow = Math.max(4500, this.speedWindowMs - elMeta.speedPenaltyMs);

    this.speedTimerId = window.setInterval(() => {
      if (this.awaitingNext) {
        window.clearInterval(this.speedTimerId);
        return;
      }
      const elapsed = performance.now() - this.questionStartMs;
      const ratio = Math.max(0, 1 - elapsed / effectiveWindow);
      this.elSpeedFill.style.width = `${Math.round(ratio * 100)}%`;
      if (ratio <= 0) {
        this.elSpeedLabel.textContent = '⚡ Hết';
        window.clearInterval(this.speedTimerId);
      }
    }, 120);
  }

  private renderHUD(): void {
    const p = this.save.player;
    const m = this.monster;
    const cave = getCaveMap(p.floor);
    const zone = cave.tier;
    const mastery = getMasteryStats(this.save.srs);

    this.elFloorBadge.textContent = `M${String(cave.map).padStart(2, '0')} • ${cave.depthM}m`;
    this.elZoneName.textContent = cave.nameVi;
    this.elHeroLevel.textContent = `${cave.cefr} • 🔦${p.light}% • Lv.${p.level} (${mastery.mastered}/${mastery.total})`;
    this.elGoldCount.textContent = String(p.gold);

    if (p.combo >= 2) {
      this.elComboPill.classList.remove('hidden');
      this.elComboText.textContent = `COMBO x${p.combo}`;
    } else {
      this.elComboPill.classList.add('hidden');
    }

    this.elBossPill.classList.toggle('hidden', !m.template.isBoss);

    // Bars
    this.elHeroHpText.textContent = `${p.hp}/${p.maxHp}`;
    this.elHeroHpFill.style.width = `${Math.max(0, (p.hp / p.maxHp) * 100)}%`;
    this.elHeroRageFill.style.width = `${Math.min(100, p.rage)}%`;

    const elMeta = ELEMENTS[m.template.element];
    this.elMonsterName.textContent = `${elMeta.icon} ${m.template.nameVi}`;
    this.elMonsterHpText.textContent = `${m.hp}/${m.maxHp}`;
    this.elMonsterHpFill.style.width = `${Math.max(0, (m.hp / m.maxHp) * 100)}%`;

    if (m.stunnedTurns > 0) {
      this.elMonsterIntent.textContent = '💫 Choáng (Mất lượt)';
    } else if (m.template.isBoss && m.hp < m.maxHp * 0.45) {
      this.elMonsterIntent.textContent = `🔥 ${Math.round(m.atk * 1.2)} DMG • ${elMeta.traitVi}`;
    } else {
      this.elMonsterIntent.textContent = `⚔️ ${m.atk} DMG • ${elMeta.traitVi}`;
    }

    // Skills
    const ultReady = p.rage >= 100;
    this.elBtnUltimate.disabled = !ultReady || this.awaitingNext;
    this.elBtnUltimate.classList.toggle('ready', ultReady && !this.ultimateArmed);
    this.elBtnUltimate.classList.toggle('armed', this.ultimateArmed);
    this.elUltimateSub.textContent = this.ultimateArmed
      ? 'ĐÃ BẬT 2.3x!'
      : ultReady
        ? 'Sẵn sàng!'
        : `Nộ ${p.rage}%`;

    this.elBtnPotion.disabled = p.potions <= 0 || p.hp >= p.maxHp;
    this.elPotionSub.textContent = `Còn ${p.potions}`;

    this.elBtnRune.disabled = p.runes <= 0 || this.runeUsedThisTurn || this.awaitingNext;
    this.elRuneSub.textContent = `Còn ${p.runes}`;

    // Sync canvas
    this.renderer.setScene(
      zone,
      m.template.spriteId,
      p.combo,
      m.hp > 0,
      m.stunnedTurns > 0,
      this.ultimateArmed && p.rage >= 100,
      p.hp > 0,
      m.template.element,
      p.light,
      p.floor,
    );
  }

  private syncFogButton(): void {
    const btn = document.getElementById('btn-fog-toggle')!;
    const label = document.getElementById('fog-toggle-text')!;
    const on = Boolean(this.save.player.fogChallengeMode);
    btn.classList.toggle('active', on);
    label.textContent = on ? 'Mờ +30%G' : 'Mờ';
  }

  private isCurrentQuestionMasked(): boolean {
    if (!this.currentQuestion) return false;
    if (this.save.player.fogChallengeMode) return true;
    const branch = getBranchForWord(this.currentQuestion.vocab.id);
    const unlocked = this.save.player.unlockedBranches ?? ['a1_survival'];
    return !unlocked.includes(branch.id);
  }

  private renderQuestion(): void {
    const q = this.currentQuestion;
    if (!q) return;

    this.syncFogButton();
    const masked = this.isCurrentQuestionMasked();
    const branch = getBranchForWord(q.vocab.id);

    this.elModeBadge.textContent = masked
      ? `🌫️ ${q.badgeText}`
      : `${branch.icon} ${q.badgeText}`;
    this.elPromptSentence.innerHTML = q.promptHtml;
    this.elSubPrompt.textContent = q.subPrompt ?? '';

    const shortLabels = q.options.every((o) => o.label.length <= 16);
    this.elOptionsGrid.classList.toggle('two-col', shortLabels);
    this.elOptionsGrid.innerHTML = '';

    const keys = ['A', 'B', 'C', 'D'];
    q.options.forEach((opt, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = masked ? 'option-btn masked-hint' : 'option-btn';
      btn.dataset.index = String(index);
      btn.innerHTML = `<span class="option-key">${keys[index]}</span><span class="option-text"></span>`;
      btn.querySelector('.option-text')!.textContent = masked
        ? maskFirstLastHint(opt.label)
        : opt.label;
      btn.addEventListener('click', () => this.handleAnswer(index));
      this.elOptionsGrid.appendChild(btn);
    });
  }

  private useFiftyFiftyRune(): void {
    if (!this.currentQuestion) return;
    this.save.player.runes -= 1;
    this.runeUsedThisTurn = true;
    audio.playClick();

    const wrongIndices = this.currentQuestion.options
      .map((o, i) => ({ isCorrect: o.isCorrect, i }))
      .filter((x) => !x.isCorrect)
      .map((x) => x.i);

    // Shuffle and hide 2 wrong options
    for (let i = wrongIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }

    const toEliminate = new Set(wrongIndices.slice(0, 2));
    this.elOptionsGrid.querySelectorAll<HTMLButtonElement>('.option-btn').forEach((btn, idx) => {
      if (toEliminate.has(idx)) {
        btn.disabled = true;
        btn.classList.add('eliminated');
      } else {
        // Bùa 50/50 also clears fog on the 2 remaining choices!
        btn.classList.remove('masked-hint');
        const txt = btn.querySelector('.option-text');
        if (txt && this.currentQuestion) txt.textContent = this.currentQuestion.options[idx].label;
      }
    });

    persistSaveData(this.save);
    this.renderHUD();
  }

  private handleAnswer(selectedIndex: number): void {
    if (this.awaitingNext || !this.currentQuestion) return;
    this.awaitingNext = true;
    window.clearInterval(this.speedTimerId);

    const q = this.currentQuestion;
    const chosen = q.options[selectedIndex];
    const p = this.save.player;
    const m = this.monster;

    p.turnCounter += 1;
    const srsRec = recordSrsAnswer(this.save.srs, q.vocab.id, chosen.isCorrect, p.turnCounter);

    // Highlight & unmask all answer buttons so the player sees the full words clearly
    const wasMasked = this.isCurrentQuestionMasked();
    const buttons = this.elOptionsGrid.querySelectorAll<HTMLButtonElement>('.option-btn');
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      btn.classList.remove('masked-hint');
      const txt = btn.querySelector('.option-text');
      if (txt) txt.textContent = q.options[idx].label;
      if (q.options[idx].isCorrect) {
        btn.classList.add('correct');
      } else if (idx === selectedIndex) {
        btn.classList.add('wrong');
      }
    });

    if (chosen.isCorrect && wasMasked) {
      // Bonus gold for answering while masked!
      p.gold += 4;
    }

    const elapsedMs = performance.now() - this.questionStartMs;
    const fastAnswer = elapsedMs <= this.speedWindowMs;

    if (chosen.isCorrect) {
      p.combo += 1;
      p.bestCombo = Math.max(p.bestCombo, p.combo);
      // Lantern flares brighter on correct answer!
      p.light = Math.min(100, p.light + 12 + (p.lanternLevel - 1) * 4);

      const isUltimate = this.ultimateArmed && p.rage >= 100;
      const comboMult = 1 + Math.min(0.75, (p.combo - 1) * 0.12);
      const lightBonusMult = p.light >= 75 ? 1.15 : 1.0;
      const isCrit = !isUltimate && (fastAnswer || p.combo >= 3) && Math.random() < (fastAnswer ? 0.55 : 0.3);

      let damage = Math.round(p.atk * comboMult * lightBonusMult * (0.94 + Math.random() * 0.14));
      if (isUltimate) {
        damage = Math.round(damage * 2.3);
        p.rage = 0;
        this.ultimateArmed = false;
        m.stunnedTurns = 1;
        // Ultimate also heals slightly
        const lifeSteal = Math.round(p.maxHp * 0.12);
        p.hp = Math.min(p.maxHp, p.hp + lifeSteal);
        audio.playUltimate();
      } else if (isCrit) {
        damage = Math.round(damage * 1.5);
        p.rage = Math.min(100, p.rage + 35);
        audio.playCrit();
      } else {
        p.rage = Math.min(100, p.rage + 34);
        audio.playSlash();
      }

      m.hp = Math.max(0, m.hp - damage);
      this.renderer.triggerHeroAttack(damage, isCrit, isUltimate);

      const title = isUltimate
        ? `⚡ THÁNH QUANG! -${damage} HP (Choáng!)`
        : isCrit
          ? `💥 CRIT! -${damage} HP (x${p.combo})`
          : `⚔️ ĐÚNG! -${damage} HP`;

      this.showFeedback(true, title, q.vocab, srsRec.box);

      if (m.hp <= 0) {
        this.renderer.triggerMonsterDefeated();
      }
    } else {
      // Wrong answer -> reset combo, dim lantern light, monster counter-attacks unless stunned
      p.combo = 0;
      p.light = Math.max(15, p.light - 22);
      this.ultimateArmed = false;

      if (m.stunnedTurns > 0) {
        m.stunnedTurns -= 1;
        audio.playClick();
        this.showFeedback(false, '❌ SAI! (Quái bị choáng)', q.vocab, srsRec.box);
      } else {
        const enragedMult = m.template.isBoss && m.hp < m.maxHp * 0.45 ? 1.2 : 1;
        const dmg = Math.round(m.atk * enragedMult);
        p.hp = Math.max(0, p.hp - dmg);
        audio.playMonsterHit();
        this.renderer.triggerMonsterAttack(dmg);
        this.showFeedback(false, `❌ SAI! -${dmg} HP (Lưu SRS)`, q.vocab, srsRec.box);
      }
    }

    persistSaveData(this.save);
    this.renderHUD();
  }

  private showFeedback(
    isCorrect: boolean,
    statusText: string,
    vocab: BattleQuestion['vocab'],
    srsBox: number,
  ): void {
    this.elFeedbackCard.classList.remove('hidden', 'is-correct', 'is-wrong');
    this.elFeedbackCard.classList.add(isCorrect ? 'is-correct' : 'is-wrong');

    this.elFeedbackStatus.textContent = statusText;
    this.elFeedbackWordLine.textContent = `${vocab.word} ${vocab.ipa} = ${vocab.vi} • SRS ${srsBox}/5`;
    this.elFeedbackViLine.textContent = vocab.contextVi;

    // Auto-advance directly to next question (no manual button press required!)
    const delayMs = isCorrect ? 950 : 1650;
    window.clearTimeout(this.autoAdvanceTimerId);

    this.elAutoNextFill.style.transition = 'none';
    this.elAutoNextFill.style.transform = 'scaleX(1)';
    void this.elAutoNextFill.offsetWidth;
    this.elAutoNextFill.style.transition = `transform ${delayMs}ms linear`;
    this.elAutoNextFill.style.transform = 'scaleX(0)';

    this.autoAdvanceTimerId = window.setTimeout(() => {
      if (this.awaitingNext) {
        this.advanceAfterFeedback();
      }
    }, delayMs);
  }

  private advanceAfterFeedback(): void {
    const p = this.save.player;
    const m = this.monster;

    if (p.hp <= 0) {
      this.handleDefeat();
      return;
    }

    if (m.hp <= 0) {
      if (this.awaitingPathChoice) return;
      this.handleMonsterDefeated();
      return;
    }

    this.startNextQuestion();
  }

  private handleMonsterDefeated(): void {
    const p = this.save.player;
    const m = this.monster;
    const wasBoss = m.template.isBoss;
    const wasElite = this.nextRoomElite;
    this.nextRoomElite = false;

    audio.playVictory();
    p.monstersDefeated += 1;

    const eliteMult = wasElite ? 2.0 : 1.0;
    const goldBonus = Math.round(
      m.template.goldReward * eliteMult * (1 + Math.min(0.5, p.combo * 0.05)),
    );
    const xpGain = Math.round(m.template.xpReward * (wasElite ? 1.5 : 1.0));
    p.gold += goldBonus;
    p.xp += xpGain;

    let leveledUp = false;
    while (p.xp >= p.xpToNext) {
      p.xp -= p.xpToNext;
      p.level += 1;
      p.xpToNext = Math.round(p.xpToNext * 1.35);
      p.maxHp += 18;
      p.atk += 4;
      p.hp = p.maxHp;
      leveledUp = true;
    }

    const postHeal = Math.round(p.maxHp * (wasBoss ? 0.5 : 0.14));
    p.hp = Math.min(p.maxHp, p.hp + postHeal);

    if (wasBoss) {
      p.light = 100;
      p.potions = Math.min(5, p.potions + 1);
      p.runes = Math.min(5, p.runes + 1);
    }

    persistSaveData(this.save);
    this.renderHUD();

    if (wasBoss || leveledUp) {
      const nextCave = getCaveMap(p.floor + 1);
      const campNum = Math.floor(p.floor / 5);
      this.showOutcomeModal({
        title: wasBoss
          ? `🔥 Trại #${campNum} — Hạ ${m.template.nameVi}!`
          : `⬆️ Lên Lv.${p.level}!`,
        desc: wasBoss
          ? `Qua mốc ${getCaveMap(p.floor).depthM}m! Đèn 100%. Chọn lối xuống ${nextCave.nameVi}.`
          : `Hạ ${m.template.nameVi}! Sức mạnh đã tăng.`,
        rewards: [
          `+${goldBonus}G`,
          `+${xpGain} XP`,
          `+${postHeal} HP`,
          ...(wasBoss ? ['🔦 100%', '+1 🧪', '+1 🔮'] : []),
        ],
        showShopOption: true,
        primaryLabel: `🧭 Chọn lối đi ▶`,
        onPrimary: () => {
          this.outcomeDialog.close();
          this.presentBranchingPaths(goldBonus, xpGain);
        },
      });
    } else {
      this.presentBranchingPaths(goldBonus, xpGain);
    }
  }

  /**
   * Presents 3 interconnected cave passages for the player to choose after clearing a room,
   * then animates the Hero Knight walking through the cave doorway into the chosen next room!
   */
  private presentBranchingPaths(goldGain: number, xpGain: number): void {
    this.awaitingPathChoice = true;
    this.elQuestionCard.classList.add('hidden');
    this.elOptionsGrid.classList.add('hidden');
    this.elFeedbackCard.classList.add('hidden');
    this.elForkCard.classList.remove('hidden');

    const p = this.save.player;
    const nextStraightMap = p.floor + 1;
    const nextDeepMap = p.floor + 2;
    const upperMap = Math.max(1, p.floor - 1);
    const straightCave = getCaveMap(nextStraightMap);
    const deepCave = getCaveMap(nextDeepMap);
    const upperCave = getCaveMap(upperMap);

    this.elForkTitle.textContent = `🧭 +${goldGain}G, +${xpGain} XP • Chọn hướng đi:`;
    this.elForkOptions.innerHTML = '';

    const branches: {
      cls: string;
      arrow: string;
      title: string;
      desc: string;
      onPick: () => void;
    }[] = [
      {
        cls: '',
        arrow: '➡️',
        title: `➡️ Đi Thẳng • M${String(straightCave.map).padStart(2, '0')} (${straightCave.depthM}m)`,
        desc: `${straightCave.nameVi} • ${straightCave.cefr}`,
        onPick: () => this.walkIntoNextRoom(nextStraightMap, 'straight', false, false),
      },
      {
        cls: 'elite-branch',
        arrow: '⬇️',
        title: `⬇️ Đi Sâu • M${String(deepCave.map).padStart(2, '0')} (x2G)`,
        desc: `Quái Tinh Anh • ${deepCave.depthM}m • ${deepCave.nameVi}`,
        onPick: () => this.walkIntoNextRoom(nextDeepMap, 'down', true, false),
      },
      {
        cls: 'safe-branch',
        arrow: '⬆️',
        title:
          p.floor > 1
            ? `⬆️ Leo Lên • M${String(upperCave.map).padStart(2, '0')} (+HP/🔦)`
            : `⬆️ Leo Lên • M02 (+HP/🔦)`,
        desc: `Hồi +30% HP & +40% Đèn Pin`,
        onPick: () =>
          this.walkIntoNextRoom(p.floor > 1 ? upperMap : nextStraightMap, 'up', false, true),
      },
    ];

    for (const b of branches) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fork-btn ${b.cls}`.trim();
      btn.innerHTML = `
        <div class="fork-btn-main">
          <span class="fork-btn-title"></span>
          <span class="fork-btn-desc"></span>
        </div>
        <span class="fork-btn-arrow" aria-hidden="true"></span>
      `;
      btn.querySelector('.fork-btn-title')!.textContent = b.title;
      btn.querySelector('.fork-btn-desc')!.textContent = b.desc;
      btn.querySelector('.fork-btn-arrow')!.textContent = b.arrow;
      btn.addEventListener('click', () => {
        audio.playClick();
        b.onPick();
      });
      this.elForkOptions.appendChild(btn);
    }
  }

  private walkIntoNextRoom(
    targetMap: number,
    direction: MoveDirection,
    isElite: boolean,
    isRecovery: boolean,
  ): void {
    const p = this.save.player;
    this.elForkCard.classList.add('hidden');
    this.awaitingPathChoice = false;
    this.nextRoomElite = isElite;

    if (isRecovery) {
      const heal = Math.round(p.maxHp * 0.3);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      p.light = Math.min(100, p.light + 40);
      audio.playHeal();
      this.renderer.triggerHeal(heal);
    }

    // Hero animates walking straight, rappelling down, or climbing up a rope into the chosen room!
    this.renderer.triggerRoomTransition(direction, () => {
      p.floor = targetMap;
      p.bestFloor = Math.max(p.bestFloor, targetMap);
      const spawned = spawnMonsterForFloor(targetMap);
      if (isElite) {
        spawned.maxHp = Math.round(spawned.maxHp * 1.25);
        spawned.hp = spawned.maxHp;
        spawned.template = {
          ...spawned.template,
          nameVi: `💎 Tinh Anh ${spawned.template.nameVi}`,
        };
      }
      this.monster = spawned;
      persistSaveData(this.save);
      this.startNextQuestion();
    });
  }

  private handleDefeat(): void {
    const p = this.save.player;
    audio.playDefeat();
    const mastery = getMasteryStats(this.save.srs);

    this.showOutcomeModal({
      title: '💀 Gục Ngã!',
      desc: `Dừng tại M${String(p.floor).padStart(2, '0')} (${this.monster.template.nameVi}). Vàng & ${mastery.seen} từ đã lưu.`,
      rewards: [
        `Max: M${String(p.bestFloor).padStart(2, '0')}`,
        `Combo: x${p.bestCombo}`,
        `Thuộc: ${mastery.mastered}/${mastery.total}`,
      ],
      showShopOption: true,
      primaryLabel: `Hồi sinh M${String(p.floor).padStart(2, '0')} ⚔️`,
      onPrimary: () => {
        p.hp = p.maxHp;
        p.rage = 0;
        p.combo = 0;
        p.potions = Math.max(2, p.potions);
        this.monster = spawnMonsterForFloor(p.floor);
        persistSaveData(this.save);
        this.outcomeDialog.close();
        this.startNextQuestion();
      },
    });
  }

  private showOutcomeModal(opts: {
    title: string;
    desc: string;
    rewards: string[];
    showShopOption: boolean;
    primaryLabel: string;
    onPrimary: () => void;
  }): void {
    document.getElementById('outcome-title')!.textContent = opts.title;
    document.getElementById('outcome-desc')!.textContent = opts.desc;

    const rewardsEl = document.getElementById('outcome-rewards')!;
    rewardsEl.innerHTML = '';
    for (const r of opts.rewards) {
      const chip = document.createElement('span');
      chip.className = 'reward-chip';
      chip.textContent = r;
      rewardsEl.appendChild(chip);
    }

    const actionsEl = document.getElementById('outcome-actions')!;
    actionsEl.innerHTML = '';

    const primaryBtn = document.createElement('button');
    primaryBtn.type = 'button';
    primaryBtn.className = 'pixel-btn primary-btn';
    primaryBtn.textContent = opts.primaryLabel;
    primaryBtn.autofocus = true;
    primaryBtn.addEventListener('click', () => {
      audio.playClick();
      opts.onPrimary();
    });
    actionsEl.appendChild(primaryBtn);

    if (opts.showShopOption) {
      const shopBtn = document.createElement('button');
      shopBtn.type = 'button';
      shopBtn.className = 'pixel-btn secondary-btn';
      shopBtn.textContent = '⚒️ Vào Lò Rèn';
      shopBtn.addEventListener('click', () => {
        audio.playClick();
        this.outcomeDialog.close();
        if (this.save.player.hp <= 0) {
          this.save.player.hp = this.save.player.maxHp;
          this.monster = spawnMonsterForFloor(this.save.player.floor);
          persistSaveData(this.save);
        }
        this.renderShop();
        this.shopDialog.showModal();
        this.startNextQuestion();
      });
      actionsEl.appendChild(shopBtn);
    }

    this.outcomeDialog.showModal();
  }

  private renderShop(): void {
    const p = this.save.player;
    document.getElementById('shop-gold')!.textContent = String(p.gold);
    const list = document.getElementById('shop-list')!;
    list.innerHTML = '';

    const swordCost = 35 + (p.swordLevel - 1) * 30;
    const armorCost = 35 + (p.armorLevel - 1) * 30;
    const lanternCost = 30 + (p.lanternLevel - 1) * 25;
    const potionCost = 20;
    const runeCost = 18;

    const items = [
      {
        title: `🔦 Đèn Pin Lv.${p.lanternLevel + 1}`,
        desc: `Đầy 100% 🔦 & +15% DMG khi sáng`,
        cost: lanternCost,
        disabled: p.gold < lanternCost,
        onBuy: () => {
          p.gold -= lanternCost;
          p.lanternLevel += 1;
          p.light = 100;
          audio.playHeal();
        },
      },
      {
        title: `⛏️ Cuốc Chim +${p.swordLevel + 1}`,
        desc: `+6 ATK (Hiện: ${p.atk})`,
        cost: swordCost,
        disabled: p.gold < swordCost,
        onBuy: () => {
          p.gold -= swordCost;
          p.swordLevel += 1;
          p.atk += 6;
          audio.playCrit();
        },
      },
      {
        title: `🧥 Giáp +${p.armorLevel + 1}`,
        desc: `+25 Max HP (Hiện: ${p.maxHp})`,
        cost: armorCost,
        disabled: p.gold < armorCost,
        onBuy: () => {
          p.gold -= armorCost;
          p.armorLevel += 1;
          p.maxHp += 25;
          p.hp = Math.min(p.maxHp, p.hp + 25);
          audio.playHeal();
        },
      },
      {
        title: '🧪 Bình Máu',
        desc: `Hồi 42% HP (${p.potions}/5)`,
        cost: potionCost,
        disabled: p.gold < potionCost || p.potions >= 5,
        onBuy: () => {
          p.gold -= potionCost;
          p.potions += 1;
          audio.playClick();
        },
      },
      {
        title: '🔮 Bùa 50/50',
        desc: `Loại 2 sai & giải mờ (${p.runes}/5)`,
        cost: runeCost,
        disabled: p.gold < runeCost || p.runes >= 5,
        onBuy: () => {
          p.gold -= runeCost;
          p.runes += 1;
          audio.playClick();
        },
      },
    ];

    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'shop-item';

      const info = document.createElement('div');
      info.className = 'shop-item-info';
      info.innerHTML = `<span class="shop-item-title"></span><span class="shop-item-desc"></span>`;
      info.querySelector('.shop-item-title')!.textContent = item.title;
      info.querySelector('.shop-item-desc')!.textContent = item.desc;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shop-buy-btn';
      btn.textContent = `${item.cost}G`;
      btn.disabled = item.disabled;
      btn.addEventListener('click', () => {
        item.onBuy();
        persistSaveData(this.save);
        this.renderShop();
        this.renderHUD();
      });

      row.append(info, btn);
      list.appendChild(row);
    }
  }

  private renderGrimoire(): void {
    const stats = getMasteryStats(this.save.srs);
    const statsEl = document.getElementById('grimoire-stats')!;
    statsEl.innerHTML = `
      <div class="stat-box"><span class="stat-val">${stats.seen}/${stats.total}</span><span class="stat-lbl">Đã gặp</span></div>
      <div class="stat-box"><span class="stat-val">${stats.mastered}</span><span class="stat-lbl">Đã thuộc</span></div>
      <div class="stat-box"><span class="stat-val">${stats.needsReview}</span><span class="stat-lbl">Cần ôn</span></div>
    `;

    const listEl = document.getElementById('grimoire-list')!;
    listEl.innerHTML = '';

    const entries = ALL_VOCAB.filter((w) => {
      const rec = this.save.srs[w.id];
      if (this.grimoireFilter === 'review') {
        return rec && rec.box <= 2;
      }
      if (this.grimoireFilter === 'mastered') {
        return rec && rec.box >= 3;
      }
      return true;
    });

    if (entries.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'dialog-subtitle';
      empty.textContent =
        this.grimoireFilter === 'review'
          ? 'Chưa có từ cần ôn.'
          : 'Chưa có từ đạt cấp Đã thuộc.';
      listEl.appendChild(empty);
      return;
    }

    for (const w of entries) {
      const rec = this.save.srs[w.id];
      const row = document.createElement('article');
      row.className = 'vocab-row';

      const statusLabel = !rec
        ? 'Chưa gặp'
        : rec.box >= 3
          ? `Thuộc (${rec.box}/5)`
          : `Cần ôn (${rec.box}/5)`;
      const statusClass = !rec ? '' : rec.box >= 3 ? 'mastered' : 'review';

      row.innerHTML = `
        <div class="vocab-row-top">
          <div>
            <span class="vocab-word"></span>
            <span class="vocab-ipa"></span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="srs-tag ${statusClass}"></span>
            <button type="button" class="mini-speak-btn" aria-label="Nghe phát âm ${w.word}">🔊</button>
          </div>
        </div>
        <div class="vocab-meaning"></div>
        <div class="vocab-example"></div>
      `;

      row.querySelector('.vocab-word')!.textContent = `${w.word} (${w.pos})`;
      row.querySelector('.vocab-ipa')!.textContent = w.ipa;
      row.querySelector('.srs-tag')!.textContent = statusLabel;
      row.querySelector('.vocab-meaning')!.textContent = w.vi;
      row.querySelector('.vocab-example')!.textContent = w.contextEn.replace(/\*\*/g, '');
      row.querySelector('.mini-speak-btn')!.addEventListener('click', () => {
        audio.speakEnglish(w.word);
      });

      listEl.appendChild(row);
    }
  }

  private pickReviewWord(excludeId?: string) {
    // Prioritize words the player missed or has low SRS box, otherwise pick from current tier
    const weak = ALL_VOCAB.filter((w) => {
      if (w.id === excludeId) return false;
      const rec = this.save.srs[w.id];
      return rec && rec.box <= 2;
    });
    if (weak.length > 0) return weak[Math.floor(Math.random() * weak.length)];
    const pool = ALL_VOCAB.filter((w) => w.id !== excludeId);
    return pool[Math.floor(Math.random() * pool.length)] ?? ALL_VOCAB[0];
  }

  private loadNextHouseCard(): void {
    this.houseVocab = this.pickReviewWord(this.houseVocab?.id);
    const rec = this.save.srs[this.houseVocab.id];
    const cefr = this.houseVocab.zone === 1 ? 'A1' : this.houseVocab.zone === 2 ? 'A2' : 'B1';
    const box = rec?.box ?? 1;

    document.getElementById('fc-badge')!.textContent = `${cefr} • SRS ${box}/5`;
    document.getElementById('fc-word')!.textContent = this.houseVocab.word;
    document.getElementById('fc-ipa')!.textContent = `${this.houseVocab.ipa} (${this.houseVocab.pos})`;
    document.getElementById('fc-meaning')!.textContent = this.houseVocab.vi;
    document.getElementById('fc-example-en')!.textContent = this.houseVocab.contextEn.replace(/\*\*/g, '');
    document.getElementById('fc-example-vi')!.textContent = this.houseVocab.contextVi;

    document.getElementById('fc-back')!.classList.add('hidden');
    document.getElementById('fc-actions')!.classList.add('hidden');
    document.getElementById('btn-fc-flip')!.classList.remove('hidden');
  }

  private loadNextForgeWord(): void {
    this.forgeVocab = this.pickReviewWord(this.forgeVocab?.id);
    const w = this.forgeVocab;
    const masked = w.word
      .split('')
      .map((ch, i) => (ch === ' ' ? '  ' : i === 0 || i === w.word.length - 1 ? ch : '_'))
      .join(' ');

    document.getElementById('forge-streak')!.textContent = `🔥 ${this.forgeStreak}/3`;
    document.getElementById('forge-meaning')!.textContent = `${w.vi} (${w.pos}) ${w.ipa}`;
    document.getElementById('forge-sentence')!.textContent = w.contextEn.replace(/\*\*(.+?)\*\*/g, '________');
    document.getElementById('forge-hint')!.textContent = masked;
    const input = document.getElementById('forge-input') as HTMLInputElement;
    input.value = '';
    input.focus();
  }

  private handleForgeSubmit(): void {
    const input = document.getElementById('forge-input') as HTMLInputElement;
    const guess = input.value.trim().toLowerCase();
    const target = this.forgeVocab.word.trim().toLowerCase();
    const altTarget = this.forgeVocab.targetInSentence.trim().toLowerCase();
    const fb = document.getElementById('forge-feedback')!;

    if (!guess) return;

    this.save.player.turnCounter += 1;
    if (guess === target || guess === altTarget) {
      this.forgeStreak += 1;
      this.save.player.gold += 15;
      this.save.player.light = Math.min(100, this.save.player.light + 20);
      recordSrsAnswer(this.save.srs, this.forgeVocab.id, true, this.save.player.turnCounter);

      let extra = '';
      if (this.forgeStreak >= 3) {
        this.forgeStreak = 0;
        this.save.player.runes = Math.min(5, this.save.player.runes + 1);
        extra = ' +1 🔮!';
      }
      audio.playCrit();
      fb.style.color = '#42e88a';
      fb.textContent = `⚒️ Đúng "${this.forgeVocab.word}"! +15G +20%🔦${extra}`;
      persistSaveData(this.save);
      this.renderHUD();
      this.renderShop();
      this.loadNextForgeWord();
    } else {
      this.forgeStreak = 0;
      recordSrsAnswer(this.save.srs, this.forgeVocab.id, false, this.save.player.turnCounter);
      audio.playMonsterHit();
      fb.style.color = '#ff7a8f';
      fb.textContent = `❌ Sai! Đáp án: "${this.forgeVocab.word}"`;
      persistSaveData(this.save);
      this.renderHUD();
      this.loadNextForgeWord();
    }
  }

  private renderSkillTree(): void {
    const p = this.save.player;
    if (!Array.isArray(p.unlockedBranches)) p.unlockedBranches = ['a1_survival'];
    document.getElementById('st-gold')!.textContent = String(p.gold);

    const listEl = document.getElementById('skilltree-list')!;
    listEl.innerHTML = '';

    SKILL_TREE_BRANCHES.forEach((node, idx) => {
      const isUnlocked = p.unlockedBranches.includes(node.id);
      const parentUnlocked = !node.parentId || p.unlockedBranches.includes(node.parentId);

      if (idx > 0) {
        const conn = document.createElement('div');
        conn.className = `st-connector ${isUnlocked ? 'lit' : ''}`;
        listEl.appendChild(conn);
      }

      const row = document.createElement('div');
      row.className = `st-node ${isUnlocked ? 'unlocked' : !parentUnlocked ? 'locked-parent' : ''}`.trim();

      const previewWords = node.wordIds
        .slice(0, 4)
        .map((id) => ALL_VOCAB.find((w) => w.id === id)?.word ?? id)
        .join(', ');

      const info = document.createElement('div');
      info.className = 'st-info';
      info.innerHTML = `
        <span class="st-title"></span>
        <span class="st-desc"></span>
        <span class="st-words-preview"></span>
      `;
      info.querySelector('.st-title')!.textContent = `${node.icon} ${node.nameVi} (${node.cefr} • ${node.wordIds.length} từ)`;
      info.querySelector('.st-desc')!.textContent = node.passiveVi;
      info.querySelector('.st-words-preview')!.textContent = isUnlocked
        ? `Rõ: ${previewWords}...`
        : `Mờ: ${node.wordIds
            .slice(0, 3)
            .map((id) => maskFirstLastHint(ALL_VOCAB.find((w) => w.id === id)?.word ?? id))
            .join(' | ')}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shop-buy-btn';
      if (isUnlocked) {
        btn.textContent = '✅ Đã mở';
        btn.disabled = true;
      } else if (!parentUnlocked) {
        btn.textContent = '🔒 Khóa';
        btn.disabled = true;
      } else {
        btn.textContent = `${node.costGold}G`;
        btn.disabled = p.gold < node.costGold;
        btn.addEventListener('click', () => {
          p.gold -= node.costGold;
          p.unlockedBranches.push(node.id);
          if (node.id === 'b1_action_verbs') p.atk += 3;
          if (node.id === 'b1_emotion_nuance') {
            p.maxHp += 15;
            p.hp = Math.min(p.maxHp, p.hp + 15);
          }
          audio.playVictory();
          persistSaveData(this.save);
          this.renderSkillTree();
          this.renderHUD();
          if (!this.awaitingNext && !this.awaitingPathChoice) {
            this.renderQuestion();
          }
        });
      }

      row.append(info, btn);
      listEl.appendChild(row);
    });
  }

  private updateCastlevaniaInspector(def: CaveMapDef): void {
    const titleEl = document.getElementById('cv-room-title')!;
    const topicEl = document.getElementById('cv-room-topic')!;
    const bossTag = def.bossTitleVi ? ` • 👑 Boss: ${def.bossTitleVi}` : '';
    titleEl.textContent = `Map ${String(def.map).padStart(2, '0')}: ${def.nameVi} (${def.depthM}m • ${def.cefr})`;
    topicEl.textContent = `${def.topicVi}${bossTag}`;
  }
}

new LexiconBladeGame();
