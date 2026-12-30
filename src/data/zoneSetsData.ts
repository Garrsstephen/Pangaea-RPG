import { CAMPAIGN_ZONES, CAMPAIGN_ZONES_BY_ID, type CampaignZoneDef } from './campaignZonesData';
import type { BiomeId } from './worldData';
import type { HeroBuildState, LootItemInstance, LootItemTemplate } from '../types/game';

export type ZoneSetFocusId = 'vanguard' | 'conduit' | 'tempo' | 'bulwark' | 'affliction';

export interface ZoneSetBonusStats {
  atkPct?: number;
  magPct?: number;
  defPct?: number;
  spdPct?: number;
  maxHpPct?: number;
  maxWardPct?: number;
  critAdd?: number;
  spellCritPct?: number;
  evasionPct?: number;
  singleTargetDmgPct?: number;
  aoeDmgPct?: number;
  multiHitDmgPct?: number;
  statusPotencyPct?: number;
  bossDmgPct?: number;
  damageReductionPct?: number;
  wardRetentionPct?: number;
}

export interface ZoneSetDef {
  id: string;
  zoneId: string;
  zoneName: string;
  setName: string;
  actNumber: number;
  biome: BiomeId;
  focus: ZoneSetFocusId;
  accentHex: string;
  bonus2pcLabel: string;
  bonus3pcLabel: string;
  bonus2pc: ZoneSetBonusStats;
  bonus3pc: ZoneSetBonusStats;
}

const ZONE_SET_TITLE_SUFFIX: Record<ZoneSetFocusId, string> = {
  vanguard: 'Vanguard Regalia',
  conduit: 'Astral Vestments',
  tempo: 'Outrider Garb',
  bulwark: 'Bastion Plate',
  affliction: 'Oathbreaker Relics',
};

const BIOME_ACCENT_HEX: Record<BiomeId, string> = {
  europe: '#34D399',
  uk: '#38BDF8',
  scandinavia: '#60A5FA',
  eastern_europe: '#FB7185',
  southern_europe: '#F59E0B',
  mediterranean: '#FBBF24',
  africa: '#F97316',
  ancient_greece: '#7DD3FC',
  asia: '#4ADE80',
  japan: '#F472B6',
  greenland: '#BAE6FD',
  iceland: '#93C5FD',
  north_america: '#FB923C',
  south_america: '#2DD4BF',
  australia: '#FACC15',
};

const FOCUS_CYCLE: ZoneSetFocusId[] = ['vanguard', 'conduit', 'tempo', 'bulwark', 'affliction'];

function buildZoneSetBonuses(zone: CampaignZoneDef, focus: ZoneSetFocusId): {
  bonus2pcLabel: string;
  bonus3pcLabel: string;
  bonus2pc: ZoneSetBonusStats;
  bonus3pc: ZoneSetBonusStats;
} {
  // Gentle Act progression floor (+0% Acts 1-4, +1% Acts 5-10, +2% Acts 11+) so endgame zones feel distinct without breaking stat caps
  const tierBump = zone.act >= 11 ? 2 : zone.act >= 5 ? 1 : 0;

  switch (focus) {
    case 'vanguard': {
      const atk = 6 + tierBump;
      const def = 5 + tierBump;
      const st = 10 + tierBump * 2;
      const crit = 4 + (tierBump > 0 ? 1 : 0);
      return {
        bonus2pc: { atkPct: atk, defPct: def },
        bonus3pc: { singleTargetDmgPct: st, critAdd: crit },
        bonus2pcLabel: `+${atk}% ATK · +${def}% DEF`,
        bonus3pcLabel: `+${st}% Single-Target DMG · +${crit}% Crit`,
      };
    }
    case 'conduit': {
      const mag = 6 + tierBump;
      const ward = 7 + tierBump;
      const aoe = 10 + tierBump * 2;
      const scrit = 5 + tierBump;
      return {
        bonus2pc: { magPct: mag, maxWardPct: ward },
        bonus3pc: { aoeDmgPct: aoe, spellCritPct: scrit },
        bonus2pcLabel: `+${mag}% MAG · +${ward}% Max Ward`,
        bonus3pcLabel: `+${aoe}% AoE DMG · +${scrit}% Spell Crit`,
      };
    }
    case 'tempo': {
      const spd = 6 + tierBump;
      const crit = 4 + (tierBump > 0 ? 1 : 0);
      const multi = 10 + tierBump * 2;
      const eva = 5 + tierBump;
      return {
        bonus2pc: { spdPct: spd, critAdd: crit },
        bonus3pc: { multiHitDmgPct: multi, evasionPct: eva },
        bonus2pcLabel: `+${spd}% SPD · +${crit}% Crit`,
        bonus3pcLabel: `+${multi}% Multi-Hit DMG · +${eva}% Evasion`,
      };
    }
    case 'bulwark': {
      const hp = 8 + tierBump * 2;
      const def = 7 + tierBump;
      const dr = 5 + tierBump;
      const ret = 12 + tierBump * 2;
      return {
        bonus2pc: { maxHpPct: hp, defPct: def },
        bonus3pc: { damageReductionPct: dr, wardRetentionPct: ret },
        bonus2pcLabel: `+${hp}% Max HP · +${def}% DEF`,
        bonus3pcLabel: `-${dr}% Incoming DMG · +${ret}% Ward Retention`,
      };
    }
    case 'affliction':
    default: {
      const hybrid = 5 + tierBump;
      const pot = 12 + tierBump * 2;
      const boss = 8 + tierBump * 2;
      return {
        bonus2pc: { atkPct: hybrid, magPct: hybrid },
        bonus3pc: { statusPotencyPct: pot, bossDmgPct: boss },
        bonus2pcLabel: `+${hybrid}% ATK & MAG`,
        bonus3pcLabel: `+${pot}% Status Potency · +${boss}% Boss DMG`,
      };
    }
  }
}

