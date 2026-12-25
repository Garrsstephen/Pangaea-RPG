import { HeroBuildState, HeroSpriteSkinId } from '../types/game';
import { SpriteKey } from '../utils/pixelSprites';
import {
  BIOMES,
  BiomeId,
  GREECE_NODES,
  TownNpcRole,
  WORLD_NODES,
  applyXpGain,
  getTierForLevel,
  scaleWorldCoord,
} from './worldData';
import { SAFE_TOWNS } from './explorationGauntletData';

export type QuestIndicatorState =
  | 'available'
  | 'in_progress'
  | 'ready_to_turn_in'
  | 'completed'
  | 'locked';

export const REGION_LORE_FLAVOR: Record<BiomeId, string> = {
  uk: 'Ancient stone circles hum beneath Albion’s salt-misted cliffs, where Iceni warbands and Celtic spirits still guard the old chalk roads.',
  scandinavia: 'Rime-crusted fjords echo with bronze war-horns and draugr footsteps beneath the pale fire of the northern sky.',
  europe: 'Oak-crowned menhirs and sunken Roman roads cross the heartland, holding oaths sworn before empires rose or fell.',
  southern_europe: 'Marble forums and sunlit olive groves sit atop subterranean catacombs where legionary shades still stand watch.',
  eastern_europe: 'Iron-pine taiga and mist-choked Carpathian crags shelter forgotten boyar strongholds and nocturnal covens.',
  greenland: 'Glacial monoliths crack like thunder under auroral sheets, hiding star-forged ruins older than human memory.',
  north_america: 'Great terraced earthen mounds and star-aligned prairies carry the whispering thunder of primordial guardian spirits.',
  south_america: 'Emerald canopy and gold-veined Andean terraces conceal sun-temples humming with obsidian resonance.',
  mediterranean: 'Sunken colonnades and sun-baked Nile sanctuaries preserve the hymns of pharaohs, seers, and river deities.',
  africa: 'Red savanna monoliths and golden caravan routes bind kingdoms forged in lion-heart courage and ancestral song.',
  asia: 'Cloud-wrapped passes and terraced monasteries trace the Silk Road, where iron discipline meets celestial alchemy.',
  japan: 'Crimson torii gates stand between misted cedar slopes and volcanic peaks haunted by yokai and oathbound ronin.',
  australia: 'Ochre ridges and ancient star-carved songlines pulse across the Outback, whispering dreams from the first dawn.',
  iceland: 'Black basalt spires and frozen geothermal rifts mark the threshold where mortal Pangaea meets the Pale Bastion.',
  ancient_greece: 'Sunken Atlantean archipelagos rise from cobalt tides, where bronze automatons and Olympian trials test living legends.',
};

export const VAN_HELSING_NODE = WORLD_NODES.find((n) => n.id === 'van-helsing-quest');
export const VAN_HELSING_POS_LABEL = 'Vladivostok Safe Town';
export const VAN_HELSING_QUEST_REQUIREMENT = 10;

export function isVampireEnemyId(enemyId: string): boolean {
  const id = enemyId.toLowerCase();
  return (
    id.includes('vampire') ||
    id.includes('strigoi') ||
    id.includes('nosferatu') ||
    id === 'dracul_sovereign_boss'
  );
}

export type QuestGiverId =
  | 'taweret'
  | 'horseman'
  | 'van_helsing'
  | 'forge_master'
  | 'guild_master';

export interface CampaignQuest {
  id: string;
  questGiver: QuestGiverId;
  tierRequirement: number;
  title: string;
  subtitle: string;
  description: string;
  objective: string;
  isComplete: (hero: HeroBuildState) => boolean;
  getProgress?: (hero: HeroBuildState) => { current: number; target: number };
  rewardText: string;
}

export const STARTING_FORGE_MASTER_QUEST_ID = 'quest_t0_londinium_forgemaster';

export const VAN_HELSING_BLOOD_MAGE_QUEST: CampaignQuest = {
  id: 'quest_t7_van_helsing_blood_mage',
  questGiver: 'van_helsing',
  tierRequirement: 1,
  title: 'The Crimson Covenant',
  subtitle: 'Abraham Van Helsing · Eastern Europe Vampire Hunt',
  description:
    'Join Abraham Van Helsing in Vladivostok to thin Dracul’s nocturnal coven across Eastern Europe & Russia.',
  objective: `Speak with Van Helsing in ${VAN_HELSING_POS_LABEL} and slay ${VAN_HELSING_QUEST_REQUIREMENT} Vampires in Eastern Europe & Russia.`,
  isComplete: (hero) => Boolean(hero.vanHelsingQuest?.completed),
  getProgress: (hero) => ({
    current: hero.vanHelsingQuest?.completed
      ? VAN_HELSING_QUEST_REQUIREMENT
      : Math.min(VAN_HELSING_QUEST_REQUIREMENT, hero.vanHelsingQuest?.vampiresSlain ?? 0),
    target: VAN_HELSING_QUEST_REQUIREMENT,
  }),
  rewardText: '+2,500 XP · +2,000g · +900 Souls · +2 Boss Runes · +3 Elixirs',
};

