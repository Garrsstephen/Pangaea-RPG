import type { Direction4 } from '../data/artSpecData';
import type {
  ActiveStatModifier,
  ActiveStatusEffect,
  CombatWeatherId,
} from '../data/combatData';
import type { ArchetypeId, ElementType } from '../data/classData';
import type { BiomeId } from '../data/worldData';
import type {
  ClassAscensionId,
  CombatLogEntry,
  CrownAccessoryId,
  HeroBuildState,
  RoamingEntity,
} from './game';

export type MultiplayerMode = 'solo' | 'host' | 'guest';

export type MultiplayerStatus =
  | 'idle'
  | 'connecting'
  | 'waiting'
  | 'connected'
  | 'disconnected'
  | 'error';

export type CoopPlayerRole = 'p1' | 'p2' | 'p3';

export interface RemotePlayerPresence {
  peerId?: string;
  role: CoopPlayerRole;
  name: string;
  archetype: ArchetypeId;
  ascensionId?: ClassAscensionId | null;
  level: number;
  tier: number;
  spriteKey: string;
  crownAccessory?: CrownAccessoryId;
  mapId: string;
  townId: string | null;
  x: number;
  y: number;
  fx: number;
  fy: number;
  dir: Direction4;
  hp?: number;
  maxHp?: number;
  isDead?: boolean;
  inCombatEntityId?: string | null;
}

export type SyncedSummonAnimState =
  | 'idle'
  | 'move'
  | 'attack'
  | 'cast'
  | 'guard'
  | 'hit'
  | 'spawn'
  | 'despawn';

export interface SyncedPeerSummon {
  ownerPeerId: string;
  ownerRole: CoopPlayerRole;
  summonId: string;
  specId: string;
  name: string;
  sprite: string;
  element: ElementType;
  role: 'guardian' | 'striker' | 'mystic' | 'assault';
  hp: number;
  maxHp: number;
  guardSharePct: number;
  powerMultiplier: number;
  /** Combat arena formation coordinates (leftPct / bottomPx) or overworld continuous float coords */
  x: number;
  y: number;
  facing: 'left' | 'right';
  animState: SyncedSummonAnimState;
  targetId: string | null;
  updatedAt: number;
  scope: 'combat' | 'overworld';
  battleId?: string | null;
  mapId?: string;
  townId?: string | null;
}

export interface CoopSummonSyncPayload {
  seq: number;
  ownerPeerId: string;
  ownerRole: CoopPlayerRole;
  scope: 'combat' | 'overworld';
  battleId?: string | null;
  event: 'spawn' | 'update' | 'despawn' | 'snapshot';
  summons: SyncedPeerSummon[];
  removedSummonIds?: string[];
}

export interface CoopEnemyAggroState {
  targetRole: CoopPlayerRole | 'idle';
  targetPeerId: string | null;
  threatByRole: {
    p1: number;
    p2: number;
    p3?: number;
  };
  leashed: boolean;
}

export interface PlayerDeathAggroResetPayload {
  battleId?: string | null;
  deadRole: CoopPlayerRole;
  deadPeerId: string;
  deadPlayerName: string;
  newTargetRole: CoopPlayerRole | 'idle';
  newTargetPeerId: string | null;
  leashed: boolean;
  purgedEntityIds: string[];
  ts: number;
}

export interface CoopCombatPopup {
  id: number;
  target: 'hero' | 'partner' | 'partner2' | 'enemy';
  targetPeerId?: string;
  text: string;
  color: string;
  kind?: 'damage' | 'crit' | 'synergy' | 'status' | 'heal' | 'ward' | 'info';
}

export interface CoopCombatFxEvent {
  id: number;
  target: 'hero' | 'partner' | 'partner2' | 'enemy';
  targetPeerId?: string;
  kind: 'physical' | 'magic' | 'status' | 'kelp';
  color: string;
  element?: string;
}

export interface CoopCombatUnitSnapshot {
  peerId?: string;
  name: string;
  archetype: ArchetypeId;
  ascensionId?: ClassAscensionId | null;
  level: number;
  tier: number;
  spriteKey: string;
  crownAccessory?: CrownAccessoryId;
  hp: number;
  maxHp: number;
  isDead?: boolean;
  resource: number;
  maxResource: number;
  ward: number;
  maxWard: number;
  statuses: ActiveStatusEffect[];
  statMods: ActiveStatModifier[];
  guardTurns: number;
  evadeTurns: number;
  isStunned: boolean;
  mistFormActive?: boolean;
  mistFormTurnsHeld?: number;
}

export interface CoopCombatPlayerAction {
  actionId: string;
  kind:
    | 'strike'
    | 'skill'
    | 'defend'
    | 'mist_enter'
    | 'mist_stay'
    | 'mist_leave'
    | 'meditate'
    | 'class_payoff'
    | 'necro_sacrifice'
    | 'potion'
    | 'mana_potion'
    | 'cleansing_potion'
    | 'recover'
    | 'flee';
  skillId?: string;
  senderRole?: CoopPlayerRole;
  senderPeerId?: string;
}