export const ZONE_SETS: ZoneSetDef[] = CAMPAIGN_ZONES.map((zone, idx) => {
  const focus = FOCUS_CYCLE[idx % FOCUS_CYCLE.length];
  const shortZoneName = zone.name.replace(/\s*\([^)]*\)/g, '').trim();
  const built = buildZoneSetBonuses(zone, focus);
  return {
    id: `zone_set_${zone.id}`,
    zoneId: zone.id,
    zoneName: zone.name,
    setName: `${shortZoneName} ${ZONE_SET_TITLE_SUFFIX[focus]}`,
    actNumber: zone.act,
    biome: zone.biomeId,
    focus,
    accentHex: BIOME_ACCENT_HEX[zone.biomeId] ?? '#D4A24C',
    ...built,
  };
});

export const ZONE_SETS_BY_ZONE_ID: Record<string, ZoneSetDef> = Object.fromEntries(
  ZONE_SETS.map((s) => [s.zoneId, s])
);

const ENEMY_TO_ZONE_ID: Record<string, string> = {};
const ZONES_BY_BIOME: Partial<Record<BiomeId, CampaignZoneDef[]>> = {};

for (const zone of CAMPAIGN_ZONES) {
  for (const eid of zone.bossEnemyIds ?? []) {
    if (!ENEMY_TO_ZONE_ID[eid]) {
      ENEMY_TO_ZONE_ID[eid] = zone.id;
    }
  }
  for (const eid of zone.nightBossEnemyIds ?? []) {
    if (!ENEMY_TO_ZONE_ID[eid]) {
      ENEMY_TO_ZONE_ID[eid] = zone.id;
    }
  }
  const list = ZONES_BY_BIOME[zone.biomeId] ?? [];
  list.push(zone);
  ZONES_BY_BIOME[zone.biomeId] = list;
}

export function getDefaultZoneIdForBiome(biome: BiomeId, heroTier = 1): string {
  const zones = ZONES_BY_BIOME[biome];
  if (zones && zones.length > 0) {
    const idx = Math.max(0, heroTier - 1) % zones.length;
    return zones[idx].id;
  }
  return CAMPAIGN_ZONES[0]?.id ?? 'zone_act1_breton';
}

export function resolveItemZoneId(
  instance: Pick<LootItemInstance, 'instanceId' | 'dropZoneId' | 'dropBiome'>,
  template?: Pick<LootItemTemplate, 'biome' | 'minTier' | 'sourceEnemyIds' | 'bossDropOnly'>,
  itemDropZones?: Record<string, string>
): string {
  const explicit = instance.dropZoneId ?? itemDropZones?.[instance.instanceId];
  if (explicit && ZONE_SETS_BY_ZONE_ID[explicit]) {
    return explicit;
  }
  if (template?.bossDropOnly?.bossId && ENEMY_TO_ZONE_ID[template.bossDropOnly.bossId]) {
    return ENEMY_TO_ZONE_ID[template.bossDropOnly.bossId];
  }
  for (const eid of template?.sourceEnemyIds ?? []) {
    if (ENEMY_TO_ZONE_ID[eid]) return ENEMY_TO_ZONE_ID[eid];
  }
  const biome = instance.dropBiome ?? template?.biome ?? 'europe';
  return getDefaultZoneIdForBiome(biome, template?.minTier ?? 1);
}