export const CAMPAIGN_QUESTS: CampaignQuest[] = [
  {
    id: STARTING_FORGE_MASTER_QUEST_ID,
    questGiver: 'forge_master',
    tierRequirement: 1,
    title: 'Forge Master of Londinium',
    subtitle: 'Starting Quest · Tier 1–10 Build Helper',
    description:
      'Visit Londinium Sanctuary’s Anvil to unlock the Tier 1–10 Build Helper and gear forging primer.',
    objective: 'Enter Londinium and speak with the Forge Master at the Anvil (9, 12).',
    isComplete: (hero) => Boolean(hero.buildGuide?.spokeToLondiniumForgeMaster),
    rewardText: 'Unlocks Build Helper Quests · +75g',
  },
  {
    id: 'quest_t0_onboarding',
    questGiver: 'taweret',
    tierRequirement: 1,
    title: '0. Taweret’s Rite of Rebirth',
    subtitle: 'Guided Onboarding · Loadout, Combat Drill & Realms',
    description:
      'Complete Taweret’s three-step primer: review your Status loadout, finish a guided Combat Drill, and open the Encyclopaedia & Realm Portals.',
    objective: `Finish Taweret’s 3-Phase Guide or speak with Taweret inside Londinium Safe Town.`,
    isComplete: (hero) =>
      Boolean(hero.taweretTutorial?.completed) ||
      (hero.unlockedShrineIds?.includes('taweret-onboarding') ?? false),
    getProgress: (hero) => {
      const done =
        Boolean(hero.taweretTutorial?.completed) ||
        (hero.unlockedShrineIds?.includes('taweret-onboarding') ?? false);
      if (done) return { current: 3, target: 3 };
      const tut = hero.taweretTutorial;
      const p1 = tut?.openedStatusPage || tut?.inspectedGearOrSkills ? 1 : 0;
      const p2 = tut?.drillCompleted ? 1 : 0;
      const p3 = tut?.openedEncyclopaedia || tut?.openedRealmPortal ? 1 : 0;
      return { current: p1 + p2 + p3, target: 3 };
    },
    rewardText: '+150g · +25 Aether Marks · +150 Souls',
  },
  {
    id: 'quest_t1_albion',
    questGiver: 'horseman',
    tierRequirement: 1,
    title: '1. Awakening in Albion',
    subtitle: 'Taweret’s Blessing · United Kingdom',
    description:
      'Cut your teeth along Albion’s chalk roads against Celtic patrols and skirmishers.',
    objective: 'Reach Level 5 or slay 5 enemies in Albion.',
    isComplete: (hero) => hero.level >= 5 || (hero.grind?.enemiesSlain ?? 0) >= 5,
    getProgress: (hero) => ({
      current: Math.min(5, Math.max(hero.level, hero.grind?.enemiesSlain ?? 0)),
      target: 5,
    }),
    rewardText: '+150g · Unlocks Regional Bounties',
  },
  {
    id: 'quest_t2_norse',
    questGiver: 'horseman',
    tierRequirement: 2,
    title: '2. Frost Over Scandinavia',
    subtitle: 'Norse Fjords & Draugr Barrows',
    description:
      'Sail from Dover across the North Sea to carve a foothold in Scandinavia’s frozen fjords.',
    objective: 'Reach Tier 2 (Level 25).',
    isComplete: (hero) => hero.tier >= 2 || hero.level >= 25,
    getProgress: (hero) => ({
      current: Math.min(25, hero.level),
      target: 25,
    }),
    rewardText: 'Unlocks Tier 2 Sub-Classes · Rune Gear',
  },
  {
    id: 'quest_t3_mediterranean',
    questGiver: 'horseman',
    tierRequirement: 3,
    title: '3. Iron Woods of Central Europe',
    subtitle: 'Lübeck, Elbe Marshes & Ancestral Echoes',
    description:
      'March through Central Europe’s iron-blighted forests from Lübeck, equip a fuller arsenal, and bind cross-class Ancestral Echoes.',
    objective: 'Reach Tier 3 and equip 4 gear slots.',
    isComplete: (hero) => {
      const equippedCount = Object.keys(hero.equippedSlots ?? {}).length;
      return hero.tier >= 3 && equippedCount >= 4;
    },
    getProgress: (hero) => ({
      current: Math.min(4, Object.keys(hero.equippedSlots ?? {}).length),
      target: 4,
    }),
    rewardText: 'Unlocks Tier 3 Specialisations · Echo Forge',
  },
  {
    id: 'quest_t4_mesopotamia',
    questGiver: 'horseman',
    tierRequirement: 4,
    title: '4. Marble Forums of Italy',
    subtitle: 'Arcanum Mastery & Sibylline Lore',
    description:
      'Chart Italy’s storm-swept valleys from Verona and expand your spellbook at any Regional Scriptorium.',
    objective: 'Reach Tier 4 and learn at least 1 Arcanum Shop skill.',
    isComplete: (hero) => hero.tier >= 4 && (hero.purchasedSkillIds?.length ?? 0) >= 1,
    getProgress: (hero) => ({
      current: Math.min(1, hero.purchasedSkillIds?.length ?? 0),
      target: 1,
    }),
    rewardText: '+300 Souls · Tier 4–7 Specialisations',
  },
  {
    id: 'quest_t5_americas',
    questGiver: 'horseman',
    tierRequirement: 5,
    title: '5. Eclipsed Sands of the Nile',
    subtitle: 'Alexandria, Obelisks & Desert Beasts',
    description:
      'Sail to Egypt’s Nile Delta from Alexandria to hunt eclipsed desert beasts and forge higher-tier Tier 5 arms.',
    objective: 'Reach Tier 5 and slay 20 total enemies.',
    isComplete: (hero) => hero.tier >= 5 && (hero.grind?.enemiesSlain ?? 0) >= 20,
    getProgress: (hero) => ({
      current: Math.min(20, hero.grind?.enemiesSlain ?? 0),
      target: 20,
    }),
    rewardText: 'Unlocks Tier 5 Mastery · Sun-Disc Forge',
  },
  {
    id: 'quest_t6_africa',
    questGiver: 'horseman',
    tierRequirement: 6,
    title: '6. Source of the Night',
    subtitle: 'Obelisk Anchors & Equatorial Shrines',
    description:
      'Seek desert and savanna obelisks plus sacred shrines across Central Africa to lift regional Fog-of-War and consecrate your expedition.',
    objective: 'Reach Tier 6 and awaken 1 Obelisk or Shrine.',
    isComplete: (hero) =>
      hero.tier >= 6 &&
      ((hero.activatedObeliskIds?.length ?? 0) > 0 || (hero.unlockedShrineIds?.length ?? 0) > 0),
    getProgress: (hero) => ({
      current: Math.min(
        1,
        (hero.activatedObeliskIds?.length ?? 0) + (hero.unlockedShrineIds?.length ?? 0)
      ),
      target: 1,
    }),
    rewardText: 'Obelisk Fog-Lifting · Soul Tithes',
  },
  {
    id: 'quest_t7_asia',
    questGiver: 'horseman',
    tierRequirement: 7,
    title: '7. Monsoons & Jade Peaks',
    subtitle: 'India, China & Eastern Frontiers',
    description:
      'Chart Pangaea’s eastern frontiers across the Western Ghats, the Stone Forest, and the Taiga trails.',
    objective: 'Reach Tier 7 and explore 30% of the world map.',
    isComplete: (hero) => hero.tier >= 7 && (hero.grind?.mapExploredPct ?? 0) >= 30,
    getProgress: (hero) => ({
      current: Math.min(30, Math.floor(hero.grind?.mapExploredPct ?? 0)),
      target: 30,
    }),
    rewardText: 'Unlocks Eastern Regalia · Taiga Trails',
  },
  {
    id: 'quest_t8_japan',
    questGiver: 'horseman',
    tierRequirement: 8,
    title: '8. Isles of the Rising Sun',
    subtitle: 'Shimabara Coast & Orin’s Star-Bell',
    description:
      'Sail east to Japan’s misted cedar coasts and outfit at least six equipment slots before facing its yokai and guardians.',
    objective: 'Reach Tier 8 with 6+ equipped gear slots.',
    isComplete: (hero) => {
      const equippedCount = Object.keys(hero.equippedSlots ?? {}).length;
      return hero.tier >= 8 && equippedCount >= 6;
    },
    getProgress: (hero) => ({
      current: Math.min(6, Object.keys(hero.equippedSlots ?? {}).length),
      target: 6,
    }),
    rewardText: 'Mythic Katana Forge · T8 Loadout',
  },
  {
    id: 'quest_t9_australia',
    questGiver: 'horseman',
    tierRequirement: 9,
    title: '9. Dreamtime of the Outback',
    subtitle: 'Red Songlines & Soul Resonance',
    description:
      'Traverse Australia’s red-ochre monoliths while amassing a deep Soul reserve for the final descent.',
    objective: 'Reach Tier 9 and hold 500+ Souls.',
    isComplete: (hero) => hero.tier >= 9 && (hero.souls ?? 0) >= 500,
    getProgress: (hero) => ({
      current: Math.min(500, hero.souls ?? 0),
      target: 500,
    }),
    rewardText: 'Songline Ward · Soul Resonance',
  },
  {
    id: 'quest_t10_hades',
    questGiver: 'horseman',
    tierRequirement: 10,
    title: '10. Gates of Tartarus & Hades',
    subtitle: 'Underworld Raid & Tartarus Finale',
    description:
      'Enter Southern Europe’s Gates of Tartarus (269, 80) or challenge Hades, Lord of the Underworld, at Tier 10.',
    objective: 'Reach Tier 10 and defeat Hades.',
    isComplete: (hero) => {
      const defeatedHades =
        hero.defeatedBossIds?.includes('hades_raid_boss') ||
        hero.defeatedBossIds?.includes('hades_underworld_boss');
      return hero.tier >= 10 && Boolean(defeatedHades);
    },
    getProgress: (hero) => ({
      current:
        hero.defeatedBossIds?.includes('hades_raid_boss') ||
        hero.defeatedBossIds?.includes('hades_underworld_boss')
          ? 1
          : 0,
      target: 1,
    }),
    rewardText: 'Underworld Scythe (+200% Souls) · Endgame Raids',
  },
  {
    id: 'quest_t10_pale_bastion_throne',
    questGiver: 'horseman',
    tierRequirement: 10,
    title: '11. Audience at the Pale Throne',
    subtitle: '4th Horseman · Pale Bastion Opening',
    description:
      'Enter The Pale Bastion via Iceland’s Teleport Gate (196, 28) and report to Death on His Throne.',
    objective: 'Enter The Pale Bastion (Iceland 196, 28) and speak with Death.',
    isComplete: (hero) =>
      Boolean(hero.paleBastionQuest?.spokeToDeath) ||
      Boolean(hero.paleBastionQuest?.completed) ||
      Boolean(hero.ascensionId) ||
      Boolean(hero.classAscensions?.[hero.archetype]),
    rewardText: 'Unlocks Death’s Endgame Briefing',
  },
  {
    id: 'quest_t10_pale_bastion_buildings',
    questGiver: 'horseman',
    tierRequirement: 10,
    title: '12. Halls of Crucible & Runic Craft',
    subtitle: '4th Horseman · Bastion Facilities',
    description:
      'Inspect both the Stronghold Wings Hall (West) and Runic Affix Forge (East), then claim Death’s Pale Seal.',
    objective: 'Inspect Stronghold Wings & Affix Forge, then claim Death’s Pale Seal.',
    isComplete: (hero) =>
      Boolean(hero.paleBastionQuest?.ascensionTrialCompleted) ||
      Boolean(hero.paleBastionQuest?.completed) ||
      Boolean(hero.ascensionId) ||
      Boolean(hero.classAscensions?.[hero.archetype]),
    getProgress: (hero) => ({
      current:
        (hero.paleBastionQuest?.visitedWings ? 1 : 0) +
        (hero.paleBastionQuest?.visitedCrafting ? 1 : 0) +
        (hero.paleBastionQuest?.ascensionTrialCompleted ? 1 : 0),
      target: 3,
    }),
    rewardText: 'Unlocks Pale Altar · +250 Reaped Souls',
  },
  {
    id: 'quest_t10_pale_bastion_ascension',
    questGiver: 'horseman',
    tierRequirement: 10,
    title: '13. Rite of Class Ascension',
    subtitle: '4th Horseman · Tier 12 Endgame Awakening',
    description:
      'Kneel at the central Pale Altar inside The Pale Bastion to awaken your Ascension and unlock Tier 12 trials.',
    objective: 'Claim a Class Ascension at the Pale Altar Sanctuary.',
    isComplete: (hero) =>
      Boolean(hero.paleBastionQuest?.completed) ||
      Boolean(hero.ascensionId) ||
      Boolean(hero.classAscensions?.[hero.archetype]),
    rewardText: 'Ascended Form · Tier 12 Endgame Trials',
  },
  {
    id: 'quest_t10_astral_spire_aquarius',
    questGiver: 'horseman',
    tierRequirement: 10,
    title: '14. Starlight of the Astral Archive',
    subtitle: 'Aquarius · Shattered Gauntlet',
    description:
      'Enter the Astral Archive via northern Japan (410, 58), meet Aquarius, and clear Floor 1+ of the Shattered Gauntlet.',
    objective: 'Speak with Aquarius and clear Shattered Gauntlet Floor 1+.',
    isComplete: (hero) => Boolean(hero.astralSpireQuest?.completed),
    getProgress: (hero) => ({
      current:
        (hero.astralSpireQuest?.spokeToAquarius ? 1 : 0) +
        ((hero.gauntletHighestFloor ?? 0) >= 1 ? 1 : 0),
      target: 2,
    }),
    rewardText: '+300 Reaped Souls · +6 Astral Dust · +1,000g',
  },
];

export function getCampaignQuestProgress(
  quest: CampaignQuest,
  hero: HeroBuildState
): { current: number; target: number } {
  if (quest.isComplete(hero)) {
    const raw = quest.getProgress?.(hero);
    return raw ? { current: raw.target, target: raw.target } : { current: 1, target: 1 };
  }
  return quest.getProgress ? quest.getProgress(hero) : { current: 0, target: 1 };
}

export interface DeathBastionStepInfo {
  step: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  summary: string;
  isComplete: (hero: HeroBuildState) => boolean;
}

export const DEATH_BASTION_QUEST_STEPS: DeathBastionStepInfo[] = [
  {
    step: 1,
    title: 'I. Audience at the Pale Throne',
    subtitle: 'Enter The Pale Bastion via Iceland (196, 28)',
    summary: 'Speak with Death, 4th Horseman, seated on his Throne before the North Keep to learn the Bastion’s purpose.',
    isComplete: (hero) =>
      Boolean(hero.paleBastionQuest?.spokeToDeath) ||
      Boolean(hero.paleBastionQuest?.completed) ||
      Boolean(hero.ascensionId) ||
      Boolean(hero.classAscensions?.[hero.archetype]),
  },
  {
    step: 2,
    title: 'II. Inspect the Stronghold Wings Hall (West)',
    subtitle: 'South-West Sanctum Room (5, 14)',
    summary: 'Enter the Stronghold Wings Hall to brew Soul-Crucible potions, empower Trophy Pedestals, and expand Vault slots up to 500.',
    isComplete: (hero) =>
      Boolean(hero.paleBastionQuest?.visitedWings) ||
      Boolean(hero.paleBastionQuest?.ascensionTrialCompleted) ||
      Boolean(hero.ascensionId) ||
      Boolean(hero.classAscensions?.[hero.archetype]),
  },
  {
    step: 3,
    title: 'III. Inspect the Runic Affix Crafting Forge (East)',
    subtitle: 'South-East Sanctum Room (18, 14)',
    summary: 'Enter the Runic Affix Crafting Forge to lock desired Prefixes/Suffixes, reforge unlocked stats, and augment open slots.',
    isComplete: (hero) =>
      Boolean(hero.paleBastionQuest?.visitedCrafting) ||
      Boolean(hero.paleBastionQuest?.ascensionTrialCompleted) ||
      Boolean(hero.ascensionId) ||
      Boolean(hero.classAscensions?.[hero.archetype]),
  },
  {
    step: 4,
    title: 'IV. Claim Death’s Seal & Ascend at the Pale Altar',
    subtitle: 'North Apse Pale Altar (12, 3) · Unlocks Tier 12 Endgame',
    summary: 'Receive Death’s Pale Seal on his Throne to unlock Class Ascension, then kneel at the Pale Altar Sanctuary.',
    isComplete: (hero) =>
      Boolean(hero.paleBastionQuest?.completed) ||
      Boolean(hero.ascensionId) ||
      Boolean(hero.classAscensions?.[hero.archetype]),
  },
];

export interface AquariusSpireStepInfo {
  step: 1 | 2 | 3;
  title: string;
  subtitle: string;
  summary: string;
  isComplete: (hero: HeroBuildState) => boolean;
}

export const AQUARIUS_SPIRE_QUEST_STEPS: AquariusSpireStepInfo[] = [
  {
    step: 1,
    title: 'I. Audience at the Astral Observatory',
    subtitle: 'Enter The Astral Archive via Japan (410, 58)',
    summary:
      'Step through the Tier 10 purple starlight gate in Japan and meet Aquarius before the North Star-Citadel.',
    isComplete: (hero) =>
      Boolean(hero.astralSpireQuest?.spokeToAquarius) ||
      Boolean(hero.astralSpireQuest?.completed),
  },
  {
    step: 2,
    title: 'II. Study the Zodiac Tree & Gauntlet Obelisk',
    subtitle: 'West Observatory (6, 7) & Central Spire (12, 10)',
    summary:
      'Learn how persistent HP/Mana/Ward carry across Floors 1–100+, with 5th-Floor Sanctuary Choices, 10th-Floor Bosses, and Checkpoints.',
    isComplete: (hero) =>
      Boolean(hero.astralSpireQuest?.visitedGauntlet) ||
      (hero.gauntletHighestFloor ?? 0) >= 1 ||
      Boolean(hero.astralSpireQuest?.completed),
  },
  {
    step: 3,
    title: 'III. Clear a Shattered Gauntlet Floor & Claim Reward',
    subtitle: 'Return to Aquarius · +300 Souls & +6 Astral Dust',
    summary:
      'Clear Floor 1+ inside the Shattered Gauntlet Spire and return to Aquarius to seal the Archive’s astral star-chart.',
    isComplete: (hero) => Boolean(hero.astralSpireQuest?.completed),
  },
];

