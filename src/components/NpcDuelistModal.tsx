import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  RotateCcw,
  X,
} from '@/src/components/LucideIcons';
import {
  DUELIST_DECK_SIZE,
  DuelistCardDef,
  MAX_BENCH_SIZE,
  NPC_DUELISTS_BY_ID,
  PRIZE_CARD_COUNT,
  TCG_ENERGY_META,
  TcgAttackDef,
  TcgEnergyType,
  TcgStatusCondition,
  createInitialDuelistDecks,
  formatBuffStatLabel,
  hasEnoughEnergyForAttack,
  resolveAnyDuelistCard,
  sanitizeOrPadDeckIds,
} from '../data/duelistCardData';
import { BIOMES } from '../data/worldData';
import { ActivityLoadoutId, HeroBuildState } from '../types/game';
import type { ApplyActivityLoadoutResult } from '../utils/activityLoadouts';
import { ActivityLoadoutQuickBar } from './ActivityLoadoutQuickBar';
import { usePerformanceSettings } from '../utils/performanceSettings';
import { soundFx } from '../utils/soundFx';
import { PixelSprite } from './PixelSprite';
import {
  PixelCrownIcon,
  PixelDeckCardsIcon,
  PixelInfoBadgeIcon,
  PixelLayersDeckIcon,
  PixelLightningBoltIcon,
  PixelSwordSlashIcon,
  PixelTrophyIcon,
  PixelWandStaffIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';
import { TcgCardBack, TcgCardView } from './TcgCardView';
import { VfxAuraPreview } from './VfxAuraPreview';

interface NpcDuelistModalProps {
  duelistId: string | null;
  hero: HeroBuildState;
  onClose: () => void;
  onOpenDeckBuilder: () => void;
  onSelectPreset: (presetId: string) => void;
  onRecordOutcome: (payload: {
    duelistId: string;
    won: boolean;
  }) => {
    newlyUnlockedCosmetic: boolean;
  };
  onEquipUnlockedCosmetic?: (kind: 'skin' | 'crown', id: string) => void;
  onSaveActivityLoadout?: (presetId: ActivityLoadoutId) => void;
  onApplyActivityLoadout?: (presetId: ActivityLoadoutId) => ApplyActivityLoadoutResult | void;
}

type MatchPhase =
  | 'BRIEFING'
  | 'SETUP'
  | 'PLAYING'
  | 'CHOOSE_ACTIVE'
  | 'BOT_THINKING'
  | 'VICTORY'
  | 'DEFEAT';

type InteractionMode =
  | { kind: 'idle' }
  | { kind: 'attach_energy'; handUid: string; card: DuelistCardDef }
  | { kind: 'heal_target'; handUid: string; card: DuelistCardDef }
  | { kind: 'switch_own'; handUid?: string; isRetreat?: boolean }
  | { kind: 'gust_opp'; handUid: string }
  | { kind: 'search_deck_creature'; handUid: string };

interface HandCardInstance {
  uid: string;
  card: DuelistCardDef;
}

interface BoardPokemon {
  uid: string;
  card: DuelistCardDef;
  currentHp: number;
  maxHp: number;
  attachedEnergyCards: DuelistCardDef[];
  status: TcgStatusCondition | null;
}

interface FloatingBannerVfx {
  id: number;
  text: string;
  colorHex: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function resolveCardName(card: DuelistCardDef, hero: HeroBuildState): string {
  if (card.category === 'pet' && card.petId) {
    const custom = hero.petCustomNames?.[card.petId]?.trim();
    if (custom) return custom;
  }
  return card.name;
}

function expandAttachedEnergyPips(cards: DuelistCardDef[]): TcgEnergyType[] {
  const pips: TcgEnergyType[] = [];
  for (const c of cards) {
    const prov = c.energyProvides ?? (c.element as TcgEnergyType);
    const amt = c.energyAmount ?? 1;
    for (let i = 0; i < amt; i++) {
      pips.push(prov);
    }
  }
  return pips;
}

function createBoardCreature(card: DuelistCardDef, uid: string): BoardPokemon {
  return {
    uid,
    card,
    currentHp: card.hp,
    maxHp: card.hp,
    attachedEnergyCards: [],
    status: null,
  };
}

function dealOpeningHandGuaranteedCreature(
  shuffledDeck: DuelistCardDef[],
  makeUid: () => string
): { hand: HandCardInstance[]; remainingDeck: DuelistCardDef[] } {
  const deck = [...shuffledDeck];
  const handCards = deck.splice(0, 7);
  if (!handCards.some((c) => c.cardKind === 'creature')) {
    const creatureIdx = deck.findIndex((c) => c.cardKind === 'creature');
    if (creatureIdx !== -1) {
      const [found] = deck.splice(creatureIdx, 1);
      const swappedOut = handCards.pop();
      if (swappedOut) deck.push(swappedOut);
      handCards.unshift(found);
    }
  }
  return {
    hand: handCards.map((card) => ({ uid: makeUid(), card })),
    remainingDeck: shuffle(deck),
  };
}

function calculateTcgAttackDamage(
  attacker: BoardPokemon,
  defender: BoardPokemon,
  attack: TcgAttackDef,
  damageBoost = 0
): { total: number; isWeak: boolean; isResist: boolean } {
  if (attack.damage <= 0) return { total: 0, isWeak: false, isResist: false };
  let dmg = attack.damage + damageBoost;
  const isWeak = attacker.card.element !== 'colorless' && defender.card.weakness === attacker.card.element;
  const isResist =
    attacker.card.element !== 'colorless' &&
    defender.card.resistance !== null &&
    defender.card.resistance === attacker.card.element;

  if (isWeak) dmg *= 2;
  if (isResist) dmg = Math.max(0, dmg - 20);
  return { total: dmg, isWeak, isResist };
}

function discardEnergyCardsCount(
  pokemon: BoardPokemon,
  count: number
): { updated: BoardPokemon; discarded: DuelistCardDef[] } {
  if (count <= 0 || pokemon.attachedEnergyCards.length === 0) {
    return { updated: pokemon, discarded: [] };
  }
  const cards = [...pokemon.attachedEnergyCards];
  const discarded: DuelistCardDef[] = [];
  // Discard single energies before double colorless if possible
  for (let i = 0; i < count && cards.length > 0; i++) {
    const singleIdx = cards.findIndex((c) => (c.energyAmount ?? 1) === 1);
    const removeIdx = singleIdx !== -1 ? singleIdx : cards.length - 1;
    const [removed] = cards.splice(removeIdx, 1);
    if (removed) discarded.push(removed);
  }
  return {
    updated: { ...pokemon, attachedEnergyCards: cards },
    discarded,
  };
}

export function NpcDuelistModal({
  duelistId,
  hero,
  onClose,
  onOpenDeckBuilder,
  onSelectPreset,
  onRecordOutcome,
  onEquipUnlockedCosmetic,
  onSaveActivityLoadout,
  onApplyActivityLoadout,
}: NpcDuelistModalProps) {
  const perfSettings = usePerformanceSettings();
  const duelist = duelistId ? NPC_DUELISTS_BY_ID[duelistId] ?? null : null;

  const presets = useMemo(
    () =>
      hero.duelistDecks && hero.duelistDecks.length > 0
        ? hero.duelistDecks
        : createInitialDuelistDecks(hero),
    [hero]
  );
  const activePresetId = hero.activeDuelistDeckId ?? presets[0]?.id ?? 'preset_1';
  const activePreset = useMemo(
    () => presets.find((p) => p.id === activePresetId) ?? presets[0],
    [presets, activePresetId]
  );

  // Smoothly pads legacy 12-card presets up to 42 Pokémon TCG cards
  const playerDeckIds = useMemo(
    () => sanitizeOrPadDeckIds(activePreset?.cardIds ?? [], hero),
    [activePreset, hero]
  );

  const [phase, setPhase] = useState<MatchPhase>('BRIEFING');
  const [turn, setTurn] = useState(1);
  const [showRulesHelp, setShowRulesHelp] = useState(false);

  // Player State
  const [playerDeck, setPlayerDeck] = useState<DuelistCardDef[]>([]);
  const [playerHand, setPlayerHand] = useState<HandCardInstance[]>([]);
  const [playerPrizes, setPlayerPrizes] = useState<DuelistCardDef[]>([]);
  const [playerActive, setPlayerActive] = useState<BoardPokemon | null>(null);
  const [playerBench, setPlayerBench] = useState<BoardPokemon[]>([]);
  const [playerDiscard, setPlayerDiscard] = useState<DuelistCardDef[]>([]);
  const [energyAttachedThisTurn, setEnergyAttachedThisTurn] = useState(0);
  const [retreatsUsedThisTurn, setRetreatsUsedThisTurn] = useState(0);
  const [turnDamageBoost, setTurnDamageBoost] = useState(0);

  // Opponent State
  const [npcDeck, setNpcDeck] = useState<DuelistCardDef[]>([]);
  const [npcHand, setNpcHand] = useState<HandCardInstance[]>([]);
  const [npcPrizes, setNpcPrizes] = useState<DuelistCardDef[]>([]);
  const [npcActive, setNpcActive] = useState<BoardPokemon | null>(null);
  const [npcBench, setNpcBench] = useState<BoardPokemon[]>([]);
  const [npcDiscard, setNpcDiscard] = useState<DuelistCardDef[]>([]);

  // Interaction & Modals
  const [interaction, setInteraction] = useState<InteractionMode>({ kind: 'idle' });
  const [inspectedCard, setInspectedCard] = useState<{
    card: DuelistCardDef;
    attachedEnergy?: TcgEnergyType[];
    hp?: number;
  } | null>(null);
  const [viewingDiscardSide, setViewingDiscardSide] = useState<'player' | 'npc' | null>(null);

  // Log, Outcome & VFX
  const [battleLog, setBattleLog] = useState<string[]>([
    'Place your Active Creature and click Begin Duel!',
  ]);
  const [victoryReason, setVictoryReason] = useState('');
  const [newlyUnlockedCosmetic, setNewlyUnlockedCosmetic] = useState(false);
  const [equippedReward, setEquippedReward] = useState(false);

  const [floatingBanners, setFloatingBanners] = useState<FloatingBannerVfx[]>([]);
  const [playerAttackAnim, setPlayerAttackAnim] = useState<'up' | null>(null);
  const [npcAttackAnim, setNpcAttackAnim] = useState<'down' | null>(null);
  const [playerHitAnim, setPlayerHitAnim] = useState(false);
  const [npcHitAnim, setNpcHitAnim] = useState(false);
  const [prizeFlipAnim, setPrizeFlipAnim] = useState<'player' | 'npc' | null>(null);

  const uidRef = useRef(1);
  const vfxIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);
  const botTimerRef = useRef<number | null>(null);
  const outcomeRecordedRef = useRef(false);

  const nextUid = () => {
    uidRef.current += 1;
    return `tcg_${uidRef.current}`;
  };

  const clearAllTimers = () => {
    if (botTimerRef.current !== null) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  };

  const scheduleTimer = (fn: () => void, ms: number) => {
    const tid = window.setTimeout(fn, ms);
    timersRef.current.push(tid);
  };

  const pushBanner = (text: string, colorHex = '#FDE047') => {
    const id = vfxIdRef.current++;
    setFloatingBanners((prev) => [...prev.slice(-3), { id, text, colorHex }]);
    scheduleTimer(() => {
      setFloatingBanners((prev) => prev.filter((b) => b.id !== id));
    }, 1250);
  };

  const addLog = (line: string) => {
    setBattleLog((prev) => [line, ...prev].slice(0, 8));
  };

  useEffect(() => {
    setPhase('BRIEFING');
    setInteraction({ kind: 'idle' });
    setInspectedCard(null);
    setViewingDiscardSide(null);
    setNewlyUnlockedCosmetic(false);
    setEquippedReward(false);
    setShowRulesHelp(false);
    outcomeRecordedRef.current = false;
    return () => clearAllTimers();
  }, [duelistId]);

  const duelistDeckPreview = useMemo(() => {
    if (!duelist) return [];
    const counts: Record<string, number> = {};
    for (const id of duelist.deckCardIds) {
      counts[id] = (counts[id] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([id, count]) => ({ card: resolveAnyDuelistCard(id), count }))
      .filter((x): x is { card: DuelistCardDef; count: number } => Boolean(x.card))
      .sort((a, b) => {
        if (a.card.cardKind !== b.card.cardKind) {
          return a.card.cardKind === 'creature' ? -1 : b.card.cardKind === 'creature' ? 1 : 0;
        }
        return b.card.hp - a.card.hp;
      });
  }, [duelist]);

  const deckCreaturesInDeck = useMemo(
    () =>
      playerDeck
        .map((c, idx) => ({ card: c, idx }))
        .filter((x) => x.card.cardKind === 'creature'),
    [playerDeck]
  );

  const deckBreakdownStats = useMemo(() => {
    let creatures = 0;
    let trainers = 0;
    let energy = 0;
    for (const id of playerDeckIds) {
      const c = resolveAnyDuelistCard(id);
      if (!c) continue;
      if (c.cardKind === 'creature') creatures += 1;
      else if (c.cardKind === 'trainer') trainers += 1;
      else energy += 1;
    }
    return { creatures, trainers, energy };
  }, [playerDeckIds]);

  if (!duelist) return null;

  const finishMatch = (won: boolean, reason: string, summaryLine: string) => {
    clearAllTimers();
    if (!outcomeRecordedRef.current) {
      outcomeRecordedRef.current = true;
      const res = onRecordOutcome({ duelistId: duelist.id, won });
      setNewlyUnlockedCosmetic(res.newlyUnlockedCosmetic);
    }
    setInteraction({ kind: 'idle' });
    setVictoryReason(reason);
    addLog(summaryLine);
    if (won) {
      soundFx.playVictory();
      setPhase('VICTORY');
    } else {
      soundFx.playBloodlustEnrage();
      setPhase('DEFEAT');
    }
  };

  const startSetupPhase = () => {
    clearAllTimers();
    const pCards = shuffle(
      playerDeckIds.map((id) => resolveAnyDuelistCard(id)).filter((c): c is DuelistCardDef => Boolean(c))
    );
    const nCards = shuffle(
      duelist.deckCardIds.map((id) => resolveAnyDuelistCard(id)).filter((c): c is DuelistCardDef => Boolean(c))
    );

    const pDeal = dealOpeningHandGuaranteedCreature(pCards, nextUid);
    const nDeal = dealOpeningHandGuaranteedCreature(nCards, nextUid);

    const pPrizeCards = pDeal.remainingDeck.splice(0, PRIZE_CARD_COUNT);
    const nPrizeCards = nDeal.remainingDeck.splice(0, PRIZE_CARD_COUNT);

    // Pre-pick NPC Active & up to 2 Bench Creatures (hidden until Begin Duel or shown ready)
    const npcCreaturesInHand = nDeal.hand
      .filter((h) => h.card.cardKind === 'creature')
      .sort((a, b) => b.card.hp - a.card.hp);
    const nStartingActiveItem = npcCreaturesInHand[0];
    const nBenchItems = npcCreaturesInHand.slice(1, 3);
    const usedNpcUids = new Set([nStartingActiveItem?.uid, ...nBenchItems.map((b) => b.uid)]);

    setPlayerDeck(pDeal.remainingDeck);
    setPlayerHand(pDeal.hand);
    setPlayerPrizes(pPrizeCards);
    setPlayerActive(null);
    setPlayerBench([]);
    setPlayerDiscard([]);
    setEnergyAttachedThisTurn(0);
    setRetreatsUsedThisTurn(0);
    setTurnDamageBoost(0);

    setNpcDeck(nDeal.remainingDeck);
    setNpcHand(nDeal.hand.filter((h) => !usedNpcUids.has(h.uid)));
    setNpcPrizes(nPrizeCards);
    setNpcActive(
      nStartingActiveItem
        ? createBoardCreature(nStartingActiveItem.card, nStartingActiveItem.uid)
        : createBoardCreature(nDeal.remainingDeck[0], nextUid())
    );
    setNpcBench(nBenchItems.map((b) => createBoardCreature(b.card, b.uid)));
    setNpcDiscard([]);

    setTurn(1);
    setInteraction({ kind: 'idle' });
    setInspectedCard(null);
    setViewingDiscardSide(null);
    setVictoryReason('');
    setNewlyUnlockedCosmetic(false);
    setEquippedReward(false);
    outcomeRecordedRef.current = false;

    setBattleLog([
      'Setup: Click a Creature card in your Hand to set your Active Fighter (plus optional Bench), then click Begin Duel!',
    ]);
    soundFx.playEncounter();
    setPhase('SETUP');
  };

  const handleQuickAutoSetup = () => {
    if (phase !== 'SETUP') return;
    let nextHand = [...playerHand];
    let nextActive = playerActive;
    const nextBench = [...playerBench];

    const creaturesInHand = nextHand
      .filter((h) => h.card.cardKind === 'creature')
      .sort((a, b) => b.card.hp - a.card.hp);

    if (!nextActive && creaturesInHand[0]) {
      const pick = creaturesInHand[0];
      nextActive = createBoardCreature(pick.card, pick.uid);
      nextHand = nextHand.filter((h) => h.uid !== pick.uid);
    }

    for (const c of creaturesInHand) {
      if (c.uid === nextActive?.uid) continue;
      if (nextBench.length >= MAX_BENCH_SIZE) break;
      if (!nextHand.some((h) => h.uid === c.uid)) continue;
      nextBench.push(createBoardCreature(c.card, c.uid));
      nextHand = nextHand.filter((h) => h.uid !== c.uid);
    }

    if (!nextActive) return;

    // Draw 1 card to start Turn 1
    const nextDeck = [...playerDeck];
    const topCard = nextDeck.shift();
    if (topCard) nextHand.push({ uid: nextUid(), card: topCard });

    setPlayerActive(nextActive);
    setPlayerBench(nextBench);
    setPlayerHand(nextHand);
    setPlayerDeck(nextDeck);
    soundFx.playCardPlay(true);
    addLog(
      `Turn 1 Begins! ${resolveCardName(nextActive.card, hero)} vs ${resolveCardName(npcActive!.card, hero)}. Attach Energy & Bench Creatures (Attacks unlock on Turn 2).`
    );
    setPhase('PLAYING');
  };

  const handleBeginFromSetup = () => {
    if (phase !== 'SETUP' || !playerActive) return;
    const nextDeck = [...playerDeck];
    const nextHand = [...playerHand];
    const topCard = nextDeck.shift();
    if (topCard) nextHand.push({ uid: nextUid(), card: topCard });

    setPlayerDeck(nextDeck);
    setPlayerHand(nextHand);
    soundFx.playCardPlay(true);
    addLog(
      `Turn 1 Begins! Attach 1 Energy & fill your Bench. Attacks unlock next turn!`
    );
    setPhase('PLAYING');
  };

  const handleHandCardClick = (item: HandCardInstance) => {
    const card = item.card;

    if (phase === 'SETUP') {
      if (card.cardKind !== 'creature') {
        pushBanner('Choose Creature cards for Active & Bench during Setup!', '#7DD3FC');
        return;
      }
      if (!playerActive) {
        setPlayerActive(createBoardCreature(card, item.uid));
        setPlayerHand((prev) => prev.filter((h) => h.uid !== item.uid));
        soundFx.playCardPlay(false);
        return;
      }
      if (playerBench.length < MAX_BENCH_SIZE) {
        setPlayerBench((prev) => [...prev, createBoardCreature(card, item.uid)]);
        setPlayerHand((prev) => prev.filter((h) => h.uid !== item.uid));
        soundFx.playCardPlay(false);
      } else {
        pushBanner(`Bench full (${MAX_BENCH_SIZE}/${MAX_BENCH_SIZE})!`, '#FBBF24');
      }
      return;
    }

    if (phase !== 'PLAYING') return;

    // Cancel active selection if clicking same card again
    if (interaction.kind !== 'idle' && 'handUid' in interaction && interaction.handUid === item.uid) {
      setInteraction({ kind: 'idle' });
      return;
    }

    if (card.cardKind === 'creature') {
      if (!playerActive) {
        setPlayerActive(createBoardCreature(card, item.uid));
        setPlayerHand((prev) => prev.filter((h) => h.uid !== item.uid));
        soundFx.playCardPlay(false);
        addLog(`Deployed ${resolveCardName(card, hero)} as your Active Creature.`);
        return;
      }
      if (playerBench.length >= MAX_BENCH_SIZE) {
        pushBanner(`Bench is full (${MAX_BENCH_SIZE}/${MAX_BENCH_SIZE})!`, '#FB7185');
        return;
      }
      setPlayerBench((prev) => [...prev, createBoardCreature(card, item.uid)]);
      setPlayerHand((prev) => prev.filter((h) => h.uid !== item.uid));
      setInteraction({ kind: 'idle' });
      soundFx.playCardPlay(false);
      addLog(`Benched ${resolveCardName(card, hero)}.`);
      return;
    }

    if (card.cardKind === 'energy') {
      if (energyAttachedThisTurn >= 1) {
        pushBanner('Already attached 1 Energy card this turn!', '#FB7185');
        return;
      }
      setInteraction({ kind: 'attach_energy', handUid: item.uid, card });
      pushBanner(`Click your Active or a Benched Creature to attach ${card.name}`, '#FDE047');
      return;
    }

    if (card.cardKind === 'trainer' && card.trainerEffect) {
      executeTrainerSelection(item, card);
    }
  };

  const executeTrainerSelection = (item: HandCardInstance, card: DuelistCardDef) => {
    const eff = card.trainerEffect!;
    if (eff.kind === 'draw') {
      const nextDeck = [...playerDeck];
      const drawn = nextDeck.splice(0, eff.amount).map((c) => ({ uid: nextUid(), card: c }));
      setPlayerDeck(nextDeck);
      setPlayerHand((prev) => [...prev.filter((h) => h.uid !== item.uid), ...drawn]);
      setPlayerDiscard((prev) => [...prev, card]);
      setInteraction({ kind: 'idle' });
      soundFx.playCardPlay(true);
      pushBanner(`${card.name}: Drew ${drawn.length} cards!`, '#38BDF8');
      addLog(`Played ${card.name}: drew ${drawn.length} cards.`);
      return;
    }

    if (eff.kind === 'discard_draw') {
      const others = playerHand.filter((h) => h.uid !== item.uid).map((h) => h.card);
      const nextDeck = [...playerDeck];
      const drawn = nextDeck.splice(0, eff.amount).map((c) => ({ uid: nextUid(), card: c }));
      setPlayerDeck(nextDeck);
      setPlayerHand(drawn);
      setPlayerDiscard((prev) => [...prev, card, ...others]);
      setInteraction({ kind: 'idle' });
      soundFx.playCardPlay(true);
      pushBanner(`${card.name}: Refreshed hand with ${drawn.length} cards!`, '#C084FC');
      addLog(`Played ${card.name}: discarded hand and drew ${drawn.length} cards.`);
      return;
    }

    if (eff.kind === 'damage_boost') {
      setTurnDamageBoost((b) => b + eff.amount);
      setPlayerHand((prev) => prev.filter((h) => h.uid !== item.uid));
      setPlayerDiscard((prev) => [...prev, card]);
      setInteraction({ kind: 'idle' });
      soundFx.playCardPlay(true);
      pushBanner(`+${eff.amount} Attack Damage this turn!`, '#FB7185');
      addLog(`Played ${card.name}: +${eff.amount} damage on attacks this turn.`);
      return;
    }

    if (eff.kind === 'full_heal') {
      if (!playerActive) return;
      const healedHp = Math.min(playerActive.maxHp, playerActive.currentHp + eff.amount);
      setPlayerActive({ ...playerActive, currentHp: healedHp, status: null });
      setPlayerHand((prev) => prev.filter((h) => h.uid !== item.uid));
      setPlayerDiscard((prev) => [...prev, card]);
      setInteraction({ kind: 'idle' });
      soundFx.playCardPlay(false);
      pushBanner(`Cured Status & +${eff.amount} HP!`, '#34D399');
      addLog(`Played ${card.name}: cured status conditions and healed ${resolveCardName(playerActive.card, hero)}.`);
      return;
    }

    if (eff.kind === 'energy_retrieval') {
      const energiesInDiscard = playerDiscard.filter((c) => c.cardKind === 'energy');
      if (energiesInDiscard.length === 0) {
        pushBanner('No Energy cards in your Discard Pile yet!', '#FB7185');
        return;
      }
      const recovered: DuelistCardDef[] = [];
      const nextDiscard = [...playerDiscard];
      for (let i = 0; i < eff.amount; i++) {
        const idx = nextDiscard.findIndex((c) => c.cardKind === 'energy');
        if (idx === -1) break;
        const [eCard] = nextDiscard.splice(idx, 1);
        if (eCard) recovered.push(eCard);
      }
      setPlayerDiscard([...nextDiscard, card]);
      setPlayerHand((prev) => [
        ...prev.filter((h) => h.uid !== item.uid),
        ...recovered.map((ec) => ({ uid: nextUid(), card: ec })),
      ]);
      setInteraction({ kind: 'idle' });
      soundFx.playCardPlay(true);
      pushBanner(`Recovered ${recovered.length} Energy!`, '#FDE047');
      addLog(`Played ${card.name}: recovered ${recovered.length} Energy from Discard.`);
      return;
    }

    if (eff.kind === 'heal') {
      const anyHurt =
        (playerActive && playerActive.currentHp < playerActive.maxHp) ||
        playerBench.some((b) => b.currentHp < b.maxHp);
      if (!anyHurt) {
        pushBanner('All your Creatures are already at full HP!', '#94A3B8');
        return;
      }
      setInteraction({ kind: 'heal_target', handUid: item.uid, card });
      pushBanner(`Select one of your Creatures to heal +${eff.amount} HP`, '#34D399');
      return;
    }

    if (eff.kind === 'switch') {
      if (playerBench.length === 0) {
        pushBanner('You need a Benched Creature to Switch!', '#FB7185');
        return;
      }
      setInteraction({ kind: 'switch_own', handUid: item.uid, isRetreat: false });
      pushBanner('Select a Benched Creature to swap into Active!', '#7DD3FC');
      return;
    }

    if (eff.kind === 'gust') {
      if (npcBench.length === 0) {
        pushBanner('Opponent has no Benched Creatures to pull!', '#FB7185');
        return;
      }
      setInteraction({ kind: 'gust_opp', handUid: item.uid });
      pushBanner("Select an Opponent's Benched Creature to force into Active!", '#FB7185');
      return;
    }

    if (eff.kind === 'search_creature') {
      if (!playerDeck.some((c) => c.cardKind === 'creature')) {
        pushBanner('No Creatures remaining in your Deck!', '#FB7185');
        return;
      }
      setInteraction({ kind: 'search_deck_creature', handUid: item.uid });
    }
  };

  const handleSelectOwnBoardPokemon = (targetUid: string, isBenchSlot: boolean) => {
    if (phase === 'CHOOSE_ACTIVE' && isBenchSlot) {
      const picked = playerBench.find((b) => b.uid === targetUid);
      if (!picked) return;
      setPlayerActive(picked);
      setPlayerBench((prev) => prev.filter((b) => b.uid !== targetUid));
      soundFx.playCardPlay(false);
      addLog(`Promoted ${resolveCardName(picked.card, hero)} to your Active spot!`);
      // Start player's turn cleanly now
      startPlayerTurnFromBotEnd(picked, playerBench.filter((b) => b.uid !== targetUid));
      return;
    }

    if (phase !== 'PLAYING') return;

    if (interaction.kind === 'attach_energy') {
      const energyCard = interaction.card;
      const attachTo = (p: BoardPokemon): BoardPokemon => ({
        ...p,
        attachedEnergyCards: [...p.attachedEnergyCards, energyCard],
      });
      if (!isBenchSlot && playerActive?.uid === targetUid) {
        setPlayerActive(attachTo(playerActive));
      } else if (isBenchSlot) {
        setPlayerBench((prev) => prev.map((b) => (b.uid === targetUid ? attachTo(b) : b)));
      } else {
        return;
      }
      setPlayerHand((prev) => prev.filter((h) => h.uid !== interaction.handUid));
      setEnergyAttachedThisTurn(1);
      setInteraction({ kind: 'idle' });
      soundFx.playCardPlay(false);
      const targetObj =
        !isBenchSlot && playerActive?.uid === targetUid
          ? playerActive
          : playerBench.find((b) => b.uid === targetUid);
      pushBanner(`+Energy attached to ${targetObj ? resolveCardName(targetObj.card, hero) : 'Creature'}!`, '#FDE047');
      addLog(
        `Attached ${energyCard.name} to ${targetObj ? resolveCardName(targetObj.card, hero) : 'Creature'}.`
      );
      return;
    }

    if (interaction.kind === 'heal_target') {
      const eff = interaction.card.trainerEffect!;
      const applyHeal = (p: BoardPokemon): { next: BoardPokemon; extraDiscard: DuelistCardDef[] } => {
        let updated = { ...p, currentHp: Math.min(p.maxHp, p.currentHp + eff.amount) };
        let extraDiscard: DuelistCardDef[] = [];
        if (eff.discardEnergyCost && eff.discardEnergyCost > 0) {
          const res = discardEnergyCardsCount(updated, eff.discardEnergyCost);
          updated = res.updated;
          extraDiscard = res.discarded;
        }
        return { next: updated, extraDiscard };
      };

      let usedExtraDiscard: DuelistCardDef[] = [];
      if (!isBenchSlot && playerActive?.uid === targetUid) {
        if (eff.discardEnergyCost && playerActive.attachedEnergyCards.length < eff.discardEnergyCost) {
          pushBanner('Target needs 1 attached Energy to use Elixir!', '#FB7185');
          return;
        }
        const res = applyHeal(playerActive);
        setPlayerActive(res.next);
        usedExtraDiscard = res.extraDiscard;
      } else if (isBenchSlot) {
        const target = playerBench.find((b) => b.uid === targetUid);
        if (!target) return;
        if (eff.discardEnergyCost && target.attachedEnergyCards.length < eff.discardEnergyCost) {
          pushBanner('Target needs 1 attached Energy to use Elixir!', '#FB7185');
          return;
        }
        const res = applyHeal(target);
        setPlayerBench((prev) => prev.map((b) => (b.uid === targetUid ? res.next : b)));
        usedExtraDiscard = res.extraDiscard;
      } else {
        return;
      }

      setPlayerHand((prev) => prev.filter((h) => h.uid !== interaction.handUid));
      setPlayerDiscard((prev) => [...prev, interaction.card, ...usedExtraDiscard]);
      setInteraction({ kind: 'idle' });
      soundFx.playCardPlay(false);
      pushBanner(`Healed +${eff.amount} HP!`, '#34D399');
      addLog(`Played ${interaction.card.name}: healed +${eff.amount} HP.`);
      return;
    }

    if (interaction.kind === 'switch_own' && isBenchSlot && playerActive) {
      const chosenBench = playerBench.find((b) => b.uid === targetUid);
      if (!chosenBench) return;

      let outgoingActive = { ...playerActive, status: null as TcgStatusCondition | null };
      let discardedCost: DuelistCardDef[] = [];

      if (interaction.isRetreat) {
        const res = discardEnergyCardsCount(outgoingActive, outgoingActive.card.retreatCost);
        outgoingActive = res.updated;
        discardedCost = res.discarded;
        setRetreatsUsedThisTurn(1);
      } else if (interaction.handUid) {
        const switchCard = playerHand.find((h) => h.uid === interaction.handUid)?.card;
        setPlayerHand((prev) => prev.filter((h) => h.uid !== interaction.handUid));
        if (switchCard) discardedCost.push(switchCard);
      }

      if (discardedCost.length > 0) {
        setPlayerDiscard((prev) => [...prev, ...discardedCost]);
      }

      setPlayerActive(chosenBench);
      setPlayerBench((prev) => prev.map((b) => (b.uid === targetUid ? outgoingActive : b)));
      setInteraction({ kind: 'idle' });
      soundFx.playCardPlay(false);
      pushBanner(`${resolveCardName(chosenBench.card, hero)} enters Active!`, '#7DD3FC');
      addLog(
        `${interaction.isRetreat ? 'Retreated' : 'Switched'} ${resolveCardName(
          outgoingActive.card,
          hero
        )} → ${resolveCardName(chosenBench.card, hero)}!`
      );
    }
  };

  const handleSelectOppBenchForGust = (targetUid: string) => {
    if (phase !== 'PLAYING' || interaction.kind !== 'gust_opp' || !npcActive) return;
    const chosen = npcBench.find((b) => b.uid === targetUid);
    if (!chosen) return;
    const gustCard = playerHand.find((h) => h.uid === interaction.handUid)?.card;
    const oldNpcActive = { ...npcActive, status: null as TcgStatusCondition | null };

    setNpcActive(chosen);
    setNpcBench((prev) => prev.map((b) => (b.uid === targetUid ? oldNpcActive : b)));
    setPlayerHand((prev) => prev.filter((h) => h.uid !== interaction.handUid));
    if (gustCard) setPlayerDiscard((prev) => [...prev, gustCard]);
    setInteraction({ kind: 'idle' });
    soundFx.playCardPlay(true);
    pushBanner(`Gale Summons pulled ${resolveCardName(chosen.card, hero)}!`, '#FB7185');
    addLog(`Played Gale Summons: forced ${resolveCardName(chosen.card, hero)} into Opponent's Active spot.`);
  };

  const handlePickCreatureFromDeck = (chosenIndex: number) => {
    if (phase !== 'PLAYING' || interaction.kind !== 'search_deck_creature') return;
    const nextDeck = [...playerDeck];
    const [picked] = nextDeck.splice(chosenIndex, 1);
    if (!picked) return;

    const hornCard = playerHand.find((h) => h.uid === interaction.handUid)?.card;
    setPlayerDeck(shuffle(nextDeck));
    setPlayerHand((prev) => [
      ...prev.filter((h) => h.uid !== interaction.handUid),
      { uid: nextUid(), card: picked },
    ]);
    if (hornCard) setPlayerDiscard((prev) => [...prev, hornCard]);
    setInteraction({ kind: 'idle' });
    soundFx.playCardPlay(true);
    pushBanner(`Added ${resolveCardName(picked, hero)} to Hand!`, '#FDE047');
    addLog(`Hunter's Horn found ${resolveCardName(picked, hero)} and shuffled the deck.`);
  };

  const handleStartRetreat = () => {
    if (phase !== 'PLAYING' || !playerActive || retreatsUsedThisTurn >= 1) return;
    if (playerActive.status === 'paralyze' || playerActive.status === 'sleep') {
      pushBanner(`Cannot retreat while ${playerActive.status === 'paralyze' ? 'Paralyzed' : 'Asleep'}!`, '#FB7185');
      return;
    }
    if (playerBench.length === 0) {
      pushBanner('Need a Benched Creature to Retreat into!', '#FB7185');
      return;
    }
    if (playerActive.attachedEnergyCards.length < playerActive.card.retreatCost) {
      pushBanner(`Need ${playerActive.card.retreatCost} attached Energy to Retreat!`, '#FB7185');
      return;
    }
    setInteraction({ kind: 'switch_own', isRetreat: true });
    pushBanner(
      playerActive.card.retreatCost > 0
        ? `Select Bench Creature to swap (discards ${playerActive.card.retreatCost} Energy)`
        : 'Select Bench Creature for free Retreat!',
      '#7DD3FC'
    );
  };

  const startPlayerTurnFromBotEnd = (
    currentActive: BoardPokemon | null,
    currentBench: BoardPokemon[],
    incomingTurn?: number
  ) => {
    // Draw 1 card from Player Deck
    setPlayerDeck((prevDeck) => {
      if (prevDeck.length === 0) {
        finishMatch(
          false,
          'Your 42-card Deck ran out of cards at the start of your turn.',
          `Defeat: Deck-out on Turn ${incomingTurn ?? turn + 1}!`
        );
        return prevDeck;
      }
      const nextD = [...prevDeck];
      const drawn = nextD.shift()!;
      setPlayerHand((h) => [...h, { uid: nextUid(), card: drawn }]);
      return nextD;
    });

    if (currentActive) setPlayerActive(currentActive);
    setPlayerBench(currentBench);
    setEnergyAttachedThisTurn(0);
    setRetreatsUsedThisTurn(0);
    setTurnDamageBoost(0);
    setInteraction({ kind: 'idle' });
    setPhase('PLAYING');
  };

  const executeBotTurn = (
    pActiveNow: BoardPokemon,
    pBenchNow: BoardPokemon[],
    pPrizesNow: DuelistCardDef[],
    pDiscardNow: DuelistCardDef[],
    nActiveNow: BoardPokemon,
    nBenchNow: BoardPokemon[],
    nDeckNow: DuelistCardDef[],
    nHandNow: HandCardInstance[],
    nPrizesNow: DuelistCardDef[],
    nDiscardNow: DuelistCardDef[],
    nextTurnNum: number
  ) => {
    setPhase('BOT_THINKING');

    botTimerRef.current = window.setTimeout(() => {
      let bDeck = [...nDeckNow];
      let bHand = [...nHandNow];
      let bActive: BoardPokemon | null = { ...nActiveNow };
      let bBench = [...nBenchNow];
      let bPrizes = [...nPrizesNow];
      let bDiscard = [...nDiscardNow];

      let pAct: BoardPokemon | null = { ...pActiveNow };
      let pBen = [...pBenchNow];
      let pDis = [...pDiscardNow];

      // 1. Bot draws 1 card (check deck-out)
      if (bDeck.length === 0) {
        finishMatch(
          true,
          `${duelist.name}'s 42-card Deck ran out of cards!`,
          `Victory by Deck-Out on Turn ${nextTurnNum}!`
        );
        return;
      }
      const drawnTop = bDeck.shift()!;
      bHand.push({ uid: nextUid(), card: drawnTop });

      // 2. Bot plays Creatures onto Bench (up to 5)
      const remainingHand: HandCardInstance[] = [];
      for (const h of bHand) {
        if (h.card.cardKind === 'creature' && bBench.length < MAX_BENCH_SIZE) {
          bBench.push(createBoardCreature(h.card, h.uid));
        } else {
          remainingHand.push(h);
        }
      }
      bHand = remainingHand;

      // 3. Bot plays helpful Trainers (Draw, Potion, War Banner)
      let botDmgBoost = 0;
      const postTrainerHand: HandCardInstance[] = [];
      for (const h of bHand) {
        const eff = h.card.trainerEffect;
        if (!eff) {
          postTrainerHand.push(h);
          continue;
        }
        if (eff.kind === 'draw' && bDeck.length >= 2) {
          const pulled = bDeck.splice(0, eff.amount).map((c) => ({ uid: nextUid(), card: c }));
          postTrainerHand.push(...pulled);
          bDiscard.push(h.card);
          continue;
        }
        if (eff.kind === 'heal' && bActive.currentHp <= bActive.maxHp - 30 && !eff.discardEnergyCost) {
          bActive = { ...bActive, currentHp: Math.min(bActive.maxHp, bActive.currentHp + eff.amount) };
          bDiscard.push(h.card);
          continue;
        }
        if (eff.kind === 'damage_boost') {
          botDmgBoost += eff.amount;
          bDiscard.push(h.card);
          continue;
        }
        if (eff.kind === 'full_heal' && bActive.status) {
          bActive = { ...bActive, status: null, currentHp: Math.min(bActive.maxHp, bActive.currentHp + eff.amount) };
          bDiscard.push(h.card);
          continue;
        }
        postTrainerHand.push(h);
      }
      bHand = postTrainerHand;

      // 4. Bot attaches 1 Energy (match Active element if needed, else any Energy to Active)
      const activePips = expandAttachedEnergyPips(bActive.attachedEnergyCards);
      const energyIdx =
        bHand.findIndex(
          (h) => h.card.cardKind === 'energy' && h.card.energyProvides === bActive!.card.element
        ) !== -1
          ? bHand.findIndex(
              (h) => h.card.cardKind === 'energy' && h.card.energyProvides === bActive!.card.element
            )
          : bHand.findIndex((h) => h.card.cardKind === 'energy');

      if (energyIdx !== -1) {
        const [enItem] = bHand.splice(energyIdx, 1);
        bActive = {
          ...bActive,
          attachedEnergyCards: [...bActive.attachedEnergyCards, enItem.card],
        };
      } else if (activePips.length >= 3 && bBench.length > 0) {
        const anyE = bHand.findIndex((h) => h.card.cardKind === 'energy');
        if (anyE !== -1) {
          const [enItem] = bHand.splice(anyE, 1);
          bBench[0] = {
            ...bBench[0],
            attachedEnergyCards: [...bBench[0].attachedEnergyCards, enItem.card],
          };
        }
      }

      // 5. Bot chooses best affordable Attack
      const updatedPips = expandAttachedEnergyPips(bActive.attachedEnergyCards);
      const affordableAttacks = bActive.card.attacks.filter((atk) =>
        hasEnoughEnergyForAttack(updatedPips, atk.energyCost)
      );

      let botActionText = `${duelist.name} ended their turn.`;

      if (bActive.status === 'paralyze' || bActive.status === 'sleep') {
        botActionText = `${resolveCardName(bActive.card, hero)} could not attack (${bActive.status})!`;
        if (bActive.status === 'paralyze') {
          bActive = { ...bActive, status: null };
        }
      } else if (affordableAttacks.length > 0) {
        const chosenAtk = [...affordableAttacks].sort((a, b) => b.damage - a.damage)[0];
        const dmgRes = calculateTcgAttackDamage(bActive, pAct, chosenAtk, botDmgBoost);

        setNpcAttackAnim('down');
        setPlayerHitAnim(true);
        scheduleTimer(() => {
          setNpcAttackAnim(null);
          setPlayerHitAnim(false);
        }, 380);
        soundFx.playHit();

        const nextPlayerHp = Math.max(0, pAct.currentHp - dmgRes.total);
        pAct = {
          ...pAct,
          currentHp: nextPlayerHp,
          status: chosenAtk.statusApply ?? pAct.status,
        };

        if (chosenAtk.healSelf && chosenAtk.healSelf > 0) {
          bActive = {
            ...bActive,
            currentHp: Math.min(bActive.maxHp, bActive.currentHp + chosenAtk.healSelf),
          };
        }
        if (chosenAtk.drawCards && chosenAtk.drawCards > 0 && bDeck.length > 0) {
          const extra = bDeck.splice(0, chosenAtk.drawCards).map((c) => ({ uid: nextUid(), card: c }));
          bHand.push(...extra);
        }
        if (chosenAtk.benchDamage && chosenAtk.benchDamage > 0 && pBen.length > 0) {
          pBen[0] = { ...pBen[0], currentHp: Math.max(10, pBen[0].currentHp - chosenAtk.benchDamage) };
        }
        if (chosenAtk.discardSelfEnergy && chosenAtk.discardSelfEnergy > 0) {
          const disc = discardEnergyCardsCount(bActive, chosenAtk.discardSelfEnergy);
          bActive = disc.updated;
          bDiscard.push(...disc.discarded);
        }

        botActionText = `${resolveCardName(bActive.card, hero)} used ${chosenAtk.name} for ${dmgRes.total} dmg${
          dmgRes.isWeak ? ' (WEAK ×2!)' : dmgRes.isResist ? ' (-20 Resist)' : ''
        }!`;
        pushBanner(
          `-${dmgRes.total} HP${dmgRes.isWeak ? ' WEAK ×2!' : ''}`,
          dmgRes.isWeak ? '#FB7185' : '#F97316'
        );
      }

      // Check Player Active KO
      let playerNeedsNewActive = false;
      if (pAct && pAct.currentHp <= 0) {
        pDis.push(pAct.card, ...pAct.attachedEnergyCards);
        const claimedPrize = bPrizes.shift();
        if (claimedPrize) bHand.push({ uid: nextUid(), card: claimedPrize });
        setPrizeFlipAnim('npc');
        scheduleTimer(() => setPrizeFlipAnim(null), 500);
        botActionText += ` KO! ${duelist.name} claimed a Prize Card (${bPrizes.length} left).`;

        if (bPrizes.length === 0) {
          setNpcActive(bActive);
          setNpcBench(bBench);
          setNpcDeck(bDeck);
          setNpcHand(bHand);
          setNpcPrizes(bPrizes);
          setNpcDiscard(bDiscard);
          setPlayerActive(null);
          setPlayerBench(pBen);
          setPlayerDiscard(pDis);
          finishMatch(
            false,
            `${duelist.name} claimed all ${PRIZE_CARD_COUNT} Prize Cards!`,
            `Defeat: ${duelist.name} took all ${PRIZE_CARD_COUNT} Prizes.`
          );
          return;
        }
        if (pBen.length === 0) {
          setNpcActive(bActive);
          setNpcBench(bBench);
          setNpcDeck(bDeck);
          setNpcHand(bHand);
          setNpcPrizes(bPrizes);
          setNpcDiscard(bDiscard);
          setPlayerActive(null);
          setPlayerBench([]);
          setPlayerDiscard(pDis);
          finishMatch(
            false,
            'You ran out of Benched Creatures!',
            `Defeat: No Creatures left to send into Active.`
          );
          return;
        }
        pAct = null;
        playerNeedsNewActive = true;
      } else if (pAct) {
        // Between-turn Burn / Poison / Sleep tick on Player Active
        if (pAct.status === 'burn') {
          pAct = { ...pAct, currentHp: Math.max(0, pAct.currentHp - 20) };
          if (Math.random() < 0.5) pAct.status = null;
        } else if (pAct.status === 'poison') {
          pAct = { ...pAct, currentHp: Math.max(0, pAct.currentHp - 10) };
        } else if (pAct.status === 'sleep' && Math.random() < 0.5) {
          pAct = { ...pAct, status: null };
        }
        if (pAct.currentHp <= 0) {
          pDis.push(pAct.card, ...pAct.attachedEnergyCards);
          const claimedPrize = bPrizes.shift();
          if (claimedPrize) bHand.push({ uid: nextUid(), card: claimedPrize });
          if (bPrizes.length === 0 || pBen.length === 0) {
            finishMatch(
              false,
              bPrizes.length === 0
                ? `${duelist.name} claimed all ${PRIZE_CARD_COUNT} Prize Cards!`
                : 'No Benched Creatures left after status damage!',
              `Defeat on Turn ${nextTurnNum}.`
            );
            return;
          }
          pAct = null;
          playerNeedsNewActive = true;
        }
      }

      setNpcActive(bActive);
      setNpcBench(bBench);
      setNpcDeck(bDeck);
      setNpcHand(bHand);
      setNpcPrizes(bPrizes);
      setNpcDiscard(bDiscard);

      setPlayerActive(pAct);
      setPlayerBench(pBen);
      setPlayerDiscard(pDis);
      setTurn(nextTurnNum);
      addLog(botActionText);

      if (playerNeedsNewActive) {
        setPhase('CHOOSE_ACTIVE');
        pushBanner('Choose a Benched Creature to promote!', '#FDE047');
        return;
      }

      startPlayerTurnFromBotEnd(pAct, pBen, nextTurnNum);
    }, perfSettings.reduceAnimations ? 320 : 720);
  };

  const handlePlayerAttack = (_atkIndex: number, attack: TcgAttackDef) => {
    if (phase !== 'PLAYING' || !playerActive || !npcActive) return;
    if (turn === 1) {
      pushBanner('First Turn Rule: Attacks unlock on Turn 2!', '#7DD3FC');
      return;
    }
    if (playerActive.status === 'paralyze' || playerActive.status === 'sleep') {
      pushBanner(
        `Active Creature is ${playerActive.status === 'paralyze' ? 'Paralyzed' : 'Asleep'}!`,
        '#FB7185'
      );
      return;
    }

    const activePips = expandAttachedEnergyPips(playerActive.attachedEnergyCards);
    if (!hasEnoughEnergyForAttack(activePips, attack.energyCost)) {
      pushBanner('Not enough Energy attached for this attack!', '#FB7185');
      return;
    }

    setInteraction({ kind: 'idle' });
    const dmgRes = calculateTcgAttackDamage(playerActive, npcActive, attack, turnDamageBoost);

    setPlayerAttackAnim('up');
    setNpcHitAnim(true);
    scheduleTimer(() => {
      setPlayerAttackAnim(null);
      setNpcHitAnim(false);
    }, 380);
    soundFx.playHit();

    let nextPActive: BoardPokemon = { ...playerActive };
    let nextPDeck = [...playerDeck];
    let nextPHand = [...playerHand];
    let nextPDiscard = [...playerDiscard];
    let nextPPrizes = [...playerPrizes];

    let nextNActive: BoardPokemon | null = {
      ...npcActive,
      currentHp: Math.max(0, npcActive.currentHp - dmgRes.total),
      status: attack.statusApply ?? npcActive.status,
    };
    let nextNBench = [...npcBench];
    let nextNDiscard = [...npcDiscard];

    if (attack.healSelf && attack.healSelf > 0) {
      nextPActive.currentHp = Math.min(nextPActive.maxHp, nextPActive.currentHp + attack.healSelf);
    }
    if (attack.drawCards && attack.drawCards > 0 && nextPDeck.length > 0) {
      const drawn = nextPDeck.splice(0, attack.drawCards).map((c) => ({ uid: nextUid(), card: c }));
      nextPHand.push(...drawn);
    }
    if (attack.benchDamage && attack.benchDamage > 0 && nextNBench.length > 0) {
      nextNBench[0] = {
        ...nextNBench[0],
        currentHp: Math.max(10, nextNBench[0].currentHp - attack.benchDamage),
      };
    }
    if (attack.discardSelfEnergy && attack.discardSelfEnergy > 0) {
      const disc = discardEnergyCardsCount(nextPActive, attack.discardSelfEnergy);
      nextPActive = disc.updated;
      nextPDiscard.push(...disc.discarded);
    }

    let summary = `${resolveCardName(nextPActive.card, hero)} used ${attack.name} for ${dmgRes.total} dmg${
      dmgRes.isWeak ? ' (WEAK ×2!)' : dmgRes.isResist ? ' (-20 Resist)' : ''
    }!`;
    pushBanner(
      `${attack.name}: ${dmgRes.total} DMG${dmgRes.isWeak ? ' ×2!' : ''}`,
      dmgRes.isWeak ? '#34D399' : '#FDE047'
    );

    // Check NPC KO or Burn/Poison tick
    let npcKo = nextNActive.currentHp <= 0;
    if (!npcKo) {
      if (nextNActive.status === 'burn') {
        nextNActive.currentHp = Math.max(0, nextNActive.currentHp - 20);
        if (Math.random() < 0.5) nextNActive.status = null;
      } else if (nextNActive.status === 'poison') {
        nextNActive.currentHp = Math.max(0, nextNActive.currentHp - 10);
      } else if (nextNActive.status === 'sleep' && Math.random() < 0.5) {
        nextNActive.status = null;
      }
      npcKo = nextNActive.currentHp <= 0;
    }

    if (npcKo) {
      nextNDiscard.push(nextNActive.card, ...nextNActive.attachedEnergyCards);
      const prizeClaimed = nextPPrizes.shift();
      if (prizeClaimed) {
        nextPHand.push({ uid: nextUid(), card: prizeClaimed });
      }
      setPrizeFlipAnim('player');
      scheduleTimer(() => setPrizeFlipAnim(null), 500);
      summary += ` KNOCKOUT! Prize Card claimed (${nextPPrizes.length} left)!`;

      if (nextPPrizes.length === 0) {
        setPlayerActive(nextPActive);
        setPlayerHand(nextPHand);
        setPlayerDeck(nextPDeck);
        setPlayerDiscard(nextPDiscard);
        setPlayerPrizes([]);
        setNpcActive(null);
        setNpcDiscard(nextNDiscard);
        finishMatch(
          true,
          `All ${PRIZE_CARD_COUNT} Prize Cards claimed!`,
          `Victory on Turn ${turn}: Claimed your final Prize Card!`
        );
        return;
      }

      if (nextNBench.length === 0) {
        setPlayerActive(nextPActive);
        setPlayerHand(nextPHand);
        setPlayerDeck(nextPDeck);
        setPlayerDiscard(nextPDiscard);
        setPlayerPrizes(nextPPrizes);
        setNpcActive(null);
        setNpcBench([]);
        setNpcDiscard(nextNDiscard);
        finishMatch(
          true,
          `${duelist.name} has no Benched Creatures left!`,
          `Victory on Turn ${turn}: Opponent's Board Cleared!`
        );
        return;
      }

      // Opponent promotes best Benched Creature
      const sortedBench = [...nextNBench].sort((a, b) => b.currentHp - a.currentHp);
      nextNActive = sortedBench[0];
      nextNBench = sortedBench.slice(1);
    }

    // Paralysis on player's Active ends after player's turn
    if (nextPActive.status === 'paralyze') nextPActive.status = null;

    setPlayerActive(nextPActive);
    setPlayerDeck(nextPDeck);
    setPlayerHand(nextPHand);
    setPlayerDiscard(nextPDiscard);
    setPlayerPrizes(nextPPrizes);
    setNpcActive(nextNActive);
    setNpcBench(nextNBench);
    setNpcDiscard(nextNDiscard);
    addLog(summary);

    executeBotTurn(
      nextPActive,
      playerBench,
      nextPPrizes,
      nextPDiscard,
      nextNActive,
      nextNBench,
      npcDeck,
      npcHand,
      npcPrizes,
      nextNDiscard,
      turn + 1
    );
  };

  const handleEndTurnWithoutAttack = () => {
    if (phase !== 'PLAYING' || !playerActive || !npcActive) return;
    let nextPActive = { ...playerActive };
    if (nextPActive.status === 'paralyze') nextPActive.status = null;
    setPlayerActive(nextPActive);
    addLog(`Turn ${turn}: Passed to ${duelist.name}.`);
    executeBotTurn(
      nextPActive,
      playerBench,
      playerPrizes,
      playerDiscard,
      npcActive,
      npcBench,
      npcDeck,
      npcHand,
      npcPrizes,
      npcDiscard,
      turn + 1
    );
  };

  const playerActivePips = playerActive
    ? expandAttachedEnergyPips(playerActive.attachedEnergyCards)
    : [];
  const npcActivePips = npcActive ? expandAttachedEnergyPips(npcActive.attachedEnergyCards) : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05070B]/92 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget && phase !== 'BOT_THINKING') onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Pangaea Card Battle vs ${duelist.name}`}
    >
      <div className="w-full max-w-6xl max-h-[96dvh] bg-[#131114] border-2 border-[#D4A24C]/70 rounded-2xl shadow-2xl overflow-hidden flex flex-col relative">
        {/* Floating Battle Action Banners */}
        <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex flex-col items-center gap-1">
          {floatingBanners.map((fb) => (
            <div
              key={fb.id}
              className="animate-tribute-float-delta fixed left-1/2 -translate-x-1/2 top-24 max-w-[min(92vw,420px)] text-center leading-snug px-3.5 py-1.5 rounded-xl bg-[#0A0D14]/95 border border-white/20 text-xs sm:text-sm font-mono font-extrabold shadow-xl"
              style={{ color: fb.colorHex }}
            >
              {fb.text}
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="px-3.5 sm:px-4 py-2.5 bg-[#1B171A] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl bg-[#0D0B0C] border flex items-center justify-center shrink-0"
              style={{ borderColor: `${duelist.accentHex}88` }}
            >
              <PixelSprite sprite={duelist.sprite} size={32} />
            </div>
            <div className="min-w-0">
              <p
                className="text-[10px] font-mono uppercase tracking-wider leading-snug break-words"
                style={{ color: duelist.accentHex }}
              >
                Chronicles of Aether: Soulbound · {BIOMES[duelist.biome].countryLabel} · {duelist.difficultyLabel}
              </p>
              <h2 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] leading-snug break-words">
                {duelist.name} — {duelist.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {phase !== 'BRIEFING' && phase !== 'VICTORY' && phase !== 'DEFEAT' && (
              <button
                type="button"
                onClick={() => setShowRulesHelp((s) => !s)}
                aria-label="Toggle Soulbound Chronicles Rules Reference"
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#141112] hover:bg-[#231D1F] border border-white/15 text-[11px] font-mono text-[#CBD5E1] inline-flex items-center gap-1 cursor-pointer"
              >
                <PixelInfoBadgeIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Rules</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Soulbound Chronicles Duel"
              className="w-9 h-9 rounded-full rpg-close-circle flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3">
          {phase === 'BRIEFING' && (
            <div className="space-y-4">
              <div className="bg-[#1F1A1D] border border-white/10 rounded-2xl p-4 space-y-2">
                <p className="text-xs sm:text-sm italic text-[#EAE3DC]">“{duelist.quote}”</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#CBD5E1] pt-1">
                  <span>{DUELIST_DECK_SIZE}-Card Decks</span>
                  <span className="text-white/20">·</span>
                  <span>{PRIZE_CARD_COUNT} Prize Cards</span>
                  <span className="text-white/20">·</span>
                  <span>Active + {MAX_BENCH_SIZE} Bench</span>
                  <span className="text-white/20">·</span>
                  <span>Wins: {hero.duelistWins?.[duelist.id] ?? 0}</span>
                </div>
              </div>

              {/* Quick How-to-Play Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-xl bg-[#181517] border border-[#FBBF24]/30 p-3 space-y-1">
                  <p className="font-mono uppercase text-[10px] text-[#FBBF24] font-bold">
                    1. Build Bench &amp; Attach Energy
                  </p>
                  <p className="text-[#CBD5E1] leading-snug">
                    Place Creature cards onto your Active &amp; 5 Bench slots. Attach 1 Energy card per turn to unlock Creature attacks.
                  </p>
                </div>
                <div className="rounded-xl bg-[#181517] border border-[#38BDF8]/30 p-3 space-y-1">
                  <p className="font-mono uppercase text-[10px] text-[#38BDF8] font-bold">
                    2. Trainers, Weakness ×2 &amp; Retreat
                  </p>
                  <p className="text-[#CBD5E1] leading-snug">
                    Use Potions, Scholar&apos;s Codex, and Gust Trainers. Hit Elemental Weaknesses for ×2 damage or Retreat to preserve HP!
                  </p>
                </div>
                <div className="rounded-xl bg-[#181517] border border-[#34D399]/30 p-3 space-y-1">
                  <p className="font-mono uppercase text-[10px] text-[#34D399] font-bold">
                    3. Claim All {PRIZE_CARD_COUNT} Prize Cards
                  </p>
                  <p className="text-[#CBD5E1] leading-snug">
                    Every Knockout claims 1 face-down Prize Card into your hand. Take all 6 Prizes or clear your rival&apos;s Bench to win!
                  </p>
                </div>
              </div>

              {/* Victory Rewards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#1A1718] border border-[#FBBF24]/35 p-3.5 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-[#0D0B0C] border border-white/12 flex items-center justify-center shrink-0">
                    {duelist.cosmeticReward.kind === 'crown' ? (
                      <VfxAuraPreview auraId={duelist.cosmeticReward.id} size={40} />
                    ) : (
                      <PixelSprite sprite={duelist.cosmeticReward.previewSprite} size={40} />
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[10px] font-mono uppercase text-[#FBBF24]">
                      Unique Cosmetic Reward
                    </p>
                    <p className="text-xs font-bold text-[#F5F1ED] leading-snug break-words">
                      {duelist.cosmeticReward.name}
                    </p>
                    <p className="text-[11px] text-[#9CA3AF] leading-snug break-words">
                      {(hero.unlockedDuelistCosmetics ?? []).includes(duelist.cosmeticReward.id)
                        ? 'Already unlocked in Wardrobe'
                        : duelist.cosmeticReward.subtitle}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-[#171C22] border border-[#38BDF8]/35 p-3.5 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-[#0B0E14] border border-white/12 flex items-center justify-center shrink-0">
                    <PixelXpSparkleIcon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[10px] font-mono uppercase text-[#38BDF8]">
                      Victory Stat Buff ({Math.round(duelist.buffReward.durationSec / 60)}m)
                    </p>
                    <p className="text-xs font-bold text-[#F5F1ED] leading-snug break-words">
                      {duelist.buffReward.title} (+{duelist.buffReward.pct}%{' '}
                      {formatBuffStatLabel(duelist.buffReward.stat)})
                    </p>
                    <p className="text-[11px] text-[#9CA3AF] leading-snug break-words">
                      +{duelist.goldReward}g · +{duelist.soulsReward} Souls per win
                    </p>
                  </div>
                </div>
              </div>

              {/* Opponent Signature Collectible Cards Preview */}
              <div className="bg-[#181517] border border-white/10 rounded-xl p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C]">
                    {duelist.name}&apos;s Featured Collectible Cards ({DUELIST_DECK_SIZE}-Card Deck)
                  </p>
                  <span className="text-[10px] font-mono text-[#94A3B8]">
                    Click any card to inspect
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {duelistDeckPreview
                    .filter((x) => x.card.cardKind === 'creature')
                    .slice(0, 6)
                    .map(({ card, count }) => (
                      <div key={card.id} className="relative">
                        <TcgCardView
                          card={card}
                          size="hand"
                          onCardClick={() => setInspectedCard({ card })}
                          onInspect={() => setInspectedCard({ card })}
                        />
                        <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded bg-[#0B0E14] border border-[#D4A24C] text-[10px] font-mono font-bold text-[#FEF08A] tabular-nums shadow">
                          ×{count}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              {onSaveActivityLoadout && onApplyActivityLoadout && (
                <ActivityLoadoutQuickBar
                  hero={hero}
                  onSaveLoadout={onSaveActivityLoadout}
                  onApplyLoadout={onApplyActivityLoadout}
                  recommendedPresetId="pvp_duel"
                  compact
                />
              )}

              {/* Active 42-Card Deck Preset Selector */}
              <div className="bg-[#181517] border border-[#34D399]/35 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PixelDeckCardsIcon className="w-7 h-7 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono uppercase text-[#34D399]">
                      Your {DUELIST_DECK_SIZE}-Card Deck Preset ({deckBreakdownStats.creatures} Creatures · {deckBreakdownStats.trainers} Trainers · {deckBreakdownStats.energy} Energy)
                    </p>
                    <select
                      value={activePreset.id}
                      onChange={(e) => onSelectPreset(e.target.value)}
                      aria-label="Choose active 42-card deck preset"
                      className="mt-1 px-2.5 py-1 rounded bg-[#0E0C0D] border border-white/15 text-xs font-semibold text-[#F5F1ED]"
                    >
                      {presets.map((p, idx) => (
                        <option key={p.id} value={p.id}>
                          Preset {idx + 1}: {p.name} ({DUELIST_DECK_SIZE}/{DUELIST_DECK_SIZE} Ready)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenDeckBuilder}
                    className="min-h-[42px] px-3.5 py-2 rounded-lg rpg-btn-stone text-xs font-semibold text-[#F6E2B3] cursor-pointer"
                  >
                    Edit 42-Card Deck
                  </button>
                  <button
                    type="button"
                    onClick={startSetupPhase}
                    className="min-h-[42px] px-4 py-2 rounded-lg rpg-btn-sage text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PixelSwordSlashIcon className="w-4 h-4" />
                    <span>Deal 7 &amp; Battle</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== POKÉMON TCG PLAYMAT ==================== */}
          {(phase === 'SETUP' ||
            phase === 'PLAYING' ||
            phase === 'CHOOSE_ACTIVE' ||
            phase === 'BOT_THINKING') && (
            <div className="space-y-2.5">
              {showRulesHelp && (
                <div className="bg-[#111622] border border-[#38BDF8]/40 rounded-xl p-3 text-[11px] text-[#CBD5E1] grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <p>
                    <strong className="text-[#FBBF24]">Turn Flow:</strong> Draw 1 card → Bench Creatures → Attach{' '}
                    <span className="font-mono text-white">1 Energy</span> → Play Trainers / Retreat → Click an attack on your Active card (ends turn).
                  </p>
                  <p>
                    <strong className="text-[#34D399]">Victory:</strong> Claim all{' '}
                    <span className="font-mono text-white">{PRIZE_CARD_COUNT} Prize Cards</span> by Knocking Out opposing Active Creatures, or leave your rival with 0 Creatures!
                  </p>
                </div>
              )}

              {/* Top Status & Prize Bar */}
              <div className="bg-[#18151A] border border-[#D4A24C]/35 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
                  <span className="px-2 py-1 rounded bg-[#0E1118] border border-white/15 text-[#FDE047] font-bold">
                    Turn {turn}
                  </span>
                  <span
                    className={`px-2 py-1 rounded border font-bold ${
                      phase === 'SETUP'
                        ? 'bg-sky-950/70 border-sky-400/50 text-sky-200'
                        : phase === 'CHOOSE_ACTIVE'
                          ? 'bg-amber-950/70 border-amber-400/60 text-amber-200'
                          : phase === 'BOT_THINKING'
                            ? 'bg-rose-950/70 border-rose-400/50 text-rose-200'
                            : 'bg-emerald-950/70 border-emerald-400/60 text-emerald-200'
                    }`}
                  >
                    {phase === 'SETUP'
                      ? 'SETUP: Place Active'
                      : phase === 'CHOOSE_ACTIVE'
                        ? 'PROMOTE BENCH CARD!'
                        : phase === 'BOT_THINKING'
                          ? `${duelist.name.split(' ')[0]}'s Turn...`
                          : 'Your Turn'}
                  </span>
                  {phase === 'PLAYING' && (
                    <span
                      className={`px-2 py-1 rounded border inline-flex items-center gap-1 ${
                        energyAttachedThisTurn === 0
                          ? 'bg-amber-950/60 border-amber-400/60 text-amber-200 font-bold'
                          : 'bg-[#101216] border-white/10 text-[#94A3B8]'
                      }`}
                    >
                      <PixelLightningBoltIcon className="w-3 h-3" />
                      Energy: {1 - energyAttachedThisTurn}/1 Left
                    </span>
                  )}
                  {turnDamageBoost > 0 && (
                    <span className="px-2 py-1 rounded bg-rose-950/80 border border-rose-400/60 text-rose-200 font-bold">
                      +{turnDamageBoost} ATK Boost
                    </span>
                  )}
                </div>

                {/* Live Combat Feed */}
                <p className="text-[11px] font-mono text-[#E2E8F0] leading-snug break-words max-w-md">
                  {battleLog[0]}
                </p>
              </div>

              {/* Active Targeting / Prompt Strip */}
              {interaction.kind !== 'idle' && (
                <div className="rounded-xl bg-[#142520] border-2 border-[#34D399]/75 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#A7F3D0]">
                    {interaction.kind === 'attach_energy'
                      ? `Select your Active or a Benched Creature to attach ${interaction.card.name}.`
                      : interaction.kind === 'heal_target'
                        ? `Select one of your Creatures to heal +${interaction.card.trainerEffect?.amount} HP.`
                        : interaction.kind === 'switch_own'
                          ? interaction.isRetreat
                            ? 'Retreating: Select a Benched Creature to send into Active.'
                            : 'Tactical Switch: Select a Benched Creature to swap into Active.'
                          : interaction.kind === 'gust_opp'
                            ? "Gale Summons: Click one of Opponent's Benched cards to pull into Active!"
                            : "Hunter's Horn: Pick a Creature from your Deck below."}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInteraction({ kind: 'idle' })}
                    className="px-2.5 py-1 rounded bg-[#0E1614] border border-white/20 text-xs font-mono text-[#E2E8F0] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* ==================== PLAYMAT TABLETOP ==================== */}
              <div
                className="rounded-2xl border border-[#D4A24C]/35 p-2.5 sm:p-3.5 space-y-3"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, #152328 0%, #0E151B 58%, #090C11 100%)',
                }}
              >
                {/* ---------- OPPONENT SIDE ---------- */}
                <div className="space-y-2">
                  {/* Opponent Hand + Stats Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-rose-300 font-bold">
                        {duelist.name}
                      </span>
                      <span className="text-[10px] font-mono text-[#94A3B8] tabular-nums">
                        Hand {npcHand.length} · Prizes {npcPrizes.length}/{PRIZE_CARD_COUNT}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {Array.from({ length: Math.min(npcHand.length, 7) }).map((_, i) => (
                        <TcgCardBack key={i} size="oppHand" />
                      ))}
                    </div>
                  </div>

                  {/* Opponent Board Grid: [Prizes 2x3] | [Bench + Active] | [Deck + Discard] */}
                  <div className="grid grid-cols-1 lg:grid-cols-[120px_1fr_160px] gap-2.5 items-center">
                    {/* Opponent Prize Cards */}
                    <div className="flex lg:flex-col items-center gap-1.5">
                      <span className="text-[9.5px] font-mono uppercase text-rose-300 font-bold tabular-nums">
                        Rival Prizes ({npcPrizes.length})
                      </span>
                      <div
                        className={`grid grid-cols-6 lg:grid-cols-2 gap-1 ${
                          prizeFlipAnim === 'npc' ? 'vfx-tcg-prize-flip' : ''
                        }`}
                      >
                        {Array.from({ length: PRIZE_CARD_COUNT }).map((_, i) =>
                          i < npcPrizes.length ? (
                            <TcgCardBack key={i} size="prize" />
                          ) : (
                            <div
                              key={i}
                              className="w-11 h-15 sm:w-12 sm:h-16 rounded-lg border border-dashed border-white/10 bg-black/25"
                            />
                          )
                        )}
                      </div>
                    </div>

                    {/* Opponent Bench + Active */}
                    <div className="flex flex-col items-center gap-2.5">
                      {/* Opponent Bench (5 Cards) */}
                      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                        {Array.from({ length: MAX_BENCH_SIZE }).map((_, slotIdx) => {
                          const b = npcBench[slotIdx];
                          if (!b) {
                            return (
                              <div
                                key={`npc-bench-empty-${slotIdx}`}
                                className="w-[92px] sm:w-[106px] min-h-[130px] sm:min-h-[148px] rounded-xl border border-dashed border-white/10 bg-black/20 flex items-center justify-center text-[9px] font-mono text-[#64748B]"
                              >
                                Rival Bench
                              </div>
                            );
                          }
                          const isGustTarget = interaction.kind === 'gust_opp';
                          return (
                            <TcgCardView
                              key={b.uid}
                              card={b.card}
                              size="bench"
                              currentHp={b.currentHp}
                              maxHp={b.maxHp}
                              attachedEnergy={expandAttachedEnergyPips(b.attachedEnergyCards)}
                              status={b.status}
                              targetable={isGustTarget}
                              onCardClick={
                                isGustTarget
                                  ? () => handleSelectOppBenchForGust(b.uid)
                                  : () =>
                                      setInspectedCard({
                                        card: b.card,
                                        attachedEnergy: expandAttachedEnergyPips(b.attachedEnergyCards),
                                        hp: b.currentHp,
                                      })
                              }
                              onInspect={() =>
                                setInspectedCard({
                                  card: b.card,
                                  attachedEnergy: expandAttachedEnergyPips(b.attachedEnergyCards),
                                  hp: b.currentHp,
                                })
                              }
                            />
                          );
                        })}
                      </div>

                      {/* Opponent Active Card */}
                      <div className="relative">
                        {phase === 'SETUP' ? (
                          <div className="flex flex-col items-center gap-1">
                            <TcgCardBack size="deck" label="Rival Active" />
                            <span className="text-[10px] font-mono text-[#94A3B8]">
                              Flips face-up on Begin
                            </span>
                          </div>
                        ) : npcActive ? (
                          <TcgCardView
                            card={npcActive.card}
                            size="active"
                            currentHp={npcActive.currentHp}
                            maxHp={npcActive.maxHp}
                            attachedEnergy={npcActivePips}
                            status={npcActive.status}
                            isAnimatedHit={npcHitAnim}
                            isAnimatedAttack={npcAttackAnim}
                            onCardClick={() =>
                              setInspectedCard({
                                card: npcActive.card,
                                attachedEnergy: npcActivePips,
                                hp: npcActive.currentHp,
                              })
                            }
                            onInspect={() =>
                              setInspectedCard({
                                card: npcActive.card,
                                attachedEnergy: npcActivePips,
                                hp: npcActive.currentHp,
                              })
                            }
                          />
                        ) : (
                          <div className="w-[184px] h-[258px] rounded-xl border-2 border-dashed border-white/15 flex items-center justify-center text-xs font-mono text-[#64748B]">
                            KO&apos;d
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Opponent Deck & Discard Pile */}
                    <div className="flex lg:flex-col items-center justify-center gap-2.5">
                      <div className="flex flex-col items-center gap-1">
                        <TcgCardBack size="deck" label="Deck" count={npcDeck.length} />
                      </div>
                      <button
                        type="button"
                        onClick={() => npcDiscard.length > 0 && setViewingDiscardSide('npc')}
                        className="flex flex-col items-center gap-1 cursor-pointer"
                      >
                        {npcDiscard.length > 0 ? (
                          <TcgCardView
                            card={npcDiscard[npcDiscard.length - 1]}
                            size="bench"
                          />
                        ) : (
                          <div className="w-[92px] h-[130px] rounded-xl border border-dashed border-white/12 bg-black/25 flex items-center justify-center text-[9px] font-mono text-[#64748B]">
                            Discard (0)
                          </div>
                        )}
                        <span className="text-[9.5px] font-mono text-[#CBD5E1] tabular-nums">
                          Rival Discard ({npcDiscard.length})
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* ---------- CENTER ARENA DIVIDER ---------- */}
                <div className="relative flex items-center justify-center py-1.5">
                  <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-transparent via-[#D4A24C]/55 to-transparent" />
                  <div className="relative max-w-[94%] px-3 py-1 rounded-full bg-[#11161E] border border-[#D4A24C]/60 flex items-center justify-center gap-2 text-[10px] font-mono uppercase tracking-wider text-[#F6E2B3] text-center leading-tight shadow">
                    <PixelSwordSlashIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {turn === 1 && phase === 'PLAYING'
                        ? 'Turn 1 · Attach Energy & Bench (No Turn 1 Attack)'
                        : 'Active Clash Arena'}
                    </span>
                  </div>
                </div>

                {/* ---------- PLAYER SIDE ---------- */}
                <div className="grid grid-cols-1 lg:grid-cols-[120px_1fr_160px] gap-2.5 items-center">
                  {/* Player 6 Prize Cards */}
                  <div className="flex lg:flex-col items-center gap-1.5">
                    <span className="text-[9.5px] font-mono uppercase text-[#34D399] font-bold tabular-nums">
                      Your Prizes ({playerPrizes.length})
                    </span>
                    <div
                      className={`grid grid-cols-6 lg:grid-cols-2 gap-1 ${
                        prizeFlipAnim === 'player' ? 'vfx-tcg-prize-flip' : ''
                      }`}
                    >
                      {Array.from({ length: PRIZE_CARD_COUNT }).map((_, i) =>
                        i < playerPrizes.length ? (
                          <TcgCardBack key={i} size="prize" highlighted />
                        ) : (
                          <div
                            key={i}
                            className="w-11 h-15 sm:w-12 sm:h-16 rounded-lg border border-dashed border-[#34D399]/30 bg-[#0A1F18]/40 flex items-center justify-center text-[8px] font-mono text-[#34D399]"
                          >
                            Taken
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  {/* Player Active + Bench */}
                  <div className="flex flex-col items-center gap-2.5">
                    {/* Player Active Card + Retreat / Setup CTA */}
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {playerActive ? (
                        <TcgCardView
                          card={playerActive.card}
                          displayName={resolveCardName(playerActive.card, hero)}
                          size="active"
                          currentHp={playerActive.currentHp}
                          maxHp={playerActive.maxHp}
                          attachedEnergy={playerActivePips}
                          status={playerActive.status}
                          damageBoost={turnDamageBoost}
                          canAttackTurn={phase === 'PLAYING' && turn > 1}
                          paralyzedOrAsleep={
                            playerActive.status === 'paralyze' || playerActive.status === 'sleep'
                          }
                          targetable={
                            interaction.kind === 'attach_energy' ||
                            interaction.kind === 'heal_target'
                          }
                          isAnimatedHit={playerHitAnim}
                          isAnimatedAttack={playerAttackAnim}
                          onAttackClick={handlePlayerAttack}
                          onCardClick={() => {
                            if (
                              interaction.kind === 'attach_energy' ||
                              interaction.kind === 'heal_target'
                            ) {
                              handleSelectOwnBoardPokemon(playerActive.uid, false);
                            } else {
                              setInspectedCard({
                                card: playerActive.card,
                                attachedEnergy: playerActivePips,
                                hp: playerActive.currentHp,
                              });
                            }
                          }}
                          onInspect={() =>
                            setInspectedCard({
                              card: playerActive.card,
                              attachedEnergy: playerActivePips,
                              hp: playerActive.currentHp,
                            })
                          }
                        />
                      ) : (
                        <div className="w-[184px] sm:w-[208px] min-h-[258px] rounded-xl border-2 border-dashed border-[#34D399]/60 bg-[#0D1E19]/60 flex flex-col items-center justify-center p-4 text-center gap-2">
                          <PixelXpSparkleIcon className="w-6 h-6" />
                          <p className="text-xs font-bold text-[#A7F3D0]">
                            {phase === 'CHOOSE_ACTIVE'
                              ? 'Click a Benched Card Below'
                              : 'Click a Creature Card in Hand'}
                          </p>
                          <p className="text-[10px] text-[#94A3B8]">
                            to set your Active Fighter
                          </p>
                        </div>
                      )}

                      {/* Side Action Controls next to Active */}
                      <div className="flex flex-col gap-2 min-w-[144px]">
                        {phase === 'SETUP' ? (
                          <>
                            <button
                              type="button"
                              disabled={!playerActive}
                              onClick={handleBeginFromSetup}
                              className="min-h-[44px] px-4 py-2 rounded-xl rpg-btn-sage disabled:opacity-45 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <PixelSwordSlashIcon className="w-4 h-4" />
                              <span>Begin Duel!</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleQuickAutoSetup}
                              className="min-h-[40px] px-3 py-2 rounded-xl bg-[#1B1D26] hover:bg-[#252936] border border-[#38BDF8]/50 text-xs font-semibold text-[#BAE6FD] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <PixelWandStaffIcon className="w-3.5 h-3.5" />
                              <span>Quick Auto-Setup</span>
                            </button>
                          </>
                        ) : (
                          <>
                            {playerActive && (
                              <button
                                type="button"
                                disabled={
                                  phase !== 'PLAYING' ||
                                  retreatsUsedThisTurn >= 1 ||
                                  playerBench.length === 0 ||
                                  playerActive.attachedEnergyCards.length <
                                    playerActive.card.retreatCost ||
                                  playerActive.status === 'paralyze' ||
                                  playerActive.status === 'sleep'
                                }
                                onClick={handleStartRetreat}
                                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#181B24] hover:bg-[#232836] disabled:opacity-40 border border-white/20 text-xs font-semibold text-[#E2E8F0] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <ArrowLeftRight className="w-3.5 h-3.5 text-[#7DD3FC]" />
                                <span className="inline-flex items-center gap-0.5">
                                  Retreat ({playerActive.card.retreatCost}
                                  <PixelXpSparkleIcon className="w-3 h-3" />)
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={phase !== 'PLAYING'}
                              onClick={handleEndTurnWithoutAttack}
                              className="min-h-[44px] px-4 py-2 rounded-xl rpg-btn-stone disabled:opacity-45 text-xs font-bold text-[#F6E2B3] cursor-pointer"
                            >
                              {phase === 'BOT_THINKING' ? 'Rival Acting...' : 'End Turn (Pass)'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Player Bench (5 Cards) */}
                    <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                      {Array.from({ length: MAX_BENCH_SIZE }).map((_, slotIdx) => {
                        const b = playerBench[slotIdx];
                        if (!b) {
                          return (
                            <div
                              key={`player-bench-empty-${slotIdx}`}
                              className="w-[92px] sm:w-[106px] min-h-[130px] sm:min-h-[148px] rounded-xl border border-dashed border-white/15 bg-black/25 flex items-center justify-center text-[9px] font-mono text-[#64748B]"
                            >
                              Bench {slotIdx + 1}
                            </div>
                          );
                        }
                        const isTarget =
                          phase === 'CHOOSE_ACTIVE' ||
                          interaction.kind === 'attach_energy' ||
                          interaction.kind === 'heal_target' ||
                          interaction.kind === 'switch_own';

                        return (
                          <TcgCardView
                            key={b.uid}
                            card={b.card}
                            displayName={resolveCardName(b.card, hero)}
                            size="bench"
                            currentHp={b.currentHp}
                            maxHp={b.maxHp}
                            attachedEnergy={expandAttachedEnergyPips(b.attachedEnergyCards)}
                            status={b.status}
                            targetable={isTarget}
                            onCardClick={() => {
                              if (isTarget) {
                                handleSelectOwnBoardPokemon(b.uid, true);
                              } else {
                                setInspectedCard({
                                  card: b.card,
                                  attachedEnergy: expandAttachedEnergyPips(b.attachedEnergyCards),
                                  hp: b.currentHp,
                                });
                              }
                            }}
                            onInspect={() =>
                              setInspectedCard({
                                card: b.card,
                                attachedEnergy: expandAttachedEnergyPips(b.attachedEnergyCards),
                                hp: b.currentHp,
                              })
                            }
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Player Deck & Discard Pile */}
                  <div className="flex lg:flex-col items-center justify-center gap-2.5">
                    <TcgCardBack size="deck" label="Deck" count={playerDeck.length} />
                    <button
                      type="button"
                      onClick={() => playerDiscard.length > 0 && setViewingDiscardSide('player')}
                      className="flex flex-col items-center gap-1 cursor-pointer"
                    >
                      {playerDiscard.length > 0 ? (
                        <TcgCardView
                          card={playerDiscard[playerDiscard.length - 1]}
                          size="bench"
                        />
                      ) : (
                        <div className="w-[92px] h-[130px] rounded-xl border border-dashed border-white/15 bg-black/25 flex items-center justify-center text-[9px] font-mono text-[#64748B]">
                          Discard (0)
                        </div>
                      )}
                      <span className="text-[9.5px] font-mono text-[#CBD5E1] tabular-nums">
                        Your Discard ({playerDiscard.length})
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* ---------- PLAYER HAND (COLLECTIBLE CARDS ROW) ---------- */}
              <div className="bg-[#171418] border border-white/12 rounded-2xl p-2.5 sm:p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#94A3B8]">
                  <span>
                    Your Hand ({playerHand.length} Cards) · Click Creature to Bench, Energy to Attach, or Trainer to Play
                  </span>
                  <span className="text-[#FDE047]">
                    Deck Left: {playerDeck.length}/{DUELIST_DECK_SIZE}
                  </span>
                </div>

                <div className="flex items-stretch gap-2 overflow-x-auto pb-1.5 pt-1 px-0.5">
                  {playerHand.map((item) => {
                    const c = item.card;
                    const isSelected =
                      interaction.kind !== 'idle' &&
                      'handUid' in interaction &&
                      interaction.handUid === item.uid;
                    const canPlayThis =
                      phase === 'SETUP'
                        ? c.cardKind === 'creature'
                        : phase === 'PLAYING' &&
                          (c.cardKind === 'trainer' ||
                            (c.cardKind === 'creature' &&
                              (!playerActive || playerBench.length < MAX_BENCH_SIZE)) ||
                            (c.cardKind === 'energy' && energyAttachedThisTurn === 0));

                    return (
                      <div key={item.uid} className="shrink-0">
                        <TcgCardView
                          card={c}
                          displayName={resolveCardName(c, hero)}
                          size="hand"
                          playable={canPlayThis}
                          selected={isSelected}
                          onCardClick={() => handleHandCardClick(item)}
                          onInspect={() => setInspectedCard({ card: c })}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== VICTORY / DEFEAT ==================== */}
          {(phase === 'VICTORY' || phase === 'DEFEAT') && (
            <div className="relative overflow-hidden bg-[#1C1819] border border-[#D4A24C]/45 rounded-2xl p-5 text-center space-y-4">
              {phase === 'VICTORY' && (
                <div
                  aria-hidden="true"
                  className="animate-tribute-victory-rays pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full opacity-20"
                  style={{
                    background:
                      'conic-gradient(from 0deg, transparent 0deg, #FBBF24 20deg, transparent 45deg, #38BDF8 90deg, transparent 130deg, #FBBF24 200deg, transparent 250deg)',
                  }}
                />
              )}

              <div className="relative w-14 h-14 mx-auto rounded-2xl bg-[#110E0F] border border-[#D4A24C]/55 flex items-center justify-center">
                {phase === 'VICTORY' ? (
                  <PixelTrophyIcon className="w-7 h-7" />
                ) : (
                  <PixelSwordSlashIcon className="w-7 h-7" />
                )}
              </div>

              <div className="relative space-y-1">
                <h3 className="text-lg font-display font-bold text-[#F6E2B3]">
                  {phase === 'VICTORY'
                    ? `Soulbound Chronicles Victory over ${duelist.name}!`
                    : `Defeated by ${duelist.name}`}
                </h3>
                <p className="text-xs font-mono text-[#38BDF8]">{victoryReason}</p>
                <p className="text-xs sm:text-sm text-[#D6CEC8]">
                  {phase === 'VICTORY'
                    ? `“${duelist.victoryLine}”`
                    : 'Tune your 42-card Elemental balance, add stronger Creatures & Trainers, and challenge again!'}
                </p>
              </div>

              {phase === 'VICTORY' && (
                <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-2xl mx-auto">
                  <div className="rounded-xl bg-[#131112] border border-[#FBBF24]/35 p-3 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {duelist.cosmeticReward.kind === 'crown' ? (
                        <VfxAuraPreview auraId={duelist.cosmeticReward.id} size={36} />
                      ) : (
                        <PixelSprite sprite={duelist.cosmeticReward.previewSprite} size={36} />
                      )}
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase text-[#FBBF24]">
                          {newlyUnlockedCosmetic ? 'New Cosmetic Unlocked!' : 'Cosmetic Reward'}
                        </p>
                        <p className="text-xs font-bold text-[#F5F1ED] leading-snug break-words">
                          {duelist.cosmeticReward.name}
                        </p>
                      </div>
                    </div>
                    {onEquipUnlockedCosmetic && (
                      <button
                        type="button"
                        disabled={equippedReward}
                        onClick={() => {
                          onEquipUnlockedCosmetic(
                            duelist.cosmeticReward.kind,
                            duelist.cosmeticReward.id
                          );
                          setEquippedReward(true);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#D4A24C] hover:bg-[#E5B865] disabled:opacity-60 text-[#0B0E14] text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <PixelCrownIcon className="w-3 h-3" />
                        <span>{equippedReward ? 'Equipped' : 'Equip'}</span>
                      </button>
                    )}
                  </div>

                  <div className="rounded-xl bg-[#131112] border border-[#38BDF8]/35 p-3 space-y-0.5">
                    <p className="text-[10px] font-mono uppercase text-[#38BDF8]">
                      Active Buff &amp; Spoils
                    </p>
                    <p className="text-xs font-bold text-[#F5F1ED]">
                      {duelist.buffReward.title} (+{duelist.buffReward.pct}%{' '}
                      {formatBuffStatLabel(duelist.buffReward.stat)} ·{' '}
                      {Math.round(duelist.buffReward.durationSec / 60)}m)
                    </p>
                    <p className="text-[11px] font-mono text-[#D4A24C]">
                      +{duelist.goldReward} Gold · +{duelist.soulsReward} Souls
                    </p>
                  </div>
                </div>
              )}

              <div className="relative flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={startSetupPhase}
                  className="min-h-[42px] px-4 py-2 rounded-lg rpg-btn-sage text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenDeckBuilder}
                  className="min-h-[42px] px-4 py-2 rounded-lg rpg-btn-stone text-xs font-semibold text-[#F6E2B3] cursor-pointer"
                >
                  Edit 42-Card Deck
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#110F10] hover:bg-[#1E1A1C] border border-white/15 text-xs font-medium text-[#D6CEC8] cursor-pointer"
                >
                  Return to World
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ==================== DECK CREATURE SEARCH MODAL (HUNTER'S HORN) ==================== */}
        {interaction.kind === 'search_deck_creature' && (
          <div
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setInteraction({ kind: 'idle' })}
          >
            <div
              className="w-full max-w-3xl max-h-[82dvh] bg-[#161317] border-2 border-[#D4A24C] rounded-2xl p-4 flex flex-col gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#F6E2B3]">
                    Hunter&apos;s Horn — Search Deck for a Creature
                  </h3>
                  <p className="text-xs text-[#94A3B8]">
                    Select 1 Creature card to add directly to your Hand ({deckCreaturesInDeck.length} left in Deck).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInteraction({ kind: 'idle' })}
                  className="w-8 h-8 rounded-full rpg-close-circle flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-1">
                {deckCreaturesInDeck.map(({ card, idx }) => (
                  <TcgCardView
                    key={`${card.id}-${idx}`}
                    card={card}
                    displayName={resolveCardName(card, hero)}
                    size="hand"
                    playable
                    onCardClick={() => handlePickCreatureFromDeck(idx)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== DISCARD PILE VIEWER MODAL ==================== */}
        {viewingDiscardSide && (
          <div
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setViewingDiscardSide(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[82dvh] bg-[#161317] border-2 border-white/20 rounded-2xl p-4 flex flex-col gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PixelLayersDeckIcon className="w-4 h-4" />
                  <h3 className="text-sm font-bold text-[#F5F1ED]">
                    {viewingDiscardSide === 'player'
                      ? `Your Discard Pile (${playerDiscard.length})`
                      : `${duelist.name}'s Discard Pile (${npcDiscard.length})`}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingDiscardSide(null)}
                  className="w-8 h-8 rounded-full rpg-close-circle flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-1">
                {(viewingDiscardSide === 'player' ? playerDiscard : npcDiscard).map((c, idx) => (
                  <TcgCardView
                    key={`${c.id}-${idx}`}
                    card={c}
                    displayName={resolveCardName(c, hero)}
                    size="hand"
                    onCardClick={() => setInspectedCard({ card: c })}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== CARD INSPECTOR LIGHTBOX ==================== */}
        {inspectedCard && (
          <div
            className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setInspectedCard(null)}
          >
            <div className="flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
              <TcgCardView
                card={inspectedCard.card}
                displayName={resolveCardName(inspectedCard.card, hero)}
                size="inspect"
                currentHp={inspectedCard.hp}
                attachedEnergy={inspectedCard.attachedEnergy}
              />
              <button
                type="button"
                onClick={() => setInspectedCard(null)}
                className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[#1F1B1D] hover:bg-[#2C2629] border border-white/20 text-xs font-semibold text-[#F5F1ED] cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