export function getItemZoneSet(
  instance: Pick<LootItemInstance, 'instanceId' | 'dropZoneId' | 'dropBiome'>,
  template?: Pick<LootItemTemplate, 'biome' | 'minTier' | 'sourceEnemyIds' | 'bossDropOnly'>,
  itemDropZones?: Record<string, string>
): ZoneSetDef {
  const zoneId = resolveItemZoneId(instance, template, itemDropZones);
  return ZONE_SETS_BY_ZONE_ID[zoneId] ?? ZONE_SETS[0];
}

export interface ActiveZoneSetStatus {
  set: ZoneSetDef;
  equippedCount: number;
  has2pc: boolean;
  has3pc: boolean;
}

export interface AggregatedZoneSetBonuses {
  sets: ActiveZoneSetStatus[];
  atkPct: number;
  magPct: number;
  defPct: number;
  spdPct: number;
  maxHpPct: number;
  maxWardPct: number;
  critAdd: number;
  spellCritPct: number;
  evasionPct: number;
  singleTargetDmgPct: number;
  aoeDmgPct: number;
  multiHitDmgPct: number;
  statusPotencyPct: number;
  bossDmgPct: number;
  damageReductionPct: number;
  wardRetentionPct: number;
}

function accumulateZoneStats(acc: AggregatedZoneSetBonuses, s: ZoneSetBonusStats) {
  acc.atkPct += s.atkPct ?? 0;
  acc.magPct += s.magPct ?? 0;
  acc.defPct += s.defPct ?? 0;
  acc.spdPct += s.spdPct ?? 0;
  acc.maxHpPct += s.maxHpPct ?? 0;
  acc.maxWardPct += s.maxWardPct ?? 0;
  acc.critAdd += s.critAdd ?? 0;
  acc.spellCritPct += s.spellCritPct ?? 0;
  acc.evasionPct += s.evasionPct ?? 0;
  acc.singleTargetDmgPct += s.singleTargetDmgPct ?? 0;
  acc.aoeDmgPct += s.aoeDmgPct ?? 0;
  acc.multiHitDmgPct += s.multiHitDmgPct ?? 0;
  acc.statusPotencyPct += s.statusPotencyPct ?? 0;
  acc.bossDmgPct += s.bossDmgPct ?? 0;
  acc.damageReductionPct += s.damageReductionPct ?? 0;
  acc.wardRetentionPct += s.wardRetentionPct ?? 0;
}

export function computeEquippedZoneSets(
  hero: Pick<HeroBuildState, 'equippedSlots' | 'lootInventory'>,
  templateResolver: (inst: LootItemInstance) => LootItemTemplate | undefined,
  itemDropZones?: Record<string, string>
): AggregatedZoneSetBonuses {
  const counts = new Map<string, number>();
  const invMap = new Map((hero.lootInventory ?? []).map((i) => [i.instanceId, i]));

  for (const instanceId of Object.values(hero.equippedSlots ?? {})) {
    if (!instanceId) continue;
    const inst = invMap.get(instanceId);
    if (!inst) continue;
    const tpl = templateResolver(inst);
    const zoneSet = getItemZoneSet(inst, tpl, itemDropZones);
    counts.set(zoneSet.zoneId, (counts.get(zoneSet.zoneId) ?? 0) + 1);
  }

  const out: AggregatedZoneSetBonuses = {
    sets: [],
    atkPct: 0,
    magPct: 0,
    defPct: 0,
    spdPct: 0,
    maxHpPct: 0,
    maxWardPct: 0,
    critAdd: 0,
    spellCritPct: 0,
    evasionPct: 0,
    singleTargetDmgPct: 0,
    aoeDmgPct: 0,
    multiHitDmgPct: 0,
    statusPotencyPct: 0,
    bossDmgPct: 0,
    damageReductionPct: 0,
    wardRetentionPct: 0,
  };

  for (const [zoneId, count] of counts.entries()) {
    const set = ZONE_SETS_BY_ZONE_ID[zoneId];
    if (!set || count <= 0) continue;
    const has2pc = count >= 2;
    const has3pc = count >= 3;
    out.sets.push({ set, equippedCount: count, has2pc, has3pc });
    if (has2pc) accumulateZoneStats(out, set.bonus2pc);
    if (has3pc) accumulateZoneStats(out, set.bonus3pc);
  }

  out.sets.sort((a, b) => b.equippedCount - a.equippedCount || a.set.actNumber - b.set.actNumber);
  return out;
}

export function getZoneSetDisplayLabel(zoneId: string): string {
  const zone = CAMPAIGN_ZONES_BY_ID[zoneId];
  const set = ZONE_SETS_BY_ZONE_ID[zoneId];
  return set?.setName ?? zone?.name ?? 'Pangaea Relics';
}