export function getActiveCampaignQuest(hero: HeroBuildState): CampaignQuest {
  for (const quest of CAMPAIGN_QUESTS) {
    if (!quest.isComplete(hero)) {
      return quest;
    }
  }
  return CAMPAIGN_QUESTS[CAMPAIGN_QUESTS.length - 1];
}

export function getActiveHorsemanQuest(hero: HeroBuildState): CampaignQuest {
  const horsemanQuests = CAMPAIGN_QUESTS.filter((q) => q.questGiver === 'horseman');
  for (const quest of horsemanQuests) {
    if (!quest.isComplete(hero)) {
      return quest;
    }
  }
  return horsemanQuests[horsemanQuests.length - 1];
}

export const TIER_HORSEMAN_LOCATIONS: Record<number, { x: number; y: number; regionName: string }> = {
  1: { x: scaleWorldCoord(90), y: scaleWorldCoord(24), regionName: 'United Kingdom (Londinium)' },
  2: { x: scaleWorldCoord(106), y: scaleWorldCoord(14), regionName: 'Scandinavia (Bergen)' },
  3: { x: scaleWorldCoord(110), y: scaleWorldCoord(26), regionName: 'Central Europe (Lübeck)' },
  4: { x: scaleWorldCoord(114), y: scaleWorldCoord(34), regionName: 'Italy (Verona)' },
  5: { x: scaleWorldCoord(122), y: scaleWorldCoord(44), regionName: 'Egypt (Alexandria)' },
  6: { x: scaleWorldCoord(106), y: scaleWorldCoord(62), regionName: 'Central Africa (Jinja)' },
  7: { x: scaleWorldCoord(128), y: scaleWorldCoord(26), regionName: 'Eastern Europe & Russia (Vladivostok · Van Helsing)' },
  8: { x: scaleWorldCoord(164), y: scaleWorldCoord(32), regionName: 'India & China (Kochi & Dali)' },
  9: { x: scaleWorldCoord(182), y: scaleWorldCoord(32), regionName: 'Japan (Nagasaki & Astral Archive)' },
  10: { x: scaleWorldCoord(164), y: scaleWorldCoord(82), regionName: 'Australia & Gates of Tartarus (Hades)' },
};

const HORSEMAN_TOWN_BY_QUEST_ID: Record<string, string> = {
  quest_t1_albion: 'town_londinium',
  quest_t2_norse: 'town_bergen',
  quest_t3_mediterranean: 'town_lubeck',
  quest_t4_mesopotamia: 'town_verona',
  quest_t5_americas: 'town_alexandria',
  quest_t6_africa: 'town_jinja',
  quest_t7_asia: 'town_kochi',
  quest_t8_japan: 'town_nagasaki',
  quest_t9_australia: 'town_port_jackson',
  quest_t10_hades: 'town_verona',
  quest_t10_pale_bastion_throne: 'town_thingvellir',
  quest_t10_pale_bastion_buildings: 'town_thingvellir',
  quest_t10_pale_bastion_ascension: 'town_thingvellir',
  quest_t10_astral_spire_aquarius: 'town_nagasaki',
};

export interface HorsemanTrackingInfo {
  townId: string;
  townName: string;
  regionName: string;
  worldX: number;
  worldY: number;
  questId: string;
  questTitle: string;
  objectiveText: string;
  completed: boolean;
}

export function isHorsemanQuestId(questId: string | null | undefined): boolean {
  if (!questId) return false;
  return CAMPAIGN_QUESTS.some((q) => q.id === questId && q.questGiver === 'horseman');
}

export function getHorsemanTrackingInfo(hero: HeroBuildState): HorsemanTrackingInfo {
  const activeQuest = getActiveHorsemanQuest(hero);
  const mappedTownId = HORSEMAN_TOWN_BY_QUEST_ID[activeQuest.id] ?? 'town_londinium';
  const town =
    SAFE_TOWNS.find((t) => t.id === mappedTownId) ??
    SAFE_TOWNS[0];
  return {
    townId: town.id,
    townName: town.name,
    regionName: BIOMES[town.biomeId]?.countryLabel ?? town.subtitle,
    worldX: town.centerX,
    worldY: town.centerY,
    questId: activeQuest.id,
    questTitle: activeQuest.title,
    objectiveText: activeQuest.objective,
    completed: activeQuest.isComplete(hero),
  };
}

// ==================== REGIONAL 5-STAGE ZONE QUEST NPCS ====================

export type ZoneQuestEventKind =
  | 'kill'
  | 'boss'
  | 'shrine'
  | 'obelisk'
  | 'chest'
  | 'duel'
  | 'portal'
  | 'spell_shop';

export interface ZoneQuestEvent {
  kind: ZoneQuestEventKind;
  biome?: BiomeId;
  enemyId?: string;
  nodeId?: string;
  duelistId?: string;
  targetMap?: 'world' | 'ancient_greece';
}

export interface QuestRewardItemPreview {
  kind: 'health_potion' | 'mana_potion' | 'boss_rune' | 'skin' | 'class_unlock';
  label: string;
  count?: number;
  skinId?: HeroSpriteSkinId;
}

export interface ZoneQuestStage {
  stageNumber: 1 | 2 | 3 | 4 | 5;
  title: string;
  description: string;
  objectiveText: string;
  eventKind: ZoneQuestEventKind;
  targetBiome?: BiomeId;
  targetEnemyId?: string;
  targetNodeId?: string;
  targetDuelistId?: string;
  targetCount: number;
  rewardXp: number;
  rewardGold: number;
  rewardSouls: number;
  rewardPotions?: number;
  rewardManaPotions?: number;
  rewardBossRunes?: number;
  rewardSkinId?: HeroSpriteSkinId;
  rewardSkinName?: string;
  rewardItems: QuestRewardItemPreview[];
  rewardLabel: string;
}

export interface ZoneQuestNpcDef {
  id: string;
  npcName: string;
  npcTitle: string;
  biome: BiomeId;
  sprite: SpriteKey;
  greeting: string;
  completionText: string;
  stages: [ZoneQuestStage, ZoneQuestStage, ZoneQuestStage, ZoneQuestStage, ZoneQuestStage];
}

export interface ZoneQuestProgressState {
  accepted: boolean;
  stage: number; // 1..5
  progress: number;
  completed: boolean;
}

interface ZoneQuestConfigSpec {
  id: string;
  npcName: string;
  npcTitle: string;
  biome: BiomeId;
  sprite: SpriteKey;
  tierBias: number;
  greeting: string;
  completionText: string;
  bossId: string;
  bossLabel: string;
  duelistId?: string;
  duelistLabel?: string;
  shrineNodeId?: string;
  obeliskNodeId?: string;
  chestNodeId?: string;
  stageTitles: [string, string, string, string, string];
  stageStories: [string, string, string, string, string];
  finalSkinId?: HeroSpriteSkinId;
  finalSkinName?: string;
  finalUsesPortal?: boolean;
}

function makeFiveStageZoneQuest(spec: ZoneQuestConfigSpec): ZoneQuestNpcDef {
  const t = Math.max(1, Math.min(10, spec.tierBias));
  const baseXp = 65 + t * 115;
  const baseGold = 75 + t * 55;
  const baseSouls = 25 + t * 22;

  const s1Items: QuestRewardItemPreview[] = [
    { kind: 'health_potion', label: 'Health Potion', count: 1 },
  ];
  const s1: ZoneQuestStage = {
    stageNumber: 1,
    title: spec.stageTitles[0],
    description: spec.stageStories[0],
    objectiveText: `Defeat ${3 + Math.min(2, Math.floor(t / 4))} foes in ${spec.npcTitle.split('·')[0].trim()}`,
    eventKind: 'kill',
    targetBiome: spec.biome,
    targetCount: 3 + Math.min(2, Math.floor(t / 4)),
    rewardXp: baseXp,
    rewardGold: baseGold,
    rewardSouls: baseSouls,
    rewardPotions: 1,
    rewardItems: s1Items,
    rewardLabel: `+${baseXp} XP · +${baseGold}g · +${baseSouls} Souls · +1 Health Potion`,
  };

  const s2Kind: ZoneQuestEventKind = spec.shrineNodeId ? 'shrine' : 'obelisk';
  const s2Xp = Math.round(baseXp * 1.2);
  const s2Gold = Math.round(baseGold * 1.15);
  const s2Souls = Math.round(baseSouls * 1.2);
  const s2Items: QuestRewardItemPreview[] = [
    { kind: 'mana_potion', label: 'Mana Draught', count: 1 },
  ];
  const s2: ZoneQuestStage = {
    stageNumber: 2,
    title: spec.stageTitles[1],
    description: spec.stageStories[1],
    objectiveText:
      s2Kind === 'shrine'
        ? 'Commune at a Regional Shrine or Fountain'
        : 'Awaken a Regional Obelisk to lift the fog',
    eventKind: s2Kind,
    targetBiome: spec.biome,
    targetNodeId: spec.shrineNodeId ?? spec.obeliskNodeId,
    targetCount: 1,
    rewardXp: s2Xp,
    rewardGold: s2Gold,
    rewardSouls: s2Souls,
    rewardManaPotions: 1,
    rewardItems: s2Items,
    rewardLabel: `+${s2Xp} XP · +${s2Gold}g · +${s2Souls} Souls · +1 Mana Draught`,
  };

  const s3Count = 5 + Math.min(3, Math.floor(t / 3));
  const s3Xp = Math.round(baseXp * 1.45);
  const s3Gold = Math.round(baseGold * 1.35);
  const s3Souls = Math.round(baseSouls * 1.4);
  const s3Items: QuestRewardItemPreview[] = [
    { kind: 'health_potion', label: 'Health Potion', count: 2 },
  ];
  const s3: ZoneQuestStage = {
    stageNumber: 3,
    title: spec.stageTitles[2],
    description: spec.stageStories[2],
    objectiveText: `Clear ${s3Count} regional threats across the zone`,
    eventKind: 'kill',
    targetBiome: spec.biome,
    targetCount: s3Count,
    rewardXp: s3Xp,
    rewardGold: s3Gold,
    rewardSouls: s3Souls,
    rewardPotions: 2,
    rewardItems: s3Items,
    rewardLabel: `+${s3Xp} XP · +${s3Gold}g · +${s3Souls} Souls · +2 Health Potions`,
  };

  const useChest = Boolean(spec.chestNodeId) && !spec.duelistId;
  const s4Kind: ZoneQuestEventKind = useChest
    ? 'chest'
    : spec.duelistId
      ? 'duel'
      : spec.obeliskNodeId
        ? 'obelisk'
        : 'spell_shop';
  const s4Xp = Math.round(baseXp * 1.75);
  const s4Gold = Math.round(baseGold * 1.65);
  const s4Souls = Math.round(baseSouls * 1.75);
  const s4Items: QuestRewardItemPreview[] = [
    { kind: 'mana_potion', label: 'Mana Draught', count: 2 },
  ];
  const s4: ZoneQuestStage = {
    stageNumber: 4,
    title: spec.stageTitles[3],
    description: spec.stageStories[3],
    objectiveText:
      s4Kind === 'chest'
        ? 'Recover the regional Treasure Strongbox'
        : s4Kind === 'duel'
          ? `Defeat ${spec.duelistLabel ?? 'the Regional Champion'} in Soulbound Chronicles`
          : s4Kind === 'obelisk'
            ? 'Awaken the regional Obelisk'
            : 'Visit the regional Spell Shop archive',
    eventKind: s4Kind,
    targetBiome: spec.biome,
    targetNodeId: s4Kind === 'chest' ? spec.chestNodeId : s4Kind === 'obelisk' ? spec.obeliskNodeId : undefined,
    targetDuelistId: s4Kind === 'duel' ? spec.duelistId : undefined,
    targetCount: 1,
    rewardXp: s4Xp,
    rewardGold: s4Gold,
    rewardSouls: s4Souls,
    rewardManaPotions: 2,
    rewardItems: s4Items,
    rewardLabel: `+${s4Xp} XP · +${s4Gold}g · +${s4Souls} Souls · +2 Mana Draughts`,
  };

  const finalXp = Math.round(baseXp * 2.6);
  const finalGold = Math.round(baseGold * 2.4);
  const finalSouls = Math.round(baseSouls * 2.5);
  const s5Items: QuestRewardItemPreview[] = spec.finalUsesPortal
    ? [
        { kind: 'health_potion', label: 'Health Potion', count: 3 },
        { kind: 'boss_rune', label: 'Boss Summoning Rune', count: 1 },
      ]
    : [
        { kind: 'health_potion', label: 'Health Potion', count: 2 },
        { kind: 'boss_rune', label: 'Boss Summoning Rune', count: 1 },
        ...(spec.finalSkinId && spec.finalSkinName
          ? [{ kind: 'skin' as const, label: spec.finalSkinName, skinId: spec.finalSkinId }]
          : []),
      ];

  const s5: ZoneQuestStage = spec.finalUsesPortal
    ? {
        stageNumber: 5,
        title: spec.stageTitles[4],
        description: spec.stageStories[4],
        objectiveText: 'Step through the Aegean Rift Archway into Atlantis',
        eventKind: 'portal',
        targetBiome: spec.biome,
        targetCount: 1,
        rewardXp: finalXp,
        rewardGold: finalGold,
        rewardSouls: finalSouls,
        rewardPotions: 3,
        rewardBossRunes: 1,
        rewardItems: s5Items,
        rewardLabel: `+${finalXp} XP · +${finalGold}g · +${finalSouls} Souls · +1 Boss Rune · +3 Potions`,
      }
    : {
        stageNumber: 5,
        title: spec.stageTitles[4],
        description: spec.stageStories[4],
        objectiveText: `Defeat ${spec.bossLabel}`,
        eventKind: 'boss',
        targetBiome: spec.biome,
        targetEnemyId: spec.bossId,
        targetCount: 1,
        rewardXp: finalXp,
        rewardGold: finalGold,
        rewardSouls: finalSouls,
        rewardPotions: 2,
        rewardBossRunes: 1,
        rewardSkinId: spec.finalSkinId,
        rewardSkinName: spec.finalSkinName,
        rewardItems: s5Items,
        rewardLabel: spec.finalSkinName
          ? `+${finalXp} XP · +${finalGold}g · +${finalSouls} Souls · +1 Boss Rune · ${spec.finalSkinName}`
          : `+${finalXp} XP · +${finalGold}g · +${finalSouls} Souls · +1 Boss Rune · +2 Potions`,
      };

  return {
    id: spec.id,
    npcName: spec.npcName,
    npcTitle: spec.npcTitle,
    biome: spec.biome,
    sprite: spec.sprite,
    greeting: spec.greeting,
    completionText: spec.completionText,
    stages: [s1, s2, s3, s4, s5],
  };
}