export interface CoopCombatStateSyncPayload {
  battleId: string;
  entity: RoamingEntity;
  enemyHp: number;
  enemyMaxHp: number;
  enemyWard: number;
  enemyMaxWard: number;
  enemyStatuses: ActiveStatusEffect[];
  enemyStatMods: ActiveStatModifier[];
  turnNumber: number;
  turnActor: 'hero' | 'partner' | 'partner2' | 'pet' | 'summons' | 'enemy';
  isBusy: boolean;
  p1: CoopCombatUnitSnapshot;
  p2: CoopCombatUnitSnapshot | null;
  p3?: CoopCombatUnitSnapshot | null;
  p1Summons?: SyncedPeerSummon[];
  p2Summons?: SyncedPeerSummon[];
  p3Summons?: SyncedPeerSummon[];
  enemyAggro?: CoopEnemyAggroState;
  combatLog: CombatLogEntry[];
  popups: CoopCombatPopup[];
  fx: CoopCombatFxEvent[];
  damageDealt: number;
  combatEnded: 'victory' | 'defeat' | null;
}

export interface CoopCombatEndPayload {
  battleId: string;
  outcome: 'victory' | 'defeat' | 'flee';
  entityId: string;
  enemyId: string;
  enemyName: string;
  wasBoss: boolean;
  xpShare: number;
  goldShare: number;
  soulsShare: number;
  biomeId: BiomeId;
  enemyTier: number;
}

export interface CombatInviteInfo {
  battleId: string;
  fromName: string;
  fromRole: CoopPlayerRole;
  fromPeerId?: string;
  entity: RoamingEntity;
}

export type PeerWireMessage =
  | {
      type: 'ping';
      ts: number;
    }
  | {
      type: 'pong';
      ts: number;
    }
  | {
      type: 'role_assign';
      role: 'p2' | 'p3';
      targetPeerId: string;
      hostPeerId: string;
    }
  | {
      type: 'room_full';
      reason: string;
    }
  | {
      type: 'hello';
      role: CoopPlayerRole;
      presence: RemotePlayerPresence;
      heroSnapshot: HeroBuildState;
      inGame?: boolean;
    }
  | {
      type: 'player_pos';
      seq: number;
      presence: RemotePlayerPresence;
    }
  | {
      type: 'world_snap';
      seq: number;
      hostPresence: RemotePlayerPresence;
      timeOfDay: 'day' | 'night';
      weatherId: CombatWeatherId;
      entities?: RoamingEntity[];
      entitiesPartial?: boolean;
      openedChestIds: string[];
      inBattleEntityIds: string[];
    }
  | {
      type: 'guest_pos';
      seq: number;
      presence: RemotePlayerPresence;
      heroSnapshot?: HeroBuildState;
    }
  | {
      type: 'chest_open';
      chestId: string;
      label: string;
      biomeId: BiomeId;
    }
  | {
      type: 'chest_claimed';
      chestId: string;
      label: string;
      biomeId: BiomeId;
      gold: number;
      souls: number;
    }
  | {
      type: 'combat_lock';
      entityId: string;
      locked: boolean;
      byRole: CoopPlayerRole;
    }
  | {
      type: 'combat_invite';
      invite: CombatInviteInfo;
      starterHero: HeroBuildState;
      currentEnemyHp?: number;
      currentEnemyStatuses?: ActiveStatusEffect[];
    }
  | {
      type: 'combat_invite_reply';
      battleId: string;
      accepted: boolean;
      responderRole: CoopPlayerRole;
      responderPeerId?: string;
      responderHero?: HeroBuildState;
      currentEnemyHp?: number;
      currentEnemyStatuses?: ActiveStatusEffect[];
    }
  | {
      type: 'combat_coop_start';
      battleId: string;
      entity: RoamingEntity;
      scaledEnemyMaxHp: number;
      initialEnemyHp: number;
      hostHero: HeroBuildState;
      hostPeerId?: string;
      guestHero?: HeroBuildState | null;
      guestPeerId?: string | null;
      guests?: Array<{ role: 'p2' | 'p3'; peerId: string; hero: HeroBuildState }>;
    }
  | {
      type: 'combat_state_sync';
      payload: CoopCombatStateSyncPayload;
    }
  | {
      type: 'combat_guest_action';
      battleId: string;
      senderRole?: 'p2' | 'p3';
      senderPeerId?: string;
      action: CoopCombatPlayerAction;
    }
  | {
      type: 'combat_end';
      payload: CoopCombatEndPayload;
    }
  | {
      type: 'combat_player_left';
      battleId: string;
      leaverRole: CoopPlayerRole;
      leaverPeerId?: string;
      reason: 'fled' | 'disconnected';
    }
  | {
      type: 'summon_sync';
      payload: CoopSummonSyncPayload;
    }
  | {
      type: 'player_death_aggro_reset';
      payload: PlayerDeathAggroResetPayload;
    };