const ZONE_QUEST_SPECS: ZoneQuestConfigSpec[] = [
  {
    id: 'zq_uk_boudica',
    npcName: 'Queen Boudica',
    npcTitle: 'Albion Warband Commander · United Kingdom',
    biome: 'uk',
    sprite: 'iceni_chariot_spearmaiden',
    tierBias: 1,
    greeting: 'The mist thickens over Iceni hillforts, warrior. Prove your blade so Albion stands unbroken.',
    completionText: 'The war-horns sing of your deeds across Stonehenge and Dover alike!',
    bossId: 'cernunnos_boss',
    bossLabel: 'Cernunnos',
    shrineNodeId: 'sh-uk',
    chestNodeId: 'chest-uk-downs',
    stageTitles: ['Clear the Watch-Paths', 'Sanctify the Well', 'Break the Feral Raiders', 'Claim the Barrow Chest', 'Horned Lord of the Weald'],
    stageStories: [
      'Scouts report prowlers blocking the Dover road.',
      'Reclaim the ancient waters of Avalon Shrine before sunset.',
      'Drive the remaining warbands out of the standing-stone clearings.',
      'Recover the Albion Barrow Supply Chest along the chalk downs.',
      'Challenge Cernunnos himself beneath the oak canopy.',
    ],
  },
  {
    id: 'zq_uk_merlin',
    npcName: 'Taliesin the Druid',
    npcTitle: 'Avalon Stone-Keeper · United Kingdom',
    biome: 'uk',
    sprite: 'mage_t3_hierophant',
    tierBias: 1,
    greeting: 'The Ogham stones hum out of tune. Help me restore the ley-lines of the British Isles.',
    completionText: 'Stonehenge rings clear once more—carry Albion’s light into the northern seas.',
    bossId: 'balor_boss',
    bossLabel: 'Balor of the Evil Eye',
    obeliskNodeId: 'ob-uk',
    duelistId: 'duelist-uk',
    duelistLabel: 'Rowena of Stonehenge',
    stageTitles: ['Quiet the Barrow', 'Awaken Stonehenge', 'Cull the Bog-Fiends', 'Test Rowena’s Deck', 'Quench the Baleful Eye'],
    stageStories: [
      'Banish the spirits haunting the border barrows.',
      'Touch the Stonehenge Obelisk to pierce the island fog.',
      'Clear kelpies and wicker-stalkers around the druid ring.',
      'Prove tactical wisdom against Rowena in Soulbound Chronicles.',
      'Topple Balor of the Evil Eye in the northern highlands.',
    ],
  },
  {
    id: 'zq_greenland_tornaq',
    npcName: 'Elder Tornaq',
    npcTitle: 'Thule Hearth-Keeper · Greenland',
    biome: 'greenland',
    sprite: 'duelist_aurora_seer',
    tierBias: 3,
    greeting: 'Ice cracks loudly under winter stars. Aid our sled-hunters along the Thule coast.',
    completionText: 'The aurora shines gentler tonight thanks to your courage, outlander.',
    bossId: 'torngarsuk_boss',
    bossLabel: 'Torngarsuk',
    shrineNodeId: 'sh-greenland',
    chestNodeId: 'chest-greenland-ice',
    stageTitles: ['Thin the Frost Pack', 'Light the Aurora Basin', 'Hunt the Glacier Stalkers', 'Salvage the Drift-Cache', 'Face Torngarsuk'],
    stageStories: [
      'Clear frost-stalkers prowling outside our whalebone huts.',
      'Reignite the Aurora Shrine so lost hunters find shore.',
      'Sweep the frozen pass of tupilaqs and wights.',
      'Open the ice-locked drift cache on the eastern ridge.',
      'Calm the raging spirit Torngarsuk upon the high glacier.',
    ],
  },
  {
    id: 'zq_scand_eyvind',
    npcName: 'Skald Eyvind',
    npcTitle: 'Fjord Saga-Teller · Scandinavia',
    biome: 'scandinavia',
    sprite: 'duelist_skald_champion',
    tierBias: 3,
    greeting: 'No saga writes itself without iron and salt spray! Lend your strength to the fjords.',
    completionText: 'Every mead-hall from Bergen to Uppsala will chant this five-verse saga!',
    bossId: 'fenrir_boss',
    bossLabel: 'Fenrir',
    shrineNodeId: 'sh-scand',
    chestNodeId: 'chest-scand-fjord',
    stageTitles: ['Blood the First Verse', 'Drink at Odin’s Spring', 'Scatter the Draugr', 'Plunder the Sunken Longship', 'Bind the Great Wolf'],
    stageStories: [
      'Strike down draugr mariners haunting the southern inlet.',
      'Seek Odin’s Wisdom Spring to sharpen mind and steel.',
      'Break the berserker packs along the pine-lined fjord.',
      'Claim the ancient Viking chest stranded in the cove.',
      'Confront Fenrir before his chains snap completely.',
    ],
  },
  {
    id: 'zq_scand_sigrid',
    npcName: 'Shieldmaiden Sigrid',
    npcTitle: 'Uppsala Vanguard · Scandinavia',
    biome: 'scandinavia',
    sprite: 'valkyrie_shieldmaiden',
    tierBias: 3,
    greeting: 'Hold the shield-wall, traveler. The world-serpent stirs beneath the northern waters.',
    completionText: 'A true shield-sibling of Uppsala—you are worthy of the Bifrost road.',
    bossId: 'jormungandr_boss',
    bossLabel: 'Jörmungandr',
    obeliskNodeId: 'ob-scand',
    duelistId: 'duelist-scand',
    duelistLabel: 'Astrid Runecaster',
    stageTitles: ['Hold the Mountain Pass', 'Read the Fjord Runes', 'Break the Troll Column', 'Best Astrid at the Table', 'Repel Jörmungandr'],
    stageStories: [
      'Push back runestone trolls descending toward Uppsala.',
      'Awaken the Runestone Obelisk overlooking the ice sea.',
      'Drive off lingering raiding parties across Scandinavia.',
      'Challenge Astrid Runecaster in Soulbound Chronicles.',
      'Strike Jörmungandr back into the abyssal deep.',
    ],
  },
  {
    id: 'zq_europe_vercingetorix',
    npcName: 'Vercingetorix',
    npcTitle: 'Gallic & Germanic Frontier · Central Europe',
    biome: 'europe',
    sprite: 'gaul_iron_chieftain',
    tierBias: 4,
    greeting: 'From the stones of Carnac to the Elbe marshes and Holstein woods, wild beasts trample our highways.',
    completionText: 'The northern forges burn bright and the alpine passes south to Italy lie open!',
    bossId: 'hercynian_boar_boss',
    bossLabel: 'Hercynian Boar',
    shrineNodeId: 'sh-europe',
    chestNodeId: 'chest-europe-road',
    stageTitles: ['Sweep the Forest Road', 'Bless the Healing Well', 'Crush the Forest Stalkers', 'Open the Quartermaster Chest', 'Slay the Hercynian Boar'],
    stageStories: [
      'Clear raiders blocking the trade road out of Lübeck and Gaul.',
      'Draw sacred water from the Continental Shrine.',
      'Hunt leshys and rogue legion-constructs across the woods.',
      'Unlock the Legionary Quartermaster Chest hidden near the passes.',
      'Bring down the monstrous Boar tearing up the forest.',
    ],
  },
  {
    id: 'zq_europe_hildegard',
    npcName: 'Magistra Sabina',
    npcTitle: 'Bohemian Road Archivist · Central Europe',
    biome: 'europe',
    sprite: 'duelist_legion_tactician',
    tierBias: 4,
    greeting: 'Travelers crossing from Bohemia toward the southern passes report an awakened clay titan shaking Vltava stone.',
    completionText: 'Our charts are intact—follow the mountain passes south into Italy!',
    bossId: 'prague_golem_boss',
    bossLabel: 'Golem of Prague',
    obeliskNodeId: 'ob-europe',
    duelistId: 'duelist-europe',
    duelistLabel: 'Aurelius of Lugdunum',
    stageTitles: ['Guard the Survey Team', 'Raise the Carnac Beacon', 'Clear the Bohemian Ridge', 'Outsmart Aurelius', 'Still the Golem of Prague'],
    stageStories: [
      'Protect our road surveyors from hostile patrols.',
      'Activate the Carnac Obelisk to reveal the passes.',
      'Cull packs roaming near the southern alpine border.',
      'Defeat Aurelius of Lugdunum in Soulbound Chronicles.',
      'Quiet the runaway Golem of Prague haunting the Bohemian crags.',
    ],
  },
  {
    id: 'zq_seurope_praetor',
    npcName: 'Praetor Marcus Cassius',
    npcTitle: 'Via Appia Legate · Southern Europe',
    biome: 'southern_europe',
    sprite: 'warrior_t4_centurion',
    tierBias: 5,
    greeting: 'Salve, traveler! Rogue constructs and Vesuvian ash-beasts threaten Rome’s sacred Appian Way.',
    completionText: 'Roma Victor! Take the Senate’s gratitude across every sea and province.',
    bossId: 'mars_champion_boss',
    bossLabel: 'Centurion Maximus',
    shrineNodeId: 'sh-southern-europe',
    duelistId: 'duelist-southern-europe',
    duelistLabel: 'Tullia of Capua',
    stageTitles: ['Patrol the Via Appia', 'Visit the Vestal Fountain', 'Purge the Rogue Cohorts', 'Duel Tullia of Capua', 'Duel Centurion Maximus'],
    stageStories: [
      'Drive Etruscan mystics and arena renegades off the Roman road.',
      'Honor the Vestal Eternal Fountain within the Forum.',
      'Sweep the remaining Roman province threats to restore order.',
      'Best Tullia of Capua in Chronicles of Aether: Soulbound.',
      'Defeat the cursed Praetorian Champion, Centurion Maximus.',
    ],
  },
  {
    id: 'zq_seurope_sibyl',
    npcName: 'Sibyl Octavia',
    npcTitle: 'Aegean Rift Seer · Southern Europe',
    biome: 'southern_europe',
    sprite: 'greece_delphic_oracle',
    tierBias: 5,
    greeting: 'Beyond the heel of Italy pulses a sunken bronze rift leading straight into sunken Atlantis.',
    completionText: 'The rift answers your step—the sunken Archipelago of Atlantis awaits your legend!',
    bossId: 'vulcan_titan_boss',
    bossLabel: 'Vesuvian Forge-Titan',
    obeliskNodeId: 'ob-southern-europe',
    finalUsesPortal: true,
    stageTitles: ['Read the Ash Omens', 'Awaken the Circus Pillar', 'Quell the Campanian Wilds', 'Open the Senate Vault', 'Step Into Atlantis'],
    stageStories: [
      'Subdue ash-beasts stirred by Vesuvius’s smoke.',
      'Activate the Circus Maximus Triumphal Pillar.',
      'Clear ash-born marauders across Southern Europe.',
      'Claim the Senate Treasury Coffer inside the Roman Forum.',
      'Step through the Aegean Rift Archway into sunken Atlantis.',
    ],
  },
  {
    id: 'zq_eeurope_ivan',
    npcName: 'Boyar Dobrynya',
    npcTitle: 'Taiga & Steppe Bastion · Eastern Europe & Russia',
    biome: 'eastern_europe',
    sprite: 'boyar_iron_halberdier',
    tierBias: 7,
    greeting: 'Night falls early over the Ussuri taiga and Carpathian crags. Keep your lantern lit and steel ready.',
    completionText: 'The steppe bells ring free of the dark coven’s shadow!',
    bossId: 'dracul_sovereign_boss',
    bossLabel: 'Voivode Dracul',
    shrineNodeId: 'sh-eastern-europe',
    duelistId: 'duelist-eastern-europe',
    duelistLabel: 'Mirela of Sibiu',
    stageTitles: ['Push Back the Coven', 'Hallow the Taiga Shrine', 'Break the Frost Strigoi', 'Challenge Mirela of Sibiu', 'Cast Down Voivode Dracul'],
    stageStories: [
      'Clear vampire stalkers along the borderlands.',
      'Cleanse the ancestral shrine in the eastern valleys.',
      'Endure the frozen taiga wilds and slay coven beasts.',
      'Prove your deck against Mirela of Sibiu.',
      'Storm Voivode Dracul’s bastion and break his reign.',
    ],
  },
  {
    id: 'zq_na_hiawatha',
    npcName: 'Hiawatha',
    npcTitle: 'Great River Peacemaker · North America',
    biome: 'north_america',
    sprite: 'iroquois_warclub_scout',
    tierBias: 4,
    greeting: 'Welcome to the Great River valleys, stranger. Help calm the storm-wings darkening the prairie.',
    completionText: 'Peace returns to the riverbanks—may swift winds carry your steps.',
    bossId: 'piasa_thunderbird_boss',
    bossLabel: 'Piasa Thunderbird',
    shrineNodeId: 'sh-na',
    duelistId: 'duelist-na',
    duelistLabel: 'Tecumseh Sky-Watcher',
    stageTitles: ['Clear the Riverbank', 'Honor the Great Spirit Shrine', 'Sweep the Mound Paths', 'Duel Tecumseh Sky-Watcher', 'Calm the Piasa Thunderbird'],
    stageStories: [
      'Defeat hostile spirits unsettling the river settlements.',
      'Seek blessing at the North American Shrine.',
      'Clear wendigo and cliff stalkers along the trails.',
      'Face Tecumseh Sky-Watcher in Soulbound Chronicles.',
      'Defeat the colossal Piasa Thunderbird above the bluffs.',
    ],
  },
  {
    id: 'zq_na_itzamna',
    npcName: 'Scribe Itzamna',
    npcTitle: 'Cenote Astronomer · North America',
    biome: 'north_america',
    sprite: 'aztec_eagle_champion',
    tierBias: 5,
    greeting: 'Deep in the limestone cenotes, night-wings blot out the calendar glyphs.',
    completionText: 'The solar glyphs align once more—the fifth sun shines unclouded!',
    bossId: 'camazotz_boss',
    bossLabel: 'Camazotz',
    obeliskNodeId: 'ob-na',
    chestNodeId: 'chest-na-mound',
    stageTitles: ['Drive Out the Cave Scouts', 'Awaken Xibalba Sun-Stele', 'Clear the Cenote Steps', 'Recover the Mound Strongbox', 'Banish Camazotz'],
    stageStories: [
      'Fend off ambushers near the southern glyphs.',
      'Awaken the Xibalba Sun-Stele Obelisk to chart the continent.',
      'Clear nocturnal hunters across North America.',
      'Claim the Copper-Bound Mound Chest hidden near the mounds.',
      'Defeat Camazotz, Death-Bat of the deep cavern.',
    ],
  },
  {
    id: 'zq_sa_pachacuti',
    npcName: 'Pachacuti',
    npcTitle: 'Cusco Sun-Builder · South America',
    biome: 'south_america',
    sprite: 'inca_sinchi_maceman',
    tierBias: 5,
    greeting: 'High above the cloud-line, ancient terrace guardians have turned restless.',
    completionText: 'Qorikancha gleams with golden harmony—walk the cloud-roads in safety.',
    bossId: 'inti_sentinel_boss',
    bossLabel: 'Viracocha Sun-Sentinel',
    shrineNodeId: 'sh-sa',
    duelistId: 'duelist-sa',
    duelistLabel: 'Inti-Killa Star-Reader',
    stageTitles: ['Clear the Terrace Trail', 'Visit the Cloud Shrine', 'Pacify the Jungle Ridge', 'Match Inti-Killa’s Cards', 'Best the Sun-Sentinel'],
    stageStories: [
      'Subdue jungle predators prowling the lower terraces.',
      'Commune at the South American Cloud Shrine.',
      'Push back rogue condors and golems along the peaks.',
      'Challenge Inti-Killa Star-Reader in Soulbound Chronicles.',
      'Defeat the towering Viracocha Sun-Sentinel.',
    ],
  },
  {
    id: 'zq_sa_yacana',
    npcName: 'Chaski Yacana',
    npcTitle: 'Nazca Courier · South America',
    biome: 'south_america',
    sprite: 'duelist_obsidian_oracle',
    tierBias: 5,
    greeting: 'The desert geoglyphs shimmer beneath storm clouds—a sky-serpent blocks every courier.',
    completionText: 'Every relay stone along the Andes sings your name!',
    bossId: 'amaru_sovereign_boss',
    bossLabel: 'Cloud Amaru',
    obeliskNodeId: 'ob-sa',
    chestNodeId: 'chest-sa-terrace',
    stageTitles: ['Escort the Relay', 'Awaken Nazca Geoglyph', 'Sweep the High Basin', 'Open Andean Tambos Vault', 'Subdue Cloud Amaru'],
    stageStories: [
      'Defeat geoglyph wisps disrupting the courier road.',
      'Awaken the Nazca Astral Geoglyph Obelisk.',
      'Clear storms and serpents across the plateau.',
      'Secure the Andean Tambos Supply Chest along the terraces.',
      'Defeat Cloud Amaru coiled above the cloud forest.',
    ],
  },
  {
    id: 'zq_med_imhotep',
    npcName: 'Imhotep',
    npcTitle: 'Grand Architect of the Nile · Egypt & Mediterranean',
    biome: 'mediterranean',
    sprite: 'duelist_serapeum_scholar',
    tierBias: 6,
    greeting: 'The river bends bleed shadow as Apep stirs beneath the reeds. Aid our temple wardens.',
    completionText: 'The Nile flows serene under Ra’s gaze thanks to your wisdom.',
    bossId: 'apep_boss',
    bossLabel: 'Apep',
    shrineNodeId: 'sh-med',
    duelistId: 'duelist-med',
    duelistLabel: 'Hypatia of Alexandria',
    stageTitles: ['Clear the Delta Reeds', 'Draw from the Nile Shrine', 'Break the Desert Stalkers', 'Debate Hypatia at Cards', 'Slay Apep'],
    stageStories: [
      'Cleanse Anubite jackals emerging along the riverbank.',
      'Seek blessing at the Shrine of Enki & the Nile.',
      'Push back temple constructs and desert raiders.',
      'Defeat Hypatia of Alexandria in Soulbound Chronicles.',
      'Cast down Apep before the solar barge capsizes.',
    ],
  },
  {
    id: 'zq_med_enheduanna',
    npcName: 'Enheduanna',
    npcTitle: 'Alexandria Archivist · Egypt & Mediterranean',
    biome: 'mediterranean',
    sprite: 'mage_t4_invoker',
    tierBias: 6,
    greeting: 'Primordial clay tablets warn of rising floodwaters around the Delta and ancient harbors.',
    completionText: 'The stars of Alexandria shine gently over your journey.',
    bossId: 'giza_pyramid_boss',
    bossLabel: 'Pharaoh Khufu',
    obeliskNodeId: 'ob-med',
    chestNodeId: 'chest-med-harbor',
    stageTitles: ['Silence the Temple Guards', 'Awaken Lighthouse Stele', 'Sweep the Delta Coast', 'Claim the Amphora Coffer', 'Still Pharaoh Khufu'],
    stageStories: [
      'Fend off limestone wardens and desert stalkers.',
      'Awaken the Alexandria Lighthouse Stele Obelisk.',
      'Clear restless shades along the ancient Delta coast.',
      'Recover the sunken Amphora Coffer along the harbor.',
      'Defeat the awakened shade of Pharaoh Khufu in battle.',
    ],
  },
  {
    id: 'zq_africa_sundiata',
    npcName: 'Griot Balla',
    npcTitle: 'Sankoré & Source Chronicler · Central Africa',
    biome: 'africa',
    sprite: 'duelist_duat_croupier',
    tierBias: 7,
    greeting: 'Caravans linking Jinja and Timbuktu need bold escorts across the golden savanna.',
    completionText: 'Your tale joins the gilded scrolls of Sankoré Library forever!',
    bossId: 'apedemak_boss',
    bossLabel: 'Apedemak',
    shrineNodeId: 'sh-africa',
    duelistId: 'duelist-africa',
    duelistLabel: 'Mansa Tariq of Timbuktu',
    stageTitles: ['Secure the Caravan Trail', 'Visit the Savanna Shrine', 'Scatter the Storm-Birds', 'Duel Mansa Tariq', 'Face Lion-God Apedemak'],
    stageStories: [
      'Defeat savanna predators threatening the salt caravans.',
      'Commune at the Timbuktu Manuscript Well Shrine.',
      'Clear storm-kin and royal spears in the south.',
      'Defeat Mansa Tariq in Soulbound Chronicles.',
      'Prove yourself against Apedemak, Lion of Kush.',
    ],
  },
  {
    id: 'zq_africa_makhado',
    npcName: 'Warden Makhado',
    npcTitle: 'Great Zimbabwe Mason · Central Africa',
    biome: 'africa',
    sprite: 'zimbabwe_stone_guardian',
    tierBias: 7,
    greeting: 'Ancient dry-stone walls tremble above the gorge. Stand with our masons.',
    completionText: 'Not a single monolith shall fall while you walk Pangaea!',
    bossId: 'nyaminyami_boss',
    bossLabel: 'Nyaminyami',
    obeliskNodeId: 'ob-africa',
    chestNodeId: 'chest-africa-caravan',
    stageTitles: ['Guard the Quarry', 'Awaken the Great Obelisk', 'Clear the Gorge', 'Retrieve the Caravan Chest', 'Appease Nyaminyami'],
    stageStories: [
      'Repel rogue stone guardians at the quarry rim.',
      'Awaken the Great Zimbabwe Monolith Obelisk.',
      'Defeat threats across the southern cliffs.',
      'Recover the Trans-Saharan Caravan Chest.',
      'Confront Nyaminyami of the roaring river.',
    ],
  },
  {
    id: 'zq_asia_chanakya',
    npcName: 'Sage Chanakya',
    npcTitle: 'Stepwell Strategist · Asia',
    biome: 'asia',
    sprite: 'monk_t3_jade_acolyte',
    tierBias: 7,
    greeting: 'Along the Silk Road and monsoon stepwells, drought-serpents hoard the sacred rains.',
    completionText: 'Wisdom and monsoon waters flow freely across every highway!',
    bossId: 'vrtra_boss',
    bossLabel: 'Vritra',
    shrineNodeId: 'sh-asia',
    duelistId: 'duelist-asia',
    duelistLabel: 'Aryabhata of Nalanda',
    stageTitles: ['Open the Stepwell Stairs', 'Draw from the Lotus Shrine', 'Clear the Silk Pass', 'Challenge Aryabhata', 'Slay Vritra'],
    stageStories: [
      'Clear yakshas and astral nagas around the stepwell.',
      'Meditate at the Asian Lotus Shrine.',
      'Defeat riders and duelists along the Silk Road.',
      'Best Aryabhata of Nalanda in Soulbound Chronicles.',
      'Defeat Vritra to loose the monsoon rains.',
    ],
  },
  {
    id: 'zq_asia_fuhao',
    npcName: 'General Fu Hao',
    npcTitle: 'Nine Cauldron Commander · Asia',
    biome: 'asia',
    sprite: 'jade_general',
    tierBias: 8,
    greeting: 'Terracotta columns march untethered from the high passes—help me restore command.',
    completionText: 'Nine bronze cauldrons chime victory in your honor, commander.',
    bossId: 'jiuding_general_boss',
    bossLabel: 'Jiuding General',
    obeliskNodeId: 'ob-asia',
    chestNodeId: 'chest-asia-steppe',
    stageTitles: ['Break the Vanguard', 'Awaken the Silk Obelisk', 'Smash the Jade Patrols', 'Claim the Steppe Coffer', 'Defeat the Jiuding General'],
    stageStories: [
      'Shatter the outer terracotta pickets.',
      'Awaken the Asian Obelisk.',
      'Rout armoured cataphracts across the plateau.',
      'Open the Silk-Road Bronze Strongbox.',
      'Duels await—overthrow the Jiuding General.',
    ],
  },
  {
    id: 'zq_japan_himiko',
    npcName: 'Queen Himiko',
    npcTitle: 'Yamatai Oracle · Japan',
    biome: 'japan',
    sprite: 'duelist_kurama_onmyo',
    tierBias: 8,
    greeting: 'Cherry petals drift past darkened torii gates. Assist our shrine maidens of Yamatai.',
    completionText: 'Mount Fuji glows crimson at dawn—Japan bows to your spirit!',
    bossId: 'yamata_orochi_boss',
    bossLabel: 'Yamata-no-Orochi',
    shrineNodeId: 'sh-japan',
    duelistId: 'duelist-japan',
    duelistLabel: 'Abe no Seimei',
    stageTitles: ['Purify the Torii Path', 'Pray at Sakura Shrine', 'Subdue Oni & Tengu', 'Outwit Abe no Seimei', 'Slay Yamata-no-Orochi'],
    stageStories: [
      'Calm restless clay dogu and shrine shadows.',
      'Visit the Japanese Cherry Blossom Shrine.',
      'Defeat oni and tengu roaming Mount Fuji.',
      'Challenge Abe no Seimei in Soulbound Chronicles.',
      'Sever the eight heads of Yamata-no-Orochi.',
    ],
  },
  {
    id: 'zq_aus_tjilbruke',
    npcName: 'Elder Tjilbruke',
    npcTitle: 'Ochre Songline Keeper · Australia',
    biome: 'australia',
    sprite: 'duelist_dreamtime_sovereign',
    tierBias: 9,
    greeting: 'Walk gently on red sand, traveler. The Songline echoes through every billabong.',
    completionText: 'The ochre earth remembers your footsteps with warmth.',
    bossId: 'baiame_avatar_boss',
    bossLabel: 'Baiame Avatar',
    shrineNodeId: 'sh-aus',
    duelistId: 'duelist-aus',
    duelistLabel: 'Kaelen of Uluru',
    stageTitles: ['Walk the Red Sand', 'Rest at the Billabong Shrine', 'Guard the Ochre Ridge', 'Challenge Kaelen of Uluru', 'Face Baiame’s Trial'],
    stageStories: [
      'Subdue fierce dingoes and bunyips by the waterhole.',
      'Commune at the Australian Billabong Shrine.',
      'Clear red-ridge titans across the outback.',
      'Best Kaelen of Uluru in Soulbound Chronicles.',
      'Stand firm in Baiame Avatar’s sacred trial.',
    ],
  },
  {
    id: 'zq_aus_waramurungundi',
    npcName: 'Custodian Mirri',
    npcTitle: 'Rainbow Basin Guardian · Australia',
    biome: 'australia',
    sprite: 'wandjina_spirit',
    tierBias: 10,
    greeting: 'The Rainbow Serpent coils beneath Uluru’s shadow. Only the stoutest hero survives its wake.',
    completionText: 'You carry the storm-rainbow safely across the world’s edge!',
    bossId: 'yurlunggur_boss',
    bossLabel: 'Yurlunggur',
    obeliskNodeId: 'ob-aus',
    chestNodeId: 'chest-aus-billabong',
    stageTitles: ['Follow the Songline', 'Awaken Uluru Obelisk', 'Master the Red Outback', 'Recover the Songline Chest', 'Confront Yurlunggur'],
    stageStories: [
      'Clear apex rock-art shadows from the basin.',
      'Awaken the Uluru Obelisk.',
      'Survive high-tier guardians of the red desert.',
      'Claim the Ochre Songline Strongbox.',
      'Defeat Yurlunggur, Rainbow Serpent of the Dreamtime.',
    ],
  },
  {
    id: 'zq_greece_eurycleia',
    npcName: 'Eurycleia',
    npcTitle: 'Atlantean Harbor Elder · Atlantis (T1–T3 Isles)',
    biome: 'ancient_greece',
    sprite: 'greece_athenian_strategos',
    tierBias: 3,
    greeting: 'Welcome across the Aegean Rift! Sunken hoplites and abyssal tide-callers guard the coral plazas of Atlantis.',
    completionText: 'Poseidon’s tides part before you—wear the Atlantean Strategos crest across every sunken isle!',
    bossId: 'greek_boss_t3_palladium',
    bossLabel: 'Orichalcum Palladium',
    shrineNodeId: 'sh-greece-ithaca',
    duelistId: 'duelist-greece',
    duelistLabel: 'Nikias of Atlantis',
    finalSkinId: 'greece_athenian_strategos',
    finalSkinName: 'Athenian Strategos Skin',
    stageTitles: ['Clear Outer Marble Plaza', 'Orichalcum Basin Spring', 'Sail the Sunken Aqueducts', 'Best Nikias of Atlantis', 'Test the Orichalcum Palladium'],
    stageStories: [
      'Drive Abyssal Hoplites and coral sirens from the Outer Marble Plaza landing.',
      'Receive blessing at the Orichalcum Basin Spring on the Outer Plaza.',
      'Clear sunken guardians across the Fractured Aqueduct Terrace and Grand Orichalcum Forum.',
      'Defeat Nikias of Atlantis in Soulbound Chronicles.',
      'Defeat the Orichalcum Palladium on the Tier 3 Grand Orichalcum Forum!',
    ],
  },
  {
    id: 'zq_greece_chiron',
    npcName: 'Chiron the Centaur',
    npcTitle: 'Trainer of Heroes · Atlantis (T4–T10 Isles)',
    biome: 'ancient_greece',
    sprite: 'chiron_centaur_sage',
    tierBias: 6,
    greeting: 'Hold fast, hero. From the Abyssal Hoplite Causeway to Poseidon’s Sunken Palace, only true discipline endures.',
    completionText: 'Not even Heracles stood taller! Claim the Nemean Champion hide with honor.',
    bossId: 'greek_boss_t6_nemean_lion',
    bossLabel: 'Orichalcum Sea-Lion',
    obeliskNodeId: 'ob-greece-delos',
    chestNodeId: 'chest-greece-sparta',
    finalSkinId: 'greece_nemean_champion',
    finalSkinName: 'Nemean Champion Skin',
    stageTitles: ['Trial of Discipline', 'Fractured Aqueduct Obelisk', 'Slay the Abyssal Beasts', 'Open the Hoplite Coffer', 'Best the Orichalcum Sea-Lion'],
    stageStories: [
      'Vanquish harpies, spartoi, and bronze beasts across the sunken archipelago.',
      'Awaken the Fractured Aqueduct Obelisk or Flooded Vault Stele.',
      'Prove your endurance against mythic Atlantean reef guardians.',
      'Claim the Abyssal Hoplite Coffer on Tier 5 Abyssal Hoplite Causeway.',
      'Defeat the impenetrable Orichalcum Sea-Lion in the Tier 6 Coral-Reef Amphitheater!',
    ],
  },
];

// Keep Sibyl Octavia's stage 4 aligned with chest-southern-europe-forum (real chest in Southern Europe)
const sibylSpec = ZONE_QUEST_SPECS.find((s) => s.id === 'zq_seurope_sibyl');
if (sibylSpec) {
  sibylSpec.chestNodeId = 'chest-southern-europe-forum';
  sibylSpec.stageStories[3] = 'Open the Senate Treasury Strongbox in the Roman Forum.';
}

export const ZONE_QUEST_NPCS: ZoneQuestNpcDef[] = ZONE_QUEST_SPECS.map((spec) => {
  const def = makeFiveStageZoneQuest(spec);
  if (spec.id === 'zq_seurope_sibyl') {
    def.stages[3] = {
      ...def.stages[3],
      eventKind: 'chest',
      targetNodeId: 'chest-southern-europe-forum',
      objectiveText: 'Open the Senate Treasury Strongbox in Southern Europe',
    };
  }
  return def;
});

export const ZONE_QUEST_NPCS_BY_ID: Record<string, ZoneQuestNpcDef> = Object.fromEntries(
  ZONE_QUEST_NPCS.map((q) => [q.id, q])
);

export function getZoneQuestDef(questId: string): ZoneQuestNpcDef | undefined {
  return ZONE_QUEST_NPCS_BY_ID[questId];
}

export function getZoneQuestState(hero: HeroBuildState, questId: string): ZoneQuestProgressState {
  const raw = hero.zoneQuests?.[questId];
  if (!raw) {
    return { accepted: false, stage: 1, progress: 0, completed: false };
  }
  return {
    accepted: Boolean(raw.accepted),
    stage: Math.max(1, Math.min(5, Math.floor(raw.stage || 1))),
    progress: Math.max(0, Math.floor(raw.progress || 0)),
    completed: Boolean(raw.completed),
  };
}

export function isZoneStageRetroactivelySatisfied(
  hero: HeroBuildState,
  stage: ZoneQuestStage
): boolean {
  if (stage.eventKind === 'boss' && stage.targetEnemyId) {
    return (hero.defeatedBossIds ?? []).includes(stage.targetEnemyId);
  }
  if (stage.eventKind === 'duel' && stage.targetDuelistId) {
    return (hero.duelistWins?.[stage.targetDuelistId] ?? 0) > 0;
  }
  if (stage.eventKind === 'shrine' && stage.targetNodeId) {
    return (hero.unlockedShrineIds ?? []).includes(stage.targetNodeId);
  }
  if (stage.eventKind === 'obelisk' && stage.targetNodeId) {
    return (hero.activatedObeliskIds ?? []).includes(stage.targetNodeId);
  }
  if (stage.eventKind === 'chest' && stage.targetNodeId) {
    return (hero.openedChestIds ?? []).includes(stage.targetNodeId);
  }
  return false;
}

function applyZoneStageReward(
  hero: HeroBuildState,
  stage: ZoneQuestStage
): { hero: HeroBuildState; xpGained: number; leveledUpTo?: number } {
  const prevGrind = hero.grind ?? {
    totalSteps: 0,
    enemiesSlain: 0,
    synergiesDetonated: 0,
    ancestralEchoesTriggered: 0,
    damageDealtTotal: 0,
    shrinesVisited: 0,
    apepSlainCount: 0,
    talosSlainCount: 0,
    goldEarnedTotal: 0,
    mapExploredPct: 0,
  };
  const xpGained = Math.max(0, Math.round(stage.rewardXp ?? 0));
  const xpResult = applyXpGain(hero.level, hero.xp, xpGained);
  const nextTier = Math.max(hero.tier, getTierForLevel(xpResult.newLevel));

  return {
    xpGained,
    leveledUpTo: xpResult.levelsGained > 0 ? xpResult.newLevel : undefined,
    hero: {
      ...hero,
      level: xpResult.newLevel,
      tier: nextTier,
      xp: xpResult.newXp,
      gold: hero.gold + stage.rewardGold,
      souls: (hero.souls ?? 0) + stage.rewardSouls,
      potions: hero.potions + (stage.rewardPotions ?? 0),
      manaPotions: (hero.manaPotions ?? 0) + (stage.rewardManaPotions ?? 0),
      bossRunes: (hero.bossRunes ?? 0) + (stage.rewardBossRunes ?? 0),
      grind: {
        ...prevGrind,
        goldEarnedTotal: (prevGrind.goldEarnedTotal ?? 0) + stage.rewardGold,
      },
    },
  };
}

export function isZoneQuestReadyToTurnIn(hero: HeroBuildState, questId: string): boolean {
  const def = ZONE_QUEST_NPCS_BY_ID[questId];
  if (!def) return false;
  const cur = getZoneQuestState(hero, questId);
  if (!cur.accepted || cur.completed) return false;
  const stageDef = def.stages[cur.stage - 1];
  if (!stageDef) return false;
  return cur.progress >= stageDef.targetCount || isZoneStageRetroactivelySatisfied(hero, stageDef);
}

export function getZoneQuestIndicatorState(
  hero: HeroBuildState,
  questId: string
): QuestIndicatorState {
  const cur = getZoneQuestState(hero, questId);
  if (cur.completed) return 'completed';
  if (!cur.accepted) return 'available';
  if (isZoneQuestReadyToTurnIn(hero, questId)) return 'ready_to_turn_in';
  return 'in_progress';
}

export function getVanHelsingIndicatorState(hero: HeroBuildState): QuestIndicatorState {
  const vh = hero.vanHelsingQuest;
  if (vh?.completed) return 'completed';
  if (!vh?.accepted) return 'available';
  if ((vh.vampiresSlain ?? 0) >= VAN_HELSING_QUEST_REQUIREMENT) return 'ready_to_turn_in';
  return 'in_progress';
}

export function getTaweretIndicatorState(hero: HeroBuildState): QuestIndicatorState {
  const done =
    Boolean(hero.taweretTutorial?.completed) ||
    Boolean(hero.unlockedShrineIds?.includes('taweret-onboarding'));
  if (done) return 'completed';
  const tut = hero.taweretTutorial;
  const started = Boolean(
    tut?.openedStatusPage ||
      tut?.inspectedGearOrSkills ||
      tut?.drillBasicAttack ||
      tut?.drillCompleted ||
      tut?.inspectedStrongholdWings ||
      tut?.openedEncyclopaedia ||
      tut?.openedRealmPortal
  );
  if (!started) return 'available';
  if (tut?.drillCompleted && tut?.openedEncyclopaedia) return 'ready_to_turn_in';
  return 'in_progress';
}

export function getForgeMasterIndicatorState(hero: HeroBuildState): QuestIndicatorState {
  if (!hero.buildGuide?.spokeToLondiniumForgeMaster) return 'available';
  return 'completed';
}

export function getHorsemanIndicatorState(hero: HeroBuildState): QuestIndicatorState {
  const active = getActiveCampaignQuest(hero);
  if (active.isComplete(hero)) return 'completed';
  if (
    hero.tier >= 10 &&
    hero.paleBastionQuest?.visitedWings &&
    hero.paleBastionQuest?.visitedCrafting &&
    !hero.paleBastionQuest?.ascensionTrialCompleted
  ) {
    return 'ready_to_turn_in';
  }
  if ((hero.spokenHorsemanQuestIds ?? []).includes(active.id)) {
    return 'completed';
  }
  return hero.tier >= active.tierRequirement ? 'available' : 'in_progress';
}

export function getAquariusIndicatorState(hero: HeroBuildState): QuestIndicatorState {
  if (hero.astralSpireQuest?.completed) return 'completed';
  if (hero.tier < 10) return 'locked';
  if ((hero.gauntletHighestFloor ?? 0) >= 1) return 'ready_to_turn_in';
  return hero.astralSpireQuest?.spokeToAquarius ? 'in_progress' : 'available';
}

export function acceptZoneQuest(hero: HeroBuildState, questId: string): HeroBuildState {
  const def = ZONE_QUEST_NPCS_BY_ID[questId];
  if (!def) return hero;
  const cur = getZoneQuestState(hero, questId);
  if (cur.accepted) return hero;
  return {
    ...hero,
    zoneQuests: {
      ...(hero.zoneQuests ?? {}),
      [questId]: {
        accepted: true,
        stage: 1,
        progress: 0,
        completed: false,
      },
    },
  };
}

export function claimReadyZoneQuestStage(
  hero: HeroBuildState,
  questId: string
): { hero: HeroBuildState; claimedStage?: ZoneQuestStage; xpGained: number; leveledUpTo?: number } {
  const def = ZONE_QUEST_NPCS_BY_ID[questId];
  if (!def) return { hero, xpGained: 0 };
  const cur = getZoneQuestState(hero, questId);
  if (!cur.accepted || cur.completed) return { hero, xpGained: 0 };

  const stageDef = def.stages[cur.stage - 1];
  if (!stageDef) return { hero, xpGained: 0 };
  const ready =
    cur.progress >= stageDef.targetCount || isZoneStageRetroactivelySatisfied(hero, stageDef);
  if (!ready) return { hero, xpGained: 0 };

  const rewardResult = applyZoneStageReward(hero, stageDef);
  let nextHero = rewardResult.hero;
  const isFinal = cur.stage >= 5;
  nextHero = {
    ...nextHero,
    zoneQuests: {
      ...(nextHero.zoneQuests ?? {}),
      [questId]: {
        accepted: true,
        stage: isFinal ? 5 : cur.stage + 1,
        progress: isFinal ? stageDef.targetCount : 0,
        completed: isFinal,
      },
    },
    // Auto-clear tracked pin if the full 5-stage quest line just completed
    trackedQuestId:
      isFinal && nextHero.trackedQuestId === questId ? null : nextHero.trackedQuestId,
  };
  return {
    hero: nextHero,
    claimedStage: stageDef,
    xpGained: rewardResult.xpGained,
    leveledUpTo: rewardResult.leveledUpTo,
  };
}

export function advanceZoneQuestsOnEvent(
  hero: HeroBuildState,
  event: ZoneQuestEvent
): {
  hero: HeroBuildState;
  notices: { category: 'loot' | 'system'; title: string; detail: string }[];
} {
  const zqMap = hero.zoneQuests;
  if (!zqMap) return { hero, notices: [] };

  let nextHero = hero;
  const notices: { category: 'loot' | 'system'; title: string; detail: string }[] = [];

  for (const questId of Object.keys(zqMap)) {
    const def = ZONE_QUEST_NPCS_BY_ID[questId];
    if (!def) continue;
    const state = getZoneQuestState(nextHero, questId);
    if (!state.accepted || state.completed) continue;

    const stage = def.stages[state.stage - 1];
    if (!stage) continue;

    // Already waiting for player turn-in; don't re-notify on extra kills
    if (state.progress >= stage.targetCount) continue;

    let matches = false;
    if (stage.eventKind === event.kind) {
      if (event.kind === 'kill') {
        matches = !stage.targetBiome || !event.biome || stage.targetBiome === event.biome;
      } else if (event.kind === 'boss') {
        matches =
          (!stage.targetEnemyId || stage.targetEnemyId === event.enemyId) &&
          (!stage.targetBiome || !event.biome || stage.targetBiome === event.biome);
      } else if (event.kind === 'duel') {
        matches =
          (!stage.targetDuelistId || stage.targetDuelistId === event.duelistId) &&
          (!stage.targetBiome || !event.biome || stage.targetBiome === event.biome);
      } else if (event.kind === 'portal') {
        matches = !event.targetMap || event.targetMap === 'ancient_greece';
      } else {
        matches =
          (!stage.targetNodeId || stage.targetNodeId === event.nodeId) ||
          (!stage.targetBiome || !event.biome || stage.targetBiome === event.biome);
      }
    }

    if (!matches) continue;

    const nextProgress = Math.min(stage.targetCount, state.progress + 1);
    nextHero = {
      ...nextHero,
      zoneQuests: {
        ...(nextHero.zoneQuests ?? {}),
        [questId]: {
          ...state,
          progress: nextProgress,
        },
      },
    };

    if (nextProgress >= stage.targetCount) {
      notices.push({
        category: 'loot',
        title: `Ready to Turn In: ${def.npcName} (Stage ${stage.stageNumber}/5)`,
        detail: `${stage.title} complete! Return to ${def.npcName} or open your Quest Tracker to claim ${stage.rewardLabel}.`,
      });
    }
  }

  return { hero: nextHero, notices };
}

export interface TrackedQuestHudSnapshot {
  questId: string;
  kind: 'zone' | 'van_helsing' | 'campaign';
  title: string;
  subtitle: string;
  giverName: string;
  regionLabel: string;
  sprite: SpriteKey;
  objectiveText: string;
  currentCount: number;
  targetCount: number;
  progressPct: number;
  isReadyToTurnIn: boolean;
  isCompleted: boolean;
  accentHex: string;
}

export function resolveTrackedQuestHudSnapshot(
  hero: HeroBuildState,
  trackedQuestId?: string | null
): TrackedQuestHudSnapshot | null {
  const id = trackedQuestId ?? hero.trackedQuestId ?? null;
  if (!id) return null;

  // 1. Regional 5-Stage Zone Quest
  const zDef = ZONE_QUEST_NPCS_BY_ID[id];
  if (zDef) {
    const st = getZoneQuestState(hero, id);
    const biome = BIOMES[zDef.biome];
    const stageDef = zDef.stages[Math.min(4, Math.max(0, st.stage - 1))];
    const retroReady = !st.completed && st.accepted && isZoneStageRetroactivelySatisfied(hero, stageDef);
    const cur = st.completed
      ? stageDef.targetCount
      : retroReady
        ? stageDef.targetCount
        : Math.min(stageDef.targetCount, st.progress);
    const target = Math.max(1, stageDef.targetCount);
    const ready = !st.completed && st.accepted && cur >= target;

    return {
      questId: id,
      kind: 'zone',
      title: `${zDef.npcName}: ${stageDef.title}`,
      subtitle: st.completed ? 'All 5 Stages Complete' : `Stage ${st.stage}/5`,
      giverName: zDef.npcName,
      regionLabel: biome?.countryLabel ?? zDef.npcTitle,
      sprite: zDef.sprite,
      objectiveText: !st.accepted
        ? `Speak with ${zDef.npcName} to accept Stage 1`
        : ready
          ? `Turn in to ${zDef.npcName} to claim rewards`
          : stageDef.objectiveText,
      currentCount: cur,
      targetCount: target,
      progressPct: Math.min(100, Math.round((cur / target) * 100)),
      isReadyToTurnIn: ready,
      isCompleted: st.completed,
      accentHex: biome?.accentHex ?? '#F59E0B',
    };
  }

  // 2. Van Helsing Crimson Covenant
  if (id === VAN_HELSING_BLOOD_MAGE_QUEST.id || id === 'van_helsing') {
    const vh = hero.vanHelsingQuest;
    const completed = Boolean(vh?.completed);
    const cur = completed
      ? VAN_HELSING_QUEST_REQUIREMENT
      : Math.min(VAN_HELSING_QUEST_REQUIREMENT, vh?.vampiresSlain ?? 0);
    const ready = !completed && Boolean(vh?.accepted) && cur >= VAN_HELSING_QUEST_REQUIREMENT;
    return {
      questId: VAN_HELSING_BLOOD_MAGE_QUEST.id,
      kind: 'van_helsing',
      title: VAN_HELSING_BLOOD_MAGE_QUEST.title,
      subtitle: 'Eastern Europe Vampire Hunt',
      giverName: 'Abraham Van Helsing',
      regionLabel: `Eastern Europe · ${VAN_HELSING_POS_LABEL}`,
      sprite: 'npc_van_helsing',
      objectiveText: ready
        ? 'Return to Van Helsing (+2,500 XP · 2,000g · 900 Souls · 2 Runes)'
        : `Slay Vampires in Eastern Europe & Russia`,
      currentCount: cur,
      targetCount: VAN_HELSING_QUEST_REQUIREMENT,
      progressPct: Math.min(100, Math.round((cur / VAN_HELSING_QUEST_REQUIREMENT) * 100)),
      isReadyToTurnIn: ready,
      isCompleted: completed,
      accentHex: '#F87171',
    };
  }

  // 3. Campaign Quest
  const cQuest = CAMPAIGN_QUESTS.find((q) => q.id === id);
  if (cQuest) {
    const done = cQuest.isComplete(hero);
    const prog = getCampaignQuestProgress(cQuest, hero);
    const sprite: SpriteKey =
      cQuest.questGiver === 'taweret'
        ? 'taweret_hippo_goddess'
        : cQuest.questGiver === 'forge_master'
          ? 'warrior_t4_centurion'
          : 'death_fourth_horseman';
    return {
      questId: cQuest.id,
      kind: 'campaign',
      title: cQuest.title,
      subtitle: `Campaign · Tier ${cQuest.tierRequirement}`,
      giverName:
        cQuest.questGiver === 'taweret'
          ? 'Taweret'
          : cQuest.questGiver === 'forge_master'
            ? 'Forge Master'
            : '4th Horseman',
      regionLabel: TIER_HORSEMAN_LOCATIONS[cQuest.tierRequirement]?.regionName ?? 'Pangaea',
      sprite,
      objectiveText: cQuest.objective,
      currentCount: prog.current,
      targetCount: prog.target,
      progressPct: Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100)),
      isReadyToTurnIn: false,
      isCompleted: done,
      accentHex: cQuest.questGiver === 'taweret' ? '#2DD4BF' : '#D4A24C',
    };
  }

  return null;
}

export interface TrackedQuestCompassTarget {
  questId: string;
  kind: 'horseman' | 'campaign' | 'van_helsing' | 'zone';
  mapKind: 'world' | 'ancient_greece';
  giverName: string;
  townId?: string;
  townName?: string;
  worldX: number;
  worldY: number;
  overworldPortalX?: number;
  overworldPortalY?: number;
  title: string;
  subtitle: string;
  overworldLabel: string;
  zoneExitLabel: string;
  inTownLabel: string;
  nodeId?: string;
  zoneQuestId?: string;
  townNpcRoles?: TownNpcRole[];
  fillRgba: string;
  borderHex: string;
  arrowHex: string;
  textHex: string;
  atlasBadgeText: string;
}

export function resolveTrackedQuestCompassTarget(
  hero: HeroBuildState
): TrackedQuestCompassTarget | null {
  const id = hero.trackedQuestId ?? null;
  if (!id) return null;

  // 1. 4th Horseman Campaign Quest (only when explicitly pinned)
  if (isHorsemanQuestId(id)) {
    const cQuest = CAMPAIGN_QUESTS.find((q) => q.id === id);
    const mappedTownId = HORSEMAN_TOWN_BY_QUEST_ID[id] ?? 'town_londinium';
    const town = SAFE_TOWNS.find((t) => t.id === mappedTownId) ?? SAFE_TOWNS[0];
    const regionName = BIOMES[town.biomeId]?.countryLabel ?? town.subtitle;
    return {
      questId: id,
      kind: 'horseman',
      mapKind: 'world',
      giverName: '4th Horseman',
      townId: town.id,
      townName: town.name,
      worldX: town.centerX,
      worldY: town.centerY,
      title: `Death · 4th Horseman (${town.name})`,
      subtitle: `${cQuest?.title ?? 'Horseman Charge'} — ${cQuest?.objective ?? ''} (${regionName})`,
      overworldLabel: `4th Horseman · ${town.name}`,
      zoneExitLabel: `Death → ${town.name}`,
      inTownLabel: 'Death · 4th Horseman',
      townNpcRoles: ['horseman_envoy', 'bastion_death_throne'],
      fillRgba: 'rgba(20, 14, 7, 0.92)',
      borderHex: 'rgba(251, 191, 36, 0.92)',
      arrowHex: '#FBBF24',
      textHex: '#FDE68A',
      atlasBadgeText: 'IV',
    };
  }

  // 2. Forge Master of Londinium
  if (id === STARTING_FORGE_MASTER_QUEST_ID) {
    const town = SAFE_TOWNS.find((t) => t.id === 'town_londinium') ?? SAFE_TOWNS[0];
    return {
      questId: id,
      kind: 'campaign',
      mapKind: 'world',
      giverName: 'Forge Master',
      townId: town.id,
      townName: town.name,
      worldX: town.centerX,
      worldY: town.centerY,
      title: `Forge Master · ${town.name}`,
      subtitle: 'Enter Londinium and speak with the Forge Master at the Anvil.',
      overworldLabel: `Forge Master · ${town.name}`,
      zoneExitLabel: `Forge Master → ${town.name}`,
      inTownLabel: 'Forge Master',
      townNpcRoles: ['rune_forge'],
      fillRgba: 'rgba(22, 16, 10, 0.92)',
      borderHex: 'rgba(212, 162, 76, 0.92)',
      arrowHex: '#F59E0B',
      textHex: '#F6E2B3',
      atlasBadgeText: '★',
    };
  }

  // 3. Taweret Onboarding
  if (id === 'quest_t0_onboarding') {
    const town = SAFE_TOWNS.find((t) => t.id === 'town_londinium') ?? SAFE_TOWNS[0];
    return {
      questId: id,
      kind: 'campaign',
      mapKind: 'world',
      giverName: 'Taweret',
      townId: town.id,
      townName: town.name,
      worldX: town.centerX,
      worldY: town.centerY,
      title: `Taweret · ${town.name}`,
      subtitle: 'Speak with Taweret in Londinium Safe Town to complete onboarding.',
      overworldLabel: `Taweret · ${town.name}`,
      zoneExitLabel: `Taweret → ${town.name}`,
      inTownLabel: 'Taweret',
      nodeId: 'taweret-onboarding',
      townNpcRoles: ['guide_taweret'],
      fillRgba: 'rgba(9, 22, 24, 0.92)',
      borderHex: 'rgba(45, 212, 191, 0.92)',
      arrowHex: '#2DD4BF',
      textHex: '#99F6E4',
      atlasBadgeText: '★',
    };
  }

  // 4. Van Helsing Crimson Covenant
  if (id === VAN_HELSING_BLOOD_MAGE_QUEST.id || id === 'van_helsing') {
    const town = SAFE_TOWNS.find((t) => t.id === 'town_vladivostok');
    const worldX = VAN_HELSING_NODE?.x ?? town?.centerX ?? scaleWorldCoord(128);
    const worldY = VAN_HELSING_NODE?.y ?? town?.centerY ?? scaleWorldCoord(26);
    return {
      questId: VAN_HELSING_BLOOD_MAGE_QUEST.id,
      kind: 'van_helsing',
      mapKind: 'world',
      giverName: 'Van Helsing',
      townId: town?.id ?? 'town_vladivostok',
      townName: town?.name ?? 'Vladivostok',
      worldX,
      worldY,
      title: `Van Helsing · ${VAN_HELSING_POS_LABEL}`,
      subtitle: VAN_HELSING_BLOOD_MAGE_QUEST.objective,
      overworldLabel: `Van Helsing · ${town?.name ?? 'Vladivostok'}`,
      zoneExitLabel: `Van Helsing → ${town?.name ?? 'Vladivostok'}`,
      inTownLabel: 'Van Helsing',
      nodeId: 'van-helsing-quest',
      fillRgba: 'rgba(28, 10, 14, 0.92)',
      borderHex: 'rgba(248, 113, 113, 0.92)',
      arrowHex: '#F87171',
      textHex: '#FECACA',
      atlasBadgeText: '★',
    };
  }

  // 5. Regional 5-Stage Zone Quest
  const zDef = ZONE_QUEST_NPCS_BY_ID[id];
  if (zDef) {
    const worldNode = WORLD_NODES.find((n) => n.zoneQuestId === id);
    const greeceNode = GREECE_NODES.find((n) => n.zoneQuestId === id);
    const hostingTown = SAFE_TOWNS.find((t) => t.questNpcId === id);
    const greecePortal = WORLD_NODES.find(
      (n) => n.kind === 'portal' && n.portalTargetMap === 'ancient_greece'
    );
    const mapKind: 'world' | 'ancient_greece' = greeceNode ? 'ancient_greece' : 'world';
    const targetNode = greeceNode ?? worldNode;
    const worldX = targetNode?.x ?? hostingTown?.centerX ?? scaleWorldCoord(90);
    const worldY = targetNode?.y ?? hostingTown?.centerY ?? scaleWorldCoord(24);
    const st = getZoneQuestState(hero, id);
    const stageDef = zDef.stages[Math.min(4, Math.max(0, st.stage - 1))];
    const biome = BIOMES[zDef.biome];
    const accent = biome?.accentHex ?? '#F59E0B';
    const regionLabel = biome?.countryLabel ?? zDef.npcTitle;

    return {
      questId: id,
      kind: 'zone',
      mapKind,
      giverName: zDef.npcName,
      townId: hostingTown?.id,
      townName: hostingTown?.name ?? regionLabel,
      worldX,
      worldY,
      overworldPortalX: mapKind === 'ancient_greece' ? greecePortal?.x : undefined,
      overworldPortalY: mapKind === 'ancient_greece' ? greecePortal?.y : undefined,
      title: `${zDef.npcName} (${regionLabel})`,
      subtitle: `Stage ${st.stage}/5: ${stageDef.objectiveText}`,
      overworldLabel: `${zDef.npcName} · ${regionLabel}`,
      zoneExitLabel: `${zDef.npcName} → ${hostingTown?.name ?? 'World'}`,
      inTownLabel: zDef.npcName,
      nodeId: targetNode?.id,
      zoneQuestId: id,
      fillRgba: 'rgba(13, 18, 28, 0.92)',
      borderHex: accent,
      arrowHex: accent,
      textHex: '#F8FAFC',
      atlasBadgeText: '★',
    };
  }

  return null;
}



