import type { HeroBuildState, TaweretTutorialState } from '../types/game';
import type { ArchetypeId } from './classData';
import { CRIMSON_MOON_DLC_ENABLED } from './classCodexData';

export type EncyclopediaChapterId =
  | 'hud_controls'
  | 'stats_mitigation'
  | 'classes_ascensions'
  | 'combat_statuses'
  | 'gear_crafting'
  | 'companions_summons'
  | 'stronghold_realms'
  | 'live_events_seasons';

export type EncyclopediaCatalogTabRef =
  | 'guide'
  | 'tiers'
  | 'classes'
  | 'skills'
  | 'damage_types'
  | 'weapons'
  | 'zone_sets'
  | 'constellation'
  | 'effects'
  | 'pets'
  | 'bestiary'
  | 'landmarks'
  | 'live_events';

export interface EncyclopediaChapterDefinition {
  id: EncyclopediaChapterId;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  accentHex: string;
  badgeText: string;
  summary: string;
  keyTakeaways: string[];
  featuredArticleIds: string[];
  relatedCatalogTab?: EncyclopediaCatalogTabRef;
}

export interface EncyclopediaGlossaryEntry {
  id: string;
  title: string;
  letter: string;
  chapterId: EncyclopediaChapterId;
  category:
    | 'HUD & Controls'
    | 'Stats & Formula'
    | 'Classes & Resources'
    | 'Combat & Status'
    | 'Gear & Crafting'
    | 'Companions'
    | 'Stronghold & Realms'
    | 'Live Events & Seasons';
  shortTag: string;
  summary: string;
  bullets: string[];
  formulaLine?: string;
  keywords: string[];
  relatedIds: string[];
  deepLink?: {
    tab: EncyclopediaCatalogTabRef;
    effectId?: string;
    classArchetype?: ArchetypeId;
    label: string;
  };
}

export const ENCYCLOPEDIA_MANUAL_CHAPTERS: EncyclopediaChapterDefinition[] = [
  {
    id: 'hud_controls',
    order: 1,
    title: 'HUD, Controls & Navigation',
    shortTitle: 'HUD & Controls',
    subtitle: 'Radial hub, STATUS medallion, keyboard shortcuts & Desktop/Tablet/Mobile UI scaling',
    accentHex: '#38BDF8',
    badgeText: 'Chapter 1',
    summary:
      'Master every button around the screen: move across Europe & Ancient Greece, open the central STATUS medallion for live stat breakdowns, launch the Encyclopedia anytime with H or F1, and tailor HUD scale for Desktop, Tablet, or Mobile.',
    keyTakeaways: [
      'Radial Player Hub places the central STATUS medallion at the heart of your menu — tap it for full Stat Ledger formulas, dynamic Lineage resource tracking, and loadout overviews.',
      'Press H or F1 on keyboard (or tap the Tome icon in the top-right HUD / STATUS header) to jump into this Encyclopedia from anywhere — inputs safely ignore shortcuts while typing.',
      'Activity-Based Loadouts let you swap between Overworld Farming, Dungeon/Gauntlet, World Boss/Raid, and PvP/Duel setups—including equipment, skills, companions, and Horoscope socket presets—in one tap.',
      'Quest Markers & Tracking pin active story, zone, or seasonal quests to your HUD objective compass and display crisp overworld markers above quest NPCs and landmarks.',
      'Open Settings -> UI to switch between Desktop, Tablet, and Mobile layouts plus HUD scale without restarting your session.',
    ],
    featuredArticleIds: [
      'radial_hub_status',
      'activity_loadouts',
      'quest_markers_tracking',
      'card_duels_guide',
      'shortcuts_navigation',
      'combat_hud_autoloot',
      'ui_scaling_modes',
    ],
    relatedCatalogTab: 'guide',
  },
  {
    id: 'stats_mitigation',
    order: 2,
    title: 'Stats, Mitigation & Damage Hierarchy',
    shortTitle: 'Stats & Math',
    subtitle: 'Defense vs. Resistance split, Crit caps, DoT rules & 8-step damage order',
    accentHex: '#F59E0B',
    badgeText: 'Chapter 2',
    summary:
      'Every point of HP, ATK, MAG, DEF, RES, SPD, and Crit feeds into one deterministic combat formula. Defense protects against Physical/Bleed/Poison and fuels Guard; Resistance protects against Magic/Elemental/Astral/Curse/Hex and scales Heal, Ward, and Cleanse.',
    keyTakeaways: [
      'Defense (DEF) mitigates Physical, Bleed, and Poison damage and scales Guard skills. Resistance (RES) mitigates Magic, Elemental, Astral, Curse, and Hex damage and scales Heal, Ward, and Cleanse.',
      'Armor/Resistance mitigation caps at 65% reduction; active Ward absorbs incoming hits up to 100% absorption depending on the Ward skill.',
      'Base Critical Chance is 3% for Warrior, Omnimancer, Warden, and Shadowmancer; 5% for Monk, Sword-Dancer, Exorcist, and Blood Mage; 6% for Skald; and 7% for Rogue. Base Lineage + Level Crit Damage Multiplier is capped at +10% (gear and affixes can push total Crit Multiplier higher), and DoT ticks can never crit.',
      'Outgoing -> Incoming Damage Hierarchy: Base -> Flat -> Proficiency (+25%) -> Player Buffs (+15%/+30%/+50%) -> Target Debuffs (+10%/+20%/+35%) -> Status & Crit -> Defense/Resistance -> Ward.',
    ],
    featuredArticleIds: [
      'damage_hierarchy',
      'defense_vs_resistance',
      'crit_and_dot_rules',
      'ward_and_guard',
      'core_attributes',
    ],
    relatedCatalogTab: 'effects',
  },
  {
    id: 'classes_ascensions',
    order: 3,
    title: `Lineages, Soul Skill Leveling & ${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} Ascensions`,
    shortTitle: 'Lineages & Ascensions',
    subtitle: `${CRIMSON_MOON_DLC_ENABLED ? 10 : 9} Lineages, Soul Skill Leveling (Ranks 1–5), 4-Skill Showcases & ${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} Ascensions`,
    accentHex: '#A78BFA',
    badgeText: 'Chapter 3',
    summary:
      `Character identity is governed by ${CRIMSON_MOON_DLC_ENABLED ? 10 : 9} distinct Lineages, Soul Skill Leveling (Ranks 1–5), and ${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} Ascensions (2 per Lineage), each with a dedicated 4-Skill Ascension Showcase.`,
    keyTakeaways: [
      CRIMSON_MOON_DLC_ENABLED
        ? '10 Lineages: Warrior (Bruiser), Omnimancer (Elementalist), Rogue (Saboteur), Warden (Shapeshifter), Monk (Physical Elementalist), Shadowmancer (Realmshifter), Sword-Dancer (Conjuration), Exorcist (Occult Banisher), Blood Mage (Sanguine Caster), and Skald (Rhythm Bruiser).'
        : '9 Lineages: Warrior (Bruiser), Omnimancer (Elementalist), Rogue (Saboteur), Warden (Shapeshifter), Monk (Physical Elementalist), Shadowmancer (Realmshifter), Sword-Dancer (Conjuration), Exorcist (Occult Investigator), and Skald (Rhythm Bruiser).',
      'Soul Skill Leveling (Ranks 1–5): Spend Souls to rank up Lineage skills and spells (150 -> 400 -> 950 -> 2,200 Souls) for +12%, +25%, +40%, and +60% Potency (+ Apex secondary effect at Rank 5), with +15% resource cast cost per rank.',
      CRIMSON_MOON_DLC_ENABLED
        ? 'Each of the 20 Ascensions unlocks a dedicated 4-Skill Ascension Showcase tailored to its mechanics (such as Harmonic Skald 4-slot polyphony chords, Iron-Horn Skald Reverse Tempo Counter-Chants, Elder Blood Mage Crimson Charge overflow, and Blood Ward Mage Bloodward).'
        : 'Each of the 18 Ascensions unlocks a dedicated 4-Skill Ascension Showcase tailored to its mechanics (such as Harmonic Skald 4-slot polyphony chords, Iron-Horn Skald Reverse Tempo Counter-Chants, Vessel of Grace 4-Sigil Sanctified Ward, and Vessel of Damnation 5-Sigil Hellfire Execution).',
      'Zodiac Astral Loom unifies the 12 real constellations across Physical, Magic, and Summon sky domains—starting with 1 Astral Point at your Lineage’s Origin Anchor Node and granting +1 Point per Tier reached (10 points total for now), plus Exclusive Doctrine Forks, 12 Keystones, and Horoscope Socket Slots.',
      `At the Altar of Ascension in The Pale Bastion, awaken 1 of ${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} Endgame Ascensions (2 per Lineage) and respec between siblings using Reaped Souls and Astral Dust.`,
    ],
    featuredArticleIds: [
      'zodiac_astral_loom',
      'eight_base_classes',
      'soul_skill_leveling',
      'class_resources',
      'elemental_triad',
      'flow_spirit_blades',
      'showcase_presets',
      'endgame_ascensions',
    ],
    relatedCatalogTab: 'classes',
  },
  {
    id: 'combat_statuses',
    order: 4,
    title: 'Combat, Status Effects & Elemental Synergies',
    shortTitle: 'Combat & Statuses',
    subtitle: 'Spell vs. Skill taxonomy, Oiled & elemental reactions, stepped 50%–1000% Ultimates',
    accentHex: '#EF4444',
    badgeText: 'Chapter 4',
    summary:
      'Separate an ability’s Classification (Magic Spell = MAG only vs. Physical Skill = ATK only vs. Support) from its emblem color and attack-type symbol. Prime enemies with statuses like Oiled, Wet, Burning, or Bleed to trigger devastating elemental synergies, and manage sustain strictly once Tier 3 disables post-combat auto-regen.',
    keyTakeaways: [
      'Strict Scaling Rule: Magic Spells never use ATK (MAG only) and Physical Skills never use MAG (ATK only)—unless an Ascension or equipped item explicitly overrides that rule.',
      'Damage-Type Icon Colors & Weapons: Physical (Yellow Sorbet — Hammer for Crush, Spear for Stab, Scimitar for Slash), Storm (Yellow), Air (Light Blue), Water (Deep Blue), Astral (Pink), Earth (Brown), Blood (Red), Hex (Purple), Poison (Lime Green), Holy (White & Gold), Fire (Orange), with split icons for multi-element or multi-physical skills.',
      'Attack-Type Icons: Cleave is reserved exclusively for Slashing skills (swiping weapon arc), Crush ties to AoE (downward pummel + shockwave), Pierce ties to 2×/3× Multi-Hit (colored arrowheads indicating each hit), and Chain uses a dedicated ricochet arc-and-nodes symbol.',
      'Post-Tier 2 No Auto-Regen: After Tier 2 (Tier 3+), stats no longer auto-regenerate after battles or between Gauntlet/Dungeon waves.',
    ],
    featuredArticleIds: [
      'spell_vs_skill_taxonomy',
      'post_tier2_no_regen',
      'oiled_and_synergies',
      'turn_order_and_ultimates',
      'status_effects_matrix',
    ],
    relatedCatalogTab: 'effects',
  },
  {
    id: 'gear_crafting',
    order: 5,
    title: 'Gear, Weapons, Runes & Crafting',
    shortTitle: 'Gear & Forge',
    subtitle: 'Weapon stat isolation, 0-Ward 1H rule, 80% Mythic Hybrid cap & Runic Affix Forge',
    accentHex: '#34D399',
    badgeText: 'Chapter 5',
    summary:
      'Equip weapons aligned to your scaling stat, balance Big vs. Small armor pieces for Defense and Resistance, chase Mythological Artifacts (including Sanguine Step, Boots of the Crimson Duelist), and reforge affixes at the Runic Affix Crafting Forge.',
    keyTakeaways: [
      'Standard Weapon Stat Split: Staffs & 1-Handed Wands grant Magic (MAG) only; Bows, Swords, and Daggers grant Attack (ATK) only.',
      'Main 1-Handed Weapons NEVER grant Ward — acquire Ward from Off-Hand Shields/Tomes/Focuses, Chest/Armor pieces, Runes, and Ward spells.',
      'Mythic & Ultra-Mythic Hybrid Cap: combined ATK + MAG hybrid damage scaling on a single Mythic/Ultra-Mythic item is capped at 80% per item.',
      'Big Armor (Chest/Legs/Shields) anchors high Defense & HP while Small Armor (Helm/Gloves/Boots/Jewelry) sharpens Resistance, Speed, and Crit.',
      'Visit the Runic Affix Crafting Forge in The Pale Bastion to lock prized affixes, reroll modifiers, and pair Support Runes with your equipped skills.',
    ],
    featuredArticleIds: [
      'modular_spell_skill_forge',
      'weapon_stat_split',
      'one_handed_no_ward',
      'mythic_hybrid_cap',
      'big_small_armor_balance',
      'affix_depth_guide',
      'runic_affix_forge',
      'mythological_artifacts',
    ],
    relatedCatalogTab: 'weapons',
  },
  {
    id: 'companions_summons',
    order: 6,
    title: 'Companions & Summons',
    shortTitle: 'Companions',
    subtitle: 'Rush-attack defaults, Spirit Warden offensive spirit spells, Necro-Sovereign 6-summon cycle & Guard-Share',
    accentHex: '#2DD4BF',
    badgeText: 'Chapter 6',
    summary:
      'Tame beasts and summon spirits where supported. Base Shadowmancer and Warden use direct rush attacks by default, while Spirit Warden is a non-summoner offensive spirit caster and Necro-Sovereign commands up to 6 summons + Abomination Sacrifice.',
    keyTakeaways: [
      'Summon & Rush Rules: Base Shadowmancer & Warden use direct spectral/primal rush attacks by default; Spirit Warden uses non-summoner offensive spirit spells (0 pets); Necro-Sovereign commands up to 6 summons with Soul-Link and can Sacrifice 6 summons to raise an Abomination.',
      'Companion Pets trail beside your hero on the overworld, cannot be slain in battle, grant passive stat or loot/utility bonuses (such as the Midwinter Frost-Fox Pup’s +10% Loot & Frost Shard bonus), and act automatically in combat.',
      'Three Core Companion Roles: Striker (bonus direct/status pressure), Guardian (Guard-Share block & damage interception), and Mystic (Ward, Heal, and status support).',
      'Guard-Share Interception lets Guardian companions & summons absorb enemy strikes aimed at your hero — crucial for surviving Boss Ultimates.',
    ],
    featuredArticleIds: [
      'summon_cap_rules',
      'companion_roles_guard_share',
      'pack_commands_taming',
    ],
    relatedCatalogTab: 'pets',
  },
  {
    id: 'stronghold_realms',
    order: 7,
    title: 'Stronghold Wings, Realms & Bestiary',
    shortTitle: 'Stronghold & Realms',
    subtitle: 'The Pale Bastion Horsemen, Realm Portals T1–T10, 30m Boss Lockouts & Bestiary',
    accentHex: '#F472B6',
    badgeText: 'Chapter 7',
    summary:
      'Explore The Pale Bastion’s walled Throne World and its Four Horsemen wings, push through Tier 1–10 Realm Portals, claim permanent +5% Realm Shrine blessings, plan around 30-minute Boss & Raid cooldown timers, and fill your discovery-gated Bestiary.',
    keyTakeaways: [
      'The Pale Bastion houses the Four Horsemen wings: Wing of War, Wing of Conquest, Wing of Famine (Aether Reliquary), and Death · 4th Horseman on His Throne.',
      `Bastion Facilities: Stronghold Wings Hall, Runic Affix Crafting Forge, Altar of Ascension (${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} Endgame Ascensions), and Training Altar.`,
      'Realm Portals open progressively from Tier 1 to Tier 10 for Standard Realm Battles with permanent +5% Realm Shrine blessings and the Iceland Realm Room.',
      '30-Minute Boss & Raid Cooldowns govern seasonal Event Bosses and Event Raids (shared across Event Hub summons and overworld encounters, tracked live in your HUD status drawer).',
      'Bestiary entries unlock as you encounter and defeat creatures across Europe, Ancient Greece, Dungeons, Seasonal Events, and Outer Realms.',
    ],
    featuredArticleIds: [
      'pale_bastion_wings',
      'bounties_exploration_guide',
      'boss_raid_cooldowns',
      'realm_portals_damage_push',
      'realm_shrines_iceland',
      'training_altar_bestiary',
    ],
    relatedCatalogTab: 'landmarks',
  },
  {
    id: 'live_events_seasons',
    order: 8,
    title: 'Live Events & Seasonal Content',
    shortTitle: 'Live Events',
    subtitle: 'Midwinter: The Frostbound Sovereign, Frost Shards, Ymir-Vane & Seasonal Shop',
    accentHex: '#22D3EE',
    badgeText: 'Chapter 8',
    summary:
      'Limited-time seasonal festivals sweep across Pangaea on a recurring calendar schedule synced with Firebase Remote Config—100% playable offline with permanent rewards, story questlines, daily bounties, roaming variants, and event bosses.',
    keyTakeaways: [
      'Midwinter: The Frostbound Sovereign runs December 12 – January 5 with gentle cross-biome snowfall, Frostbound Treasure Chests, and Rime-Touched roamers.',
      'Collect Frost Shards from the 3-part Midwinter Story Chain, 2 Daily Winter Bounties, Frostbound Chests, Rime-Touched foes, and Ymir-Vane, the Glacial Regent.',
      'Ymir-Vane uses the shared 30-minute Event Boss lockout timer, telegraphs Frost-Shatter Blizzard phases, and drops Frost Shards plus a 35% chance at a rare Midwinter relic/weapon.',
      'Spend Frost Shards in the Midwinter Exchange Shop for 4 articulated class Frost Weapons, the Frost-Fox Pup companion pet, the Solstice Warden title, and Midwinter Booster Card Packs—all saved permanently.',
    ],
    featuredArticleIds: ['live_events_midwinter', 'boss_raid_cooldowns'],
    relatedCatalogTab: 'live_events',
  },
];

export const ENCYCLOPEDIA_GLOSSARY_ENTRIES: EncyclopediaGlossaryEntry[] = [
  // Chapter 1 — HUD & Controls
  {
    id: 'radial_hub_status',
    title: 'Radial Hub & STATUS Medallion',
    letter: 'R',
    chapterId: 'hud_controls',
    category: 'HUD & Controls',
    shortTag: 'Navigation',
    summary:
      'The Radial Player Hub orbits your central STATUS medallion, giving one-tap access to Equipment, Skills, Lineages, Companions, Atlas, Store, and this Encyclopedia.',
    bullets: [
      'Tap the central STATUS medallion to open the Player Stat Page showing every final stat alongside its exact source ledger (Base + Gear + Runes + Shrines + Buffs).',
      'Your Lineage resource (Stance Poise, Astral Mana, Chi Mana, Spirit Bond, Blood Pact, Shadow Focus) dynamically updates in the STATUS header.',
      'Tap any stat’s [?] icon inside STATUS to inspect its live formula and jump straight to its Encyclopedia entry.',
      'The non-pay-to-win Store offers cosmetics, titles, and quality-of-life flair only — never combat power or Aether Reliquary gear.',
    ],
    keywords: ['status', 'medallion', 'radial', 'hub', 'menu', 'stat page', 'store', 'hud'],
    relatedIds: ['shortcuts_navigation', 'core_attributes', 'ui_scaling_modes'],
  },
  {
    id: 'shortcuts_navigation',
    title: 'Keyboard Shortcuts (H / F1) & Quick Wiki',
    letter: 'K',
    chapterId: 'hud_controls',
    category: 'HUD & Controls',
    shortTag: 'Hotkeys',
    summary:
      'Open the Encyclopedia instantly from overworld, menus, Stronghold modals, or active combat by pressing H or F1, or by tapping the Tome button in the top-right HUD.',
    bullets: [
      'Press H or F1 anywhere to open or return from the Encyclopedia. Shortcuts are automatically ignored when typing inside search inputs or character name prompts.',
      'When opened from Combat, STATUS, or The Pale Bastion, the Encyclopedia pre-selects the most relevant chapter or entry and provides a one-click Return button.',
      'Mobile and Tablet players have dedicated touch-sized Tome buttons in the Top HUD, STATUS header, Combat Arena, and Bastion modals.',
    ],
    keywords: ['hotkey', 'shortcut', 'keyboard', 'h', 'f1', 'wiki', 'help', 'manual', 'encyclopedia'],
    relatedIds: ['radial_hub_status', 'combat_hud_autoloot', 'ui_scaling_modes'],
  },
  {
    id: 'combat_hud_autoloot',
    title: 'Combat HUD & Auto-Loot Rewards',
    letter: 'C',
    chapterId: 'hud_controls',
    category: 'HUD & Controls',
    shortTag: 'Battle UI',
    summary:
      'The Turn-Based Combat HUD surfaces enemy affinities, active buff/debuff chips, Ward shields, Monk top-bar stance rotation, and one-tap Encyclopedia links, while post-battle rewards auto-salvage low-tier clutter.',
    bullets: [
      'Tap the enemy nameplate or Tome icon during combat to inspect weaknesses, immunities, and status mechanics without losing your turn.',
      'Active buffs (emerald/gold) and debuffs (crimson/amber) display live stacks and remaining turns.',
      'Auto-loot rules collect Gold, XP, Souls, consumables, and Mythological Artifacts while letting you set salvage thresholds for common drops.',
    ],
    keywords: ['combat hud', 'auto loot', 'salvage', 'rewards', 'battle ui', 'nameplate', 'turn'],
    relatedIds: ['turn_order_and_ultimates', 'shortcuts_navigation', 'mythological_artifacts'],
  },
  {
    id: 'ui_scaling_modes',
    title: 'UI Optimization (Desktop / Tablet / Mobile)',
    letter: 'U',
    chapterId: 'hud_controls',
    category: 'HUD & Controls',
    shortTag: 'Settings -> UI',
    summary:
      'Open Settings -> UI to choose Auto, Desktop, Tablet, or Mobile presentation and adjust HUD scale so touch targets and panels fit your screen cleanly.',
    bullets: [
      'Desktop Mode expands side-by-side panels and full toolbars for widescreen play.',
      'Tablet Mode balances readable cards with comfortable 44px touch targets.',
      'Mobile Mode collapses secondary utility chips into compact drawers and optimizes bottom docks for one-handed play.',
    ],
    keywords: ['ui', 'settings', 'desktop', 'tablet', 'mobile', 'scale', 'layout', 'compact', 'responsive'],
    relatedIds: ['radial_hub_status', 'activity_loadouts', 'quest_markers_tracking', 'shortcuts_navigation'],
  },
  {
    id: 'activity_loadouts',
    title: 'Activity-Based Loadouts & Horoscope Presets',
    letter: 'A',
    chapterId: 'hud_controls',
    category: 'HUD & Controls',
    shortTag: 'QoL Presets',
    summary:
      'Save and swap dedicated build presets for Overworld Farming, Dungeon/Gauntlet, World Boss/Raid, and PvP/Duel—capturing equipment, skills, companion pets, and Zodiac Astral Loom Horoscope socket presets in a single tap.',
    formulaLine:
      '4 Activity Presets: Overworld Farming · Dungeon / Gauntlet · World Boss / Raid · PvP / Duel (Gear + Skills + Pet + Horoscopes)',
    bullets: [
      'Overworld Farming: Pair fast-clear weapons, view-distance/movement buffs, Luck & EXP Gain Horoscopes, and utility pets like Frost-Fox Pup.',
      'Dungeon / Gauntlet: Emphasize Ward sustain, Resistance/Defense balance, survivability Horoscopes, and multi-wave skills.',
      'World Boss / Raid: Lock single-target burst, Stats-focused Horoscopes, Guard-Share companions, and Ultimate mitigation for Ymir-Vane and Horsemen.',
      'PvP / Duel: Save arena-tuned speed/crit gear, tactical control skills, and your preferred duelist setup.',
      'Swap presets right from the Quick Loadout Bar or Player Menu outside combat—items referenced by any saved Activity Loadout are protected during quick salvage.',
    ],
    keywords: [
      'activity loadout',
      'activity loadouts',
      'loadout',
      'loadouts',
      'preset',
      'presets',
      'horoscope preset',
      'overworld farming',
      'dungeon',
      'raid',
      'pvp',
      'qol',
    ],
    relatedIds: ['zodiac_astral_loom', 'showcase_presets', 'radial_hub_status', 'boss_raid_cooldowns'],
  },
  {
    id: 'quest_markers_tracking',
    title: 'Quest Markers & Objective Tracking',
    letter: 'Q',
    chapterId: 'hud_controls',
    category: 'HUD & Controls',
    shortTag: 'Navigation',
    summary:
      'Pin any Zone Quest, story arc, or seasonal quest from the Quest Log to light up your live HUD objective tracker and follow crisp overworld Quest Markers directly to NPCs, landmarks, and targets.',
    bullets: [
      'Overworld Quest Markers float cleanly above quest givers, shrines, and ready turn-in destinations—gold/cyan markers highlight available quests, active objectives, and ready rewards.',
      'Open the Quest Log popover from the top HUD to inspect Zone Quests, Daily Bounties, and active Seasonal Event quests in one view.',
      'Tap Pin / Track on any quest to keep its live progress count and next destination visible on your HUD without opening menus.',
      'Seasonal Event quests (such as Midwinter’s 3-part story chain and 2 Daily Winter Bounties) update automatically in the background whenever you defeat Rime-Touched foes, open Frostbound Chests, or clear Ymir-Vane.',
    ],
    keywords: [
      'quest',
      'quests',
      'quest marker',
      'quest markers',
      'tracking',
      'track quest',
      'pin',
      'compass',
      'objective',
      'bounty',
      'bounties',
    ],
    relatedIds: ['radial_hub_status', 'live_events_midwinter', 'activity_loadouts'],
  },

  // Chapter 2 — Stats, Mitigation & Damage Hierarchy
  {
    id: 'damage_hierarchy',
    title: 'Outgoing & Incoming Damage Hierarchy',
    letter: 'D',
    chapterId: 'stats_mitigation',
    category: 'Stats & Formula',
    shortTag: 'Core Formula',
    summary:
      'All damage in Pangaea resolves in one strict 8-step pipeline so buffs, debuffs, crits, mitigation, and Ward interact predictably.',
    formulaLine:
      'Base -> Flat -> Proficiency (+25%) -> Player Buffs (+15%/+30%/+50%) -> Target Debuffs (+10%/+20%/+35%) -> Status & Crit -> Defense/Resistance -> Ward',
    bullets: [
      '1. Base Stat & Skill Scaling: Uses ATK (Physical Skills) or MAG (Magic Spells) multiplied by the skill ratio and Soul Rank potency multiplier.',
      '2. Flat Additions: Adds flat skill, rune, and weapon bonus damage.',
      '3. Weapon / Lineage Proficiency: Grants +25% when wielding a proficient weapon class.',
      '4. Player Offensive Buffs: Minor (+15%), Major (+30%), or Apex (+50%) offensive buffs.',
      '5. Target Vulnerability Debuffs: Minor (+10%), Major (+20%), or Ruinous (+35%) enemy debuffs.',
      '6. Status Multipliers & Critical Strikes: Elemental weakness/synergy bonuses and Crit Multiplier (note: DoTs never crit).',
      '7. Defense or Resistance Mitigation: Checked against the matching domain (capped at 65% mitigation).',
      '8. Ward Absorption: Active Ward absorbs remaining damage up to 100% depending on the Ward skill before HP is touched.',
    ],
    keywords: ['damage', 'hierarchy', 'formula', 'pipeline', 'proficiency', 'buffs', 'debuffs', 'calculation', 'math'],
    relatedIds: ['defense_vs_resistance', 'crit_and_dot_rules', 'ward_and_guard'],
    deepLink: { tab: 'effects', label: 'Open Buffs, Debuffs & Statuses' },
  },
  {
    id: 'defense_vs_resistance',
    title: 'Defense (DEF) vs. Resistance (RES)',
    letter: 'D',
    chapterId: 'stats_mitigation',
    category: 'Stats & Formula',
    shortTag: 'Mitigation Split',
    summary:
      'Mitigation is strictly split into two defensive domains — both capped at 65% direct damage reduction — and each powers distinct support actions.',
    formulaLine: 'Mitigation Cap = 65% · DEF -> Physical/Bleed/Poison & Guard · RES -> Magic/Elemental/Astral/Curse/Hex & Heal/Ward/Cleanse',
    bullets: [
      'Defense (DEF) mitigates incoming Physical strikes, Bleed DoTs, and Poison DoTs. DEF also scales the strength of Guard skills.',
      'Resistance (RES) mitigates incoming Magic, Elemental (Fire/Earth/Storm/Ice/Water), Astral/Arcane, Curse, and Hex damage.',
      'Resistance (RES) also directly scales the power of Heal, Ward generation, and Cleanse support skills.',
      'Because mitigation caps at 65%, pairing DEF/RES with active Ward and Guard-Share is essential for high-tier raids and Horseman Ultimates.',
    ],
    keywords: ['defense', 'def', 'resistance', 'res', 'mitigation', 'cap', '65%', 'heal', 'cleanse', 'bleed', 'poison', 'curse', 'hex', 'astral'],
    relatedIds: ['damage_hierarchy', 'ward_and_guard', 'big_small_armor_balance', 'spell_vs_skill_taxonomy'],
  },
  {
    id: 'crit_and_dot_rules',
    title: 'Critical Chance, Crit Multiplier Cap & DoT Rules',
    letter: 'C',
    chapterId: 'stats_mitigation',
    category: 'Stats & Formula',
    shortTag: 'Critical Math',
    summary:
      'Critical strikes reward precision builds with Lineage-differentiated base Crit Chance, a strict +10% base Lineage + Level Crit Damage cap, and clear DoT separation.',
    formulaLine: 'Base Crit: 3% Standard · 5% Monk & Sword-Dancer · 7% Rogue · Base Lineage+Level Crit Mult Bonus Cap: +10%',
    bullets: [
      'Base Critical Chance starts at 3% for Warrior, Omnimancer, Warden, Shadowmancer, and Blood Mage; 5% for Monk and Sword-Dancer; and 7% for Rogue.',
      'Base Critical Damage Multiplier gained from Lineage + Level progression is capped at +10% (further Crit Multiplier comes from gear, runes, stances, and Ascension nodes).',
      'Damage-over-Time (DoT) ticks — including Burn, Bleed, Poison, Curse, and Rot — CANNOT critically strike.',
      'Direct hits from both Physical Skills and Magic Spells can crit unless a skill explicitly states otherwise.',
    ],
    keywords: ['crit', 'critical', 'chance', 'multiplier', 'dot', '3%', '5%', '7%', '10%', 'rogue', 'monk', 'sword dancer'],
    relatedIds: ['damage_hierarchy', 'core_attributes', 'status_effects_matrix'],
  },
  {
    id: 'ward_and_guard',
    title: 'Ward, Guard, Heal & Cleanse',
    letter: 'W',
    chapterId: 'stats_mitigation',
    category: 'Stats & Formula',
    shortTag: 'Survivability',
    summary:
      'Support skills split cleanly between Defense and Resistance: Guard scales with Defense, while Heal, Ward, and Cleanse scale with Resistance.',
    bullets: [
      'Ward creates an ablative barrier that absorbs up to 100% of incoming damage (depending on the Ward skill) after Defense/Resistance mitigation.',
      'Main 1-Handed weapons never grant Ward — build Ward from Off-Hands, Armor, Runes, and Resistance-scaled Ward spells.',
      'Guard scales with Defense (DEF), bracing against physical bursts and Boss Ultimates while generating defensive tempo.',
      'Heal and Cleanse scale with Resistance (RES), restoring HP and stripping dangerous statuses like Burn, Bleed, Poison, Curse, and Hex.',
    ],
    keywords: ['ward', 'guard', 'heal', 'cleanse', 'shield', 'barrier', 'absorb', 'support', 'survival'],
    relatedIds: ['defense_vs_resistance', 'one_handed_no_ward', 'turn_order_and_ultimates'],
    deepLink: { tab: 'effects', label: 'Inspect Support Effects' },
  },
  {
    id: 'core_attributes',
    title: 'Core Hero Stats (HP, ATK, MAG, SPD)',
    letter: 'A',
    chapterId: 'stats_mitigation',
    category: 'Stats & Formula',
    shortTag: 'Attributes',
    summary:
      'Every piece of gear, Rune, Shrine blessing, and progression milestone feeds your core attributes — inspect full itemized sources anytime in the STATUS medallion.',
    bullets: [
      'HP (Health): Your life pool; Blood Mage also spends Blood Pact HP to fuel crimson rituals.',
      'ATK (Attack): Primary offensive scaling stat for Physical Skills and Bows, Swords, and Daggers.',
      'MAG (Magic): Primary offensive scaling stat for Magic Spells and Staffs & 1-Handed Wands.',
      'SPD (Speed): Governs turn initiative in combat and unlocks faster tempo before enemies act.',
    ],
    keywords: ['hp', 'health', 'atk', 'attack', 'mag', 'magic', 'spd', 'speed', 'stats', 'attributes'],
    relatedIds: ['damage_hierarchy', 'defense_vs_resistance', 'weapon_stat_split'],
  },

  // Chapter 3 — Lineages, Soul Skill Leveling & Ascensions
  {
    id: 'soul_skill_leveling',
    title: 'Soul Skill & Spell Leveling (Ranks 1–5)',
    letter: 'S',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Soul Upgrades',
    summary:
      'Legacy Tier 1–10 class progression gates are removed. Spend collected Souls directly to rank up your Lineage’s exclusive skills/spells, Warden beast morph skills, and Ascension Showcases from Rank 1 to Rank 5.',
    formulaLine:
      'Rank 1->2: 150 Souls (+12%) · Rank 2->3: 400 (+25%) · Rank 3->4: 950 (+40%) · Rank 4->5 (Apex): 2,200 (+60% + Secondary) · +15% Cost/Rank',
    bullets: [
      'Rank 1 -> 2 costs 150 Souls (+12% Potency); Rank 2 -> 3 costs 400 Souls (+25% Potency).',
      'Rank 3 -> 4 costs 950 Souls (+40% Potency); Rank 4 -> 5 (Apex) costs 2,200 Souls (+60% Potency + Ascension Secondary Effect).',
      'Base resource cast costs increase by +15% per rank so high-rank skills carry meaningful resource commitment.',
      'Potency increases damage multipliers, healing/Ward amounts, status durations/intensities, and Lineage-specific mechanic yields.',
    ],
    keywords: ['soul', 'souls', 'skill leveling', 'spell leveling', 'potency', 'rank 5', 'apex', '150', '400', '950', '2200', 'cost'],
    relatedIds: ['eight_base_classes', 'endgame_ascensions', 'showcase_presets'],
    deepLink: { tab: 'skills', label: 'Browse Lineage Skills & Spells' },
  },
  {
    id: 'zodiac_astral_loom',
    title: 'Zodiac Astral Loom, Sky Domains & Horoscope Sockets',
    letter: 'Z',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Astral Loom',
    summary:
      'The expanded 180-node Zodiac Astral Loom weaves across 12 constellations (14 stars each) in Physical, Magic, and Summon sky domains, pairing Exclusive Doctrine Forks, 3 Cross-Arch Nexus Stars, and 12 Apex Keystones with Convergences and 12 Horoscope Sockets.',
    formulaLine:
      'Origin Anchor -> Exclusive Doctrine Forks -> 14-Star Constellations & Cross-Arch Nexus Stars -> 12 Keystones -> Convergences -> 12 Horoscope Sockets',
    bullets: [
      'Three Sky Domains across 12 Constellations (180 Total Celestial Nodes): Physical Sky (Aries, Taurus, Gemini, Cancer), Magic Sky (Leo, Libra, Virgo, Scorpio), and Summon Sky (Sagittarius, Capricorn, Aquarius, Pisces) — each housing 12 Minor Stars, a Mid-Junction Major Blessing, and an Apex Keystone.',
      'Origin Anchor & Exclusive Doctrine Forks: Start with 1 Astral Point at your class Origin Anchor and earn +1 Astral Point each time you reach a new Tier (Tier 1–10, 10 points total for now). Each domain features mutually exclusive Fork Stars trading a minor penalty for specialized power.',
      'Cross-Arch Celestial Nexus Stars: Three high-altitude Major Stars (Twilight Vanguard, Astral Choir, and Crown of the Zenith) bridge adjacent sky arches for ambitious hybrid builds.',
      '12 Constellation Keystones & Convergence Synergies: Completing all 14 stars of a constellation unlocks its Apex Keystone AND a Horoscope Socket Slot. Paired completed constellations ignite Cross-Constellation Convergences (up to 6 Astral Bonds).',
      'Horoscope Categories & Free Respec: Socket earned Horoscopes focused on Combat Stats, Luck, or EXP Gain inside Activity Loadouts, and refund outer stars or reset your Astral Loom routing anytime at zero cost.',
    ],
    keywords: [
      'zodiac',
      'astral loom',
      'zodiac astral loom',
      'constellation',
      'constellations',
      'sky domain',
      'physical domain',
      'magic domain',
      'summon domain',
      'origin anchor',
      'astral point',
      'astral keystone',
      'keystones',
      'fork',
      'exclusive fork',
      'convergence',
      'convergences',
      'horoscope',
      'horoscopes',
      'horoscope socket',
      'luck',
      'exp gain',
      'aries',
      'taurus',
      'gemini',
      'cancer',
      'leo',
      'virgo',
      'libra',
      'scorpio',
      'sagittarius',
      'capricorn',
      'aquarius',
      'pisces',
    ],
    relatedIds: ['activity_loadouts', 'damage_hierarchy', 'defense_vs_resistance', 'endgame_ascensions'],
    deepLink: { tab: 'constellation', label: 'Open Zodiac Astral Loom & Horoscope Index' },
  },
  {
    id: 'eight_base_classes',
    title: `The ${CRIMSON_MOON_DLC_ENABLED ? 10 : 9} Lineages & Exclusive Skill Rosters`,
    letter: 'B',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: `${CRIMSON_MOON_DLC_ENABLED ? 10 : 9} Lineages`,
    summary:
      'Every Lineage has an exclusive 9-skill or spell roster with zero shared filler skills, plus Warden’s 3 beast morph kits (Bear, Dire-Wolf, Storm-Eagle) and 4-skill Ascension Showcases.',
    bullets: [
      'Warrior (Bruiser — Physical Melee & Bleed): Builds Stance Poise & Bruiser Grit; ascends into Dreadnought or Berserker.',
      'Omnimancer (Elementalist — Magic Caster: Fire, Water, Storm, Ice): Weaves elements into Elemental Triad; ascends into Astral Elementalist (250% auto Echo + stacking +300% Mana Burn) or Shadow-Weaver.',
      'Rogue (Saboteur — Physical, Poison, Bleed): Ascends into Nightblade (2 Rigged Shadow Decoys at 65% mirror DMG, detonating for -50% hit DMG, 4x Venom+Bleed, Blinded & +50% DoT Pen) or Crimson Duelist (50% Parry, 165% Riposte, Crit-Overflow Double-Strike & Sanguine Step boots).',
      'Warden (Shapeshifter — Physical Skills ATK & Spirit Morphs): Uses direct spirit rush attacks and beast morphs by default; Spirit Warden uses non-summoner offensive spirit spells (0 pets, Spirit Resonance MAG/Spirit scaling); Druid Warden shifts into 3-skill beast kits.',
      'Monk (Physical Elementalist — Air, Earth, Storm, Water): Rotates stances on the top bar above the combat bar; ascends into Eight-Limb Grandmaster (3 stances at 100%, 2-turn Meditate Hyper-Burst) or Astral Monk (MAG + 75% pierce + Celestial Aegis).',
      'Shadowmancer (Realmshifter — Magic Melee: Curses, Hexes, Astral Rush): Fires spectral rush attacks by default; ascends into Necro-Sovereign (6 summons, Soul-Link & Abomination Sacrifice) or Void-Channeler (True Damage & Hex Siphon with 1 HP recoil floor).',
      'Sword-Dancer (Conjuration — Magic Melee: Astral Blade Swarm, Bleed): Ascends into Master Ansei (start with 3 blades, +3 per turn/skill up to 8 blades, 56% DR, 55% Parry, 85% Reflect & 6.0x–11.5x Atom Split with 3-blade refund) or Astral Sword-Dancer.',
      'Exorcist (Occult Banisher — Holy, Fire, Curse): Stacks Binding Sigils via wards and hexes with zero HP drain to detonate sacred Banishment finishers; ascends into Vessel of Grace or Vessel of Damnation.',
      ...(CRIMSON_MOON_DLC_ENABLED
        ? [
            'Blood Mage (Sanguine Caster — Crimson, Hemorrhage, Bleed-to-Ward): Spends HP (stopped at 1 HP) to fuel Sanguine Bolt, Scarlet Mist & Exsanguinate; sustains Ward strictly via Bleed ticks & Siphon Pulse (Sanguine Bastion); ascends into Elder Blood Mage or Blood Ward Mage.',
          ]
        : []),
      'Skald (Frontline Rhythm Bruiser — Rolling Note Buffer & Web Audio Notes I–IV): Chains Iron Strike (D3), Horn Call (F3), Steel Ring (A3), and Battle Cry (C4) through a 3-slot FIFO buffer (4-slot Harmonic) to auto-trigger free Songs and Crescendo; ascends into Harmonic Skald or Iron-Horn Skald.',
    ],
    keywords: ['lineage', 'lineages', 'warrior', 'omnimancer', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword dancer', 'exorcist', 'blood mage', 'mist form', 'sanguine bastion', 'skald', 'rolling note buffer', 'crescendo'],
    relatedIds: ['soul_skill_leveling', 'class_resources', 'elemental_triad', 'flow_spirit_blades', 'endgame_ascensions'],
    deepLink: { tab: 'classes', label: 'Open Lineages & Ascensions Tree' },
  },
  {
    id: 'class_resources',
    title: 'Lineage Combat Resources',
    letter: 'R',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Resources',
    summary:
      'Each Lineage manages a distinct combat resource displayed inside the STATUS medallion and Combat HUD, scaling by +15% per skill rank.',
    bullets: [
      'Warrior: Stance Poise & Bruiser Grit — builds through melee strikes, Guard, and taking hits.',
      'Omnimancer: Astral Mana — fuels Elemental Triad spells and Astral Elementalist chains (subject to Mana Burn cost stacks).',
      'Rogue: Shadow & Blood — cycles Decoys, Bleeds, Ripostes, and Crit-Overflow Double-Strikes.',
      'Warden: Spirit Bond & Physical stats (ATK, DEF, SPD) — powers spirit rush strikes, offensive spirit spells, and beast morphs.',
      'Shadowmancer: Shadow Focus — sustains Hexes, Curses, spectral rush strikes, and Necro-Sovereign summons.',
      'Monk: Chi Mana — flows alongside top-bar Stance Rotation and Harmonic Flow / Elemental Enlightenment.',
      'Sword-Dancer: Flow & Spirit Blades — builds blade count for Master Ansei Atom Split or Astral Sword-Dancer bursts.',
      'Exorcist: Binding Sigils & Mana — builds up to 3–5 Sigils from wards and hexes with strictly 0 HP drain to detonate Banishment finishers.',
      ...(CRIMSON_MOON_DLC_ENABLED
        ? [
            'Blood Mage: HP-as-Mana (Base & Elder) or Standard MP (Blood Ward Mage) — paired with Sanguine Bastion (Bleed-to-Ward only), Crimson Reservoir, Thin Veil, and Mist Form.',
          ]
        : []),
      'Skald: Rolling Note Buffer & Rhythm Tempo — chains Iron Strike, Horn Call, Steel Ring, and Battle Cry notes to auto-trigger Songs and Crescendo finishers.',
    ],
    keywords: ['resource', 'mana', 'astral mana', 'stance poise', 'shadow', 'spirit bond', 'chi mana', 'shadow focus', 'flow', 'binding sigils', 'sigils', 'crimson reservoir', 'sanguine bastion', 'bloodward'],
    relatedIds: ['eight_base_classes', 'soul_skill_leveling', 'elemental_triad', 'flow_spirit_blades'],
  },
  {
    id: 'elemental_triad',
    title: 'Omnimancer Elemental Triad & Astral Mana Burn',
    letter: 'E',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Omnimancer',
    summary:
      'Casting 3 different elements fills the Elemental Triad (1/3 to 3/3). Astral Elementalist auto-casts a 250% Elemental Echo Surge and applies stacking +300% Mana Burn per proc.',
    bullets: [
      'Weave distinct elements (Fire, Water, Storm, Ice) across turns to fill the Triad (1/3 -> 3/3).',
      'Astral Elementalist immediately auto-casts an Elemental Echo Surge at 250% strength on 3/3 completion with no extra action required.',
      'Chaining Triad auto-casts continues without Overheat lockout, but each consecutive proc stacks +300% Mana Burn on skill/spell Mana costs (300% -> 600% -> 900%).',
    ],
    keywords: ['elemental triad', 'triad', 'omnimancer', 'astral elementalist', 'echo surge', '250%', 'mana burn', '300%'],
    relatedIds: ['eight_base_classes', 'showcase_presets', 'oiled_and_synergies'],
    deepLink: { tab: 'classes', classArchetype: 'mage', label: 'Inspect Omnimancer' },
  },
  {
    id: 'flow_spirit_blades',
    title: 'Flow, Top-Bar Stances & Spirit Blades',
    letter: 'F',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Stances & Blades',
    summary:
      'Monk stances sit on a top rotation bar above the combat bar (Harmonic Flow -> Elemental Enlightenment), while Sword-Dancer conjures Spirit Blades up to 8 on Master Ansei.',
    bullets: [
      'Monk Top-Bar Stance Rotation: Tiger-Storm, Crane-Gale, and Turtle-Stone are activated on the bar above the combat bar without consuming a combat turn; Eight-Limb Grandmaster holds up to 3 stances at 100% potency.',
      'Master Ansei Sword-Dancer starts with 3 Spirit Blades, gains +3 per turn/skill up to 8 blades (56% DR, 55% Parry, 85% Reflect), and unleashes 6.0x–11.5x Atom Split with 70% DEF/RES ignore, 100% AoE cleave, and a 3-blade refund.',
      'Astral Sword-Dancer unlocks 1H Wands, Staves, Orbs & Omnimancer gear, scaling off 135% MAG + 50% Max Mana with 75% RES pierce and +50% Crit Damage.',
    ],
    keywords: ['flow', 'stance rotation', 'monk', 'spirit blades', 'master ansei', 'atom split', 'sword dancer', 'sword-dancer'],
    relatedIds: ['eight_base_classes', 'crit_and_dot_rules', 'showcase_presets'],
    deepLink: { tab: 'classes', classArchetype: 'sword_dancer', label: 'Inspect Sword-Dancer' },
  },
  {
    id: 'showcase_presets',
    title: 'Lineage Kits & 4-Skill Ascension Showcases',
    letter: 'S',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Showcases',
    summary:
      `Each Lineage has an exclusive 9-skill or spell roster and each of the ${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} Ascensions unlocks a dedicated 4-Skill Ascension Showcase.`,
    bullets: [
      'Every Ascension’s 4-Skill Showcase highlights its signature mechanics—such as Necro-Sovereign’s summon/support kit (Raise Dread Legion, Summon Grave-Wight, Unholy Bolster, Sovereign’s Dark Command) and Spirit Warden’s offensive spirit spells.',
      'Apply a Showcase Preset in your Class or Skills view to see recommended synergies and rotations immediately.',
      'Upgrade skills with Souls (Ranks 1–5) to push key builders, primers, and finishers up to +60% Potency.',
    ],
    keywords: ['preset', 'showcase', 'ascension showcase', 'loadout', 'skill bar', 'rotation', 'build', 'necro-sovereign'],
    relatedIds: ['eight_base_classes', 'soul_skill_leveling', 'elemental_triad', 'endgame_ascensions'],
    deepLink: { tab: 'skills', label: 'Browse Skills & Showcases' },
  },
  {
    id: 'endgame_ascensions',
    title: `All ${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} Endgame Ascensions & Altar of Ascension`,
    letter: 'A',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: `${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} Ascensions`,
    summary:
      `Each of the ${CRIMSON_MOON_DLC_ENABLED ? 10 : 9} Lineages branches into 2 specialized Endgame Ascensions (${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} total) with unique rules, 4-Skill Showcases, and optional respec at the Altar of Ascension.`,
    bullets: [
      'Warrior: Dreadnought (Shield-locked 1H/2H, Stun-immune, DEF+RES scaling, Maimed/Stun riposte) & Berserker (Dual 2H, 0 Ward, guaranteed Crits on impaired targets).',
      'Omnimancer: Astral Elementalist (250% auto Echo & stacking +300% Mana Burn) & Shadow-Weaver (MAG + 65% SPD melee & DoTs, Dodge Ward/Mana restore).',
      'Rogue: Nightblade (2 Rigged Decoys at 65% mirror DMG, detonating for -50% hit DMG, 4x Venom+Bleed, Blinded & +50% DoT Pen) & Crimson Duelist (50% Parry, 165% Riposte, Crit-Overflow Double-Strike & Sanguine Step boots).',
      'Warden: Spirit Warden (non-summoner offensive spirit spells, 0 pets, Spirit Resonance, Grove Aura & Briar Counter) & Druid Warden (turn morphs into Bear, Dire-Wolf & Storm-Eagle with stun on shift).',
      'Monk: Eight-Limb Grandmaster (top-bar 3-stance rotation at 100%, +35% Martial DMG, 2-turn Meditate Hyper-Burst with 0 Exposed) & Astral Monk (MAG scaling, 75% DEF/RES pierce, +40% MAG, +65% Ward, Celestial Aegis).',
      'Shadowmancer: Necro-Sovereign (6 summons, Soul-Link, Sacrifice -> Abomination & 4-skill summon/support showcase) & Void-Channeler (0 summons, +18–35% True DMG, Hex Siphon, 4% recoil with 1 HP floor).',
      'Sword-Dancer: Master Ansei (start with 3 blades, +3 per turn/skill up to 8 blades, 56% DR, 55% Parry, 85% Reflect & 6.0x–11.5x Atom Split with 3-blade refund) & Astral Sword-Dancer (135% MAG + 50% Max Mana, 75% RES pierce, +50% Crit DMG, Starlight Ward).',
      'Exorcist: Vessel of Grace (4 Grace Sigils, cleanses, +20–35% Sanctified Ward conversion & Anathema RES decrees) & Vessel of Damnation (5 Infernal Sigils, +40% Fire/Curse DMG, +12% Crit DMG per Sigil & 75% RES-piercing Condemnation Engine).',
      ...(CRIMSON_MOON_DLC_ENABLED
        ? [
            'Blood Mage: Elder Blood Mage (Sanguine Overflow Crimson Charge, Blood-Bound Grace, Deep Mist & Crimson Ambush, Crimson Rupture) & Blood Ward Mage (Standard MP shift, Universal Bleed on every damaging skill, regenerating dark-crimson Bloodward & Thin Veil).',
          ]
        : []),
      'Skald: Harmonic Skald (4-slot FIFO chord buffer, Dual-Voice 5th harmony, overlapping Chord-Triggering, Twin-Tongue Saga & Endless Chorus, Symphony of Blood & Iron) & Iron-Horn Skald (2-slot Enemy Echo bar, free Counter-Chants, Horn of Shattering, Dirge of the Fallen & sub-bass Death-Horn).',
    ],
    keywords: ['ascension', 'ascensions', 'altar of ascension', 'endgame', 'master ansei', 'crimson duelist', 'nightblade', 'exorcist', 'vessel of grace', 'vessel of damnation', 'elder blood mage', 'blood ward mage', 'sanguine overflow', 'bloodward', 'skald', 'harmonic skald', 'iron-horn skald', 'crescendo', 'death-horn'],
    relatedIds: ['eight_base_classes', 'soul_skill_leveling', 'pale_bastion_wings', 'summon_cap_rules'],
    deepLink: { tab: 'classes', label: `Explore All ${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} Ascensions` },
  },

  // Chapter 4 — Combat, Status Effects & Elemental Synergies
  {
    id: 'spell_vs_skill_taxonomy',
    title: 'Spell vs. Skill Scaling, Emblem Colors & Attack Icons',
    letter: 'S',
    chapterId: 'combat_statuses',
    category: 'Combat & Status',
    shortTag: 'Icons & Rules',
    summary:
      'Spells strictly scale with MAG (never ATK) and Skills strictly scale with ATK (never MAG) unless an Ascension or item overrides the rule. Every icon encodes damage color, weapon discipline, and targeting behavior.',
    formulaLine:
      'Spells = MAG Only · Skills = ATK Only (unless Ascension/Item overrides) · Crush=Hammer(AoE) · Stab=Spear(2×/3×) · Slash=Scimitar(Cleave) · Chain=Ricochet Arc',
    bullets: [
      '11 Damage Colors: Physical (Yellow Sorbet), Storm (Yellow), Air/Wind (Light Blue), Water (Deep Blue), Astral (Pink), Earth (Brown), Blood (Red), Hex (Purple), Poison (Lime Green), Holy (White & Gold), Fire (Orange). Multi-element or multi-physical skills split their icon to represent every active type.',
      'Physical Weapon Icons & Attack Types: Crush uses a Hammer and ties to AoE (downward pummel + shockwave rings); Stab / Pierce uses a Spear and ties to 2×/3× Multi-Hit (front arrowheads tinted per hit’s damage type); Slash uses a Scimitar and is the exclusive weapon class allowed to have Cleave (swiping blade motion).',
      'Chain Attacks: Marked with a dedicated bouncing link/ricochet arc icon in badges and emblems, jumping across up to 3 enemies.',
      'Support Abilities: Guard scales with Defense (DEF), while Heal, Ward, and Cleanse scale with Resistance (RES).',
    ],
    keywords: ['spell', 'skill', 'support', 'classification', 'taxonomy', 'magic', 'physical', 'mag', 'atk', 'cleave', 'chain', 'tri hit', '2x hit', '3x hit', 'hammer', 'spear', 'scimitar', 'holy', 'poison', 'yellow sorbet'],
    relatedIds: ['post_tier2_no_regen', 'modular_spell_skill_forge', 'defense_vs_resistance', 'ward_and_guard'],
    deepLink: { tab: 'skills', label: 'Browse All Skills & Icon Key' },
  },
  {
    id: 'post_tier2_no_regen',
    title: 'Post-Tier 2 Recovery Rule (Zero Auto-Regen at Tier 3+)',
    letter: 'R',
    chapterId: 'combat_statuses',
    category: 'Combat & Status',
    shortTag: 'Tier 3+ Survival',
    summary:
      'Up through Tier 2, heroes recover cleanly after encounters. Starting at Tier 3 (after Tier 2), HP, Combat Resources, and Ward no longer auto-regenerate after fights or between Gauntlet and Dungeon waves.',
    formulaLine: 'Tier 1–2: Post-Fight Auto-Recovery Active · Tier 3+: Persistent HP, Resource & Ward Across Fights & Dungeon/Gauntlet Waves',
    bullets: [
      'Carry Health Potions, Mana/Resource Philtres, and Cleansing Potions whenever embarking on Tier 3+ hunts, Boss fights, Dungeons, or Gauntlet runs.',
      'Equip at least one Healing, Ward, Siphon, or Guard skill in your 9-slot bar—persistent damage carries straight into the next wave.',
      'Rest at Safe Towns or Astral Sanctuaries between expeditions when your sustain resources run dry.',
    ],
    keywords: ['regen', 'regenerate', 'auto regenerate', 'tier 2', 'tier 3', 'dungeon', 'gauntlet', 'waves', 'persistence', 'potions', 'sustain'],
    relatedIds: ['spell_vs_skill_taxonomy', 'ward_and_guard', 'realm_portals_damage_push'],
    deepLink: { tab: 'tiers', label: 'Open Tier Focus Guide (T1–T10)' },
  },
  {
    id: 'oiled_and_synergies',
    title: 'Oiled & Elemental Synergy Reactions',
    letter: 'O',
    chapterId: 'combat_statuses',
    category: 'Combat & Status',
    shortTag: 'Synergies',
    summary:
      'Oiled is a Physical (Skill) primer that sets up explosive elemental combos — combining statuses triggers bonus Synergy Reactions with distinct audio-visual bursts.',
    bullets: [
      'Oiled (Physical Skill status) coats targets in flammable pitch — follow up with Fire to ignite Combustion for massive bonus burst.',
      'Wet + Storm triggers Electrocute; Frozen/Chilled + heavy Physical/Earth impact triggers Shatter.',
      'Every element and damage type plays a dedicated Web Audio cue so you can hear procs, crits, wards, and synergies in real time.',
    ],
    keywords: ['oiled', 'oil', 'synergy', 'synergies', 'combustion', 'electrocute', 'shatter', 'wet', 'burn', 'reaction', 'combo'],
    relatedIds: ['spell_vs_skill_taxonomy', 'status_effects_matrix', 'elemental_triad'],
    deepLink: { tab: 'effects', effectId: 'status:oiled', label: 'Inspect Oiled Status' },
  },
  {
    id: 'turn_order_and_ultimates',
    title: 'Turn Order & Boss Ultimates (50%–1000% Max HP)',
    letter: 'B',
    chapterId: 'combat_statuses',
    category: 'Combat & Status',
    shortTag: 'Boss Telegraph',
    summary:
      'Speed determines who strikes first each round, while Boss and Horseman encounters unleash stepped Ultimate attacks scaling randomly from 50% up to 1000% Max HP.',
    bullets: [
      'Watch the enemy telegraph banner before an Ultimate lands — Boss Ultimates roll stepped severity bands from 50% up to 1000% Max HP.',
      'Counter lethal Ultimates by layering Defense/Resistance (up to 65%), high-absorption Ward (up to 100%), Guard stances, and Guardian companion Guard-Share interception.',
      'Status debuffs like Slow, Blind, or Weaken can reduce enemy tempo and create extra preparation turns.',
    ],
    keywords: ['ultimate', 'ultimates', 'boss', '50%', '1000%', 'telegraph', 'turn order', 'speed', 'initiative'],
    relatedIds: ['ward_and_guard', 'companion_roles_guard_share', 'pale_bastion_wings'],
  },
  {
    id: 'status_effects_matrix',
    title: 'Status Effects, Buffs & Debuffs Matrix',
    letter: 'S',
    chapterId: 'combat_statuses',
    category: 'Combat & Status',
    shortTag: 'Live Catalog',
    summary:
      'Damage-over-time effects, crowd control, and tiered stat modifiers follow standardized tiers (+15%/+30%/+50% Player Buffs; +10%/+20%/+35% Target Debuffs).',
    bullets: [
      'Physical-domain DoTs: Bleed and Poison are mitigated by Defense (DEF) and cannot crit.',
      'Magic-domain DoTs & Afflictions: Burn, Curse, Hex, Shock, and Frost are mitigated by Resistance (RES) and cannot crit.',
      'Use Cleanse (RES-scaled) or Cleansing Potions to strip stacking afflictions before they spiral.',
    ],
    keywords: ['status', 'statuses', 'bleed', 'poison', 'burn', 'curse', 'hex', 'frozen', 'stun', 'buff', 'debuff', 'dot'],
    relatedIds: ['oiled_and_synergies', 'defense_vs_resistance', 'crit_and_dot_rules'],
    deepLink: { tab: 'effects', label: 'Open Full Status & Buff Catalog' },
  },

  // Chapter 5 — Gear, Weapons, Runes & Crafting
  {
    id: 'weapon_stat_split',
    title: 'Weapon Stat Split, Class Passives & Pairing Synergies',
    letter: 'W',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: 'Weapons',
    summary:
      'Every weapon and off-hand grants an innate class passive and stat profile, and pairing matching weapons with off-hands unlocks extra combat synergies.',
    bullets: [
      'Magic vs. Martial Stat Split: Staffs and 1H Wands roll Magic (MAG) only; Swords, Axes, Scimitars, Daggers, Bows, and Crossbows roll Attack (ATK) only.',
      'Main-Hand Weapon Passives: 1H Sword (+4% ATK, +2% DEF, +5% Single-Target), 1H Axe (+6% ATK, +4% Crit DMG, +6% Cleave), 1H Wand (+5% MAG, +3% SPD, +5% Single-Target), 1H Dagger (+5% Crit, +6% Multi-Hit), 1H Scimitar (+4% ATK, +3% Bleed, +6% Multi-Hit), 1H Bow (+5% ATK, +3% Crit, +5% Single-Target).',
      'Two-Handed Weapon Passives: 2H Staff (+6% MAG, +4% Max Mana, +6% AoE), 2H Axe/Maul (+12% ATK, +3% Crit, +10% Cleave), 2H Sword/Polearm (+10% ATK, +5% DEF, +8% AoE), 2H Quarterstaff (+6% ATK/MAG, +5% Evasion, +8% Multi-Hit), 2H Crossbow (+10% ATK, +6% DEF Ignore, +10% Single-Target).',
      'Off-Hand Passives: Tower Shield (+8% DEF, +4% Block/Guard, +5% Single-Target), Buckler (+4% DEF, +4% Evasion, +5% Multi-Hit), Book/Tome (+5% MAG, +5% Status, +6% AoE), Orb/Focus (+5% MAG, +4% Spell Crit, +5% Single-Target, -33% Spell Cost), Quiver (+4% ATK, +4% SPD, +6% Single-Target, -33% Spell Cost), Dual-Wield Off-Hand (+3% ATK/MAG, +4% Multi-Hit, +33% Spell Cost).',
      'Pairing Synergies: Sword + Shield (+8% Block/Guard), Axe + Tower Shield (+6% DEF), Wand + Orb (+6% Spell Crit), Dagger + Dagger/Buckler (+5% Crit DMG), Scimitar Dual-Wield (+10% Bleed DMG), Staff + Book/Orb (+8% MAG & Status Potency), Bow + Quiver (+8% Crit DMG).',
    ],
    keywords: ['weapon', 'weapons', 'passive', 'passives', 'synergy', 'wand', 'staff', 'bow', 'sword', 'axe', 'scimitar', 'dagger', 'shield', 'orb', 'quiver', 'tome', 'stat split'],
    relatedIds: ['one_handed_no_ward', 'mythic_hybrid_cap', 'core_attributes'],
    deepLink: { tab: 'weapons', label: 'Browse Armory & Weapons' },
  },
  {
    id: 'one_handed_no_ward',
    title: 'Main 1-Handed Weapons Grant Zero Ward',
    letter: 'M',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: 'Gear Rule',
    summary:
      'Main-hand 1-Handed weapons (1H Swords, Daggers, Wands, Maces, Axes) never roll or grant Ward — defensive Ward comes from Off-Hands, Armor, Runes, and Skills.',
    bullets: [
      'Main 1-Handed weapons focus purely on offense, Speed, Crit, or utility affixes with 0 Ward.',
      'Pair a 1-Handed weapon with a Shield, Ward Tome, or Runic Armor to stack protective Ward.',
      'The Runic Affix Crafting Forge also respects this rule and will never roll Ward onto main 1-handed weapons.',
    ],
    keywords: ['1-handed', 'one handed', '1h', 'ward', 'no ward', 'zero ward', 'main hand', 'shield', 'off hand'],
    relatedIds: ['weapon_stat_split', 'ward_and_guard', 'runic_affix_forge'],
  },
  {
    id: 'mythic_hybrid_cap',
    title: 'Mythic & Ultra-Mythic 80% Hybrid Damage Cap & Sanguine Step',
    letter: 'M',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: 'Mythic Relics',
    summary:
      'Rare Mythic and Ultra-Mythic relics obey a strict 80% combined ATK + MAG hybrid damage cap per item, alongside signature pieces like Sanguine Step, Boots of the Crimson Duelist.',
    bullets: [
      'Combined ATK + MAG hybrid damage scaling on any single Mythic/Ultra-Mythic item is capped at 80%.',
      'Sanguine Step, Boots of the Crimson Duelist grants +420 SPD, +28% Crit Chance, +22% Parry Chance, +35% Bleed Potency, and Blood-Waltz Footwork (double Crimson Riposte on Parry/Crit with +8% Max HP & +15 Energy each, plus +25% SPD & +15% DR up to 3x and 2 Arterial Bleed stacks on Crit-Overflow Double-Strikes).',
    ],
    keywords: ['mythic', 'ultra mythic', 'hybrid', 'cap', '80%', 'sanguine step', 'crimson duelist', 'boots'],
    relatedIds: ['weapon_stat_split', 'mythological_artifacts', 'runic_affix_forge'],
    deepLink: { tab: 'weapons', label: 'Inspect Mythic Gear' },
  },
  {
    id: 'big_small_armor_balance',
    title: 'Big vs. Small Armor Stat Balance',
    letter: 'B',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: 'Armor Slots',
    summary:
      'Armor slots divide into Big Armor (high defensive anchor) and Small Armor (precision utility and Resistance tuning).',
    bullets: [
      'Big Armor slots (Chest, Legs, Shields) carry the heaviest HP, Defense, and Ward budgets.',
      'Small Armor slots (Helm, Gloves, Boots, Rings/Amulets) deliver lean Resistance, Speed, Crit Chance, and specialized affixes.',
      'Balancing both ensures neither Defense nor Resistance lags behind high-tier encounters.',
    ],
    keywords: ['armor', 'armour', 'big armor', 'small armor', 'chest', 'helm', 'boots', 'gloves', 'shield', 'balance'],
    relatedIds: ['defense_vs_resistance', 'one_handed_no_ward', 'runic_affix_forge'],
  },
  {
    id: 'affix_depth_guide',
    title: 'Prefixes, Suffixes, Pacts & Combat Triggers',
    letter: 'P',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: 'Affix Depth',
    summary:
      'Non-Ultra-Mythic gear rolls tiered Prefixes (P · offense/pierce/pacts) and Suffixes (S · defense/triggers/utility) across T1–T5 rarity brackets.',
    formulaLine:
      'Prefix (T1–T5): Stats, Armor/RES/Ward Pierce, Conditional DMG, Pact Trade-Offs · Suffix (T1–T5): Defenses, Ward-on-Parry, Resource-on-Hit/Kill',
    bullets: [
      'Prefixes & Suffixes Follow Rarity Brackets: Higher rarities and Tiers unlock T3–T5 mod bands (up to 3 Prefixes + 3 Suffixes on Mythics) with visible min–max roll ranges.',
      'Offensive & Conditional Prefixes: Roll Armor Pierce, RES Pierce, Ward Penetration, or conditional multipliers (+DMG vs Bleeding/Burning/Cursed foes, Execute <35% HP, High Ward >=60% Mastery).',
      'Build-Defining Pact Trade-Offs: Pacts pair explosive power with real risk—such as Titan’s (+DMG / -SPD), Glassweaver (+MAG / -HP), Executioner’s (+Crit DMG / -DEF), or Martyr’s (+Skill DMG / Self-Burn recoil).',
      'Reactive Suffix Triggers: Roll Mana/Resource-on-hit, Siphon-on-kill, Ward-on-Parry/Block, Elemental Reaction Boost (+%), or DoT Acceleration so every gear slot reinforces your loop.',
    ],
    keywords: ['prefix', 'suffix', 'affix', 'affixes', 'pact', 'pierce', 'trigger', 'on-hit', 'on-kill', 'conditional', 'tier bracket', 't5'],
    relatedIds: ['runic_affix_forge', 'weapon_stat_split', 'damage_hierarchy'],
    deepLink: { tab: 'weapons', label: 'Browse Armory & Gear' },
  },
  {
    id: 'runic_affix_forge',
    title: 'Runic Affix Crafting Forge & Support Runes',
    letter: 'R',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: 'Crafting',
    summary:
      'Combine Slot Runes, Skill Support Runes, and Pale Bastion Affix Reforging to lock prized Prefix/Suffix mods and tailor any non-Ultra-Mythic piece.',
    bullets: [
      'Lock up to 1 Prefix or Suffix at the Pale Bastion Crafting Bench, then Reroll Suffixes, Reforge unlocked mods, or Augment open affix slots using Salvage Materials.',
      'Socket Slot Runes directly in the Rune Forge tab of Equipment & Gear, and link up to 3 Support Runes per active skill in Spells & Skills.',
      'Salvaging surplus Rare+ gear feeds Gold, Astral Dust, Frost-Iron Ore, and regional reagents directly into your crafting economy.',
    ],
    keywords: ['forge', 'crafting', 'runic', 'affix', 'affixes', 'rune', 'runes', 'support runes', 'lock', 'reroll', 'astral dust'],
    relatedIds: ['modular_spell_skill_forge', 'affix_depth_guide', 'pale_bastion_wings', 'one_handed_no_ward', 'mythic_hybrid_cap'],
  },
  {
    id: 'modular_spell_skill_forge',
    title: '5-Part Spell & Skill Crafting Forge',
    letter: 'C',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: '5-Part Forge',
    summary:
      'Forge completely custom Spells (MAG-scaled) or Martial Skills (ATK-scaled) from 5 rare world-dropped components: 2 Damage Cores, 1 Effect Stone, 1 Inscription, and 1 Finishing Catalyst.',
    formulaLine:
      '2 Damage Cores (Damage Types) + 1 Effect Stone (Single / Cleave [Slash] / AoE [Crush/Spell] / 2×–3× Hit [Pierce] / Chain) + 1 Inscription (Offensive / Defensive / Support / Summon) + 1 Catalyst',
    bullets: [
      'Rare World Parts: Forging components cannot be casually bought—earn them rarely from Dungeon/Gauntlet bosses, World Bosses, Chests, and high-tier expeditions.',
      '2 Damage Cores + 1 Effect Stone lock whether your creation is a MAG Spell or an ATK Skill and determine its split icon colors and weapon/effect shape.',
      'Cleaving Stones forge Scimitar Slashing Cleaves; Shockwave AoE Stones pair with Hammer Crushing/Spell AoEs; Multi-Hit Stones forge Piercing Spears with colored hit arrowheads; Chain Stones create ricochet links.',
      'Inscription determines whether the ability acts as Offensive, Defensive (Ward/Guard), Support (Buff/Heal), or Summon.',
    ],
    keywords: ['5-part', 'spell crafting', 'skill crafting', 'damage core', 'effect stone', 'inscription', 'catalyst', 'forge', 'cleave', 'chain', 'tri hit'],
    relatedIds: ['spell_vs_skill_taxonomy', 'runic_affix_forge', 'post_tier2_no_regen'],
    deepLink: { tab: 'skills', label: 'Inspect Crafted Spells & Icon Key' },
  },
  {
    id: 'mythological_artifacts',
    title: 'Mythological Artifact Loot',
    letter: 'M',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: 'Relics',
    summary:
      'Realm Guardians, Horseman bosses, and high-tier expeditions can drop storied Mythological Artifacts with iconic lore and build-defining effects.',
    bullets: [
      'Mythological Artifacts are protected from auto-salvage and stand out with radiant relic frames in your Loot Vault.',
      'Combine Artifacts with Regional Sets and Realm Shrine blessings to push deeper into Tier 10 Leaderboards.',
    ],
    keywords: ['artifact', 'artifacts', 'mythological', 'relic', 'drop', 'loot', 'legendary'],
    relatedIds: ['realm_portals_damage_push', 'mythic_hybrid_cap', 'combat_hud_autoloot'],
    deepLink: { tab: 'weapons', label: 'View Relic & Artifact Catalog' },
  },

  // Chapter 6 — Companions & Summons
  {
    id: 'summon_cap_rules',
    title: 'Summon, Rush Attack & Abomination Rules',
    letter: 'S',
    chapterId: 'companions_summons',
    category: 'Companions',
    shortTag: 'Summons & Rush',
    summary:
      'Base Shadowmancer and Warden fire direct rush attacks by default; Spirit Warden uses non-summoner offensive spirit spells (0 pets), while Necro-Sovereign commands up to 6 summons and can Sacrifice them for an Abomination.',
    formulaLine: 'Base Rush Default (Shadowmancer & Warden) · Spirit Warden: 0 Pets (Offensive Spirit Spells) · Necro-Sovereign: Up to 6 Summons -> Sacrifice for Abomination',
    bullets: [
      'Base Shadowmancer (Realmshifter) and Warden (Shapeshifter) hurl spectral/primal rush attacks directly into enemies by default rather than keeping persistent minions.',
      'Spirit Warden is a non-summoner offensive spirit spellcaster (0 persistent pets) with Spirit Resonance (+35% spell DMG, 50% armor pierce, guaranteed status procs), Grove Aura & Briar Counter.',
      'Necro-Sovereign Shadowmancer builds up to 6 active summons with Soul-Link damage splitting, unlocking the Sacrifice button at 6 summons to summon an Abomination.',
    ],
    keywords: ['summon', 'summons', 'rush', 'spirit warden', 'necro-sovereign', 'abomination', 'soul-link', '6'],
    relatedIds: ['companion_roles_guard_share', 'pack_commands_taming', 'endgame_ascensions'],
    deepLink: { tab: 'pets', label: 'Open Companions & Pets' },
  },
  {
    id: 'companion_roles_guard_share',
    title: 'Companion Pets, Overworld Trailing & Guard-Share',
    letter: 'C',
    chapterId: 'companions_summons',
    category: 'Companions',
    shortTag: 'Companions',
    summary:
      'Equipped Companion Pets trail beside your hero across the overworld, grant permanent passive bonuses (combat or loot utility), cannot be killed in battle, and specialize as Strikers, Guardians, or Mystics.',
    bullets: [
      'Overworld Trailing & Utility Passives: Your active Companion Pet follows behind you as you explore Pangaea. Seasonal companions like the Midwinter Frost-Fox Pup grant a +10% Loot, Souls & Frost Shards utility passive alongside icy Ward/Slow support.',
      'Striker: Adds offensive follow-ups, elemental pressure, and Bleed/Poison/Burn procs.',
      'Guardian: High Block % and Guard-Share interception — leaps in front of enemy strikes and Boss Ultimates to shield your hero.',
      'Mystic & Ward Support: Channels Ward barriers, Healing pulses, and tactical slows/debuffs.',
    ],
    keywords: ['companion', 'companions', 'pet', 'pets', 'frost-fox pup', 'frost fox', 'trailing', 'striker', 'guardian', 'mystic', 'guard-share', 'guard share', 'intercept', 'block'],
    relatedIds: ['summon_cap_rules', 'pack_commands_taming', 'live_events_midwinter', 'turn_order_and_ultimates'],
    deepLink: { tab: 'pets', label: 'Inspect Companion Pets' },
  },
  {
    id: 'pack_commands_taming',
    title: 'Pack Commands, Companion Taming & Seasonal Pets',
    letter: 'P',
    chapterId: 'companions_summons',
    category: 'Companions',
    shortTag: 'Taming',
    summary:
      'Tame wild creatures from combat, recruit companions at Biome Spell Shops, or unlock permanent seasonal companions like the Frost-Fox Pup in the Event Exchange Shop—then equip them per Activity Loadout.',
    bullets: [
      'Equip, rename, and compare your unlocked Companions in the Pets tab (accessible from the Radial Hub or STATUS screen).',
      'Save different Companion Pets into your Activity-Based Loadouts (e.g., Frost-Fox Pup for Overworld Farming, Guardian tank for World Boss/Raid).',
      'Use Pack Commands and Warden Spirit Bond skills to coordinate focus-fire or rally Guard-Share defenses before a boss telegraph.',
    ],
    keywords: ['pack command', 'pack commands', 'tame', 'taming', 'pet shop', 'rename', 'seasonal pet', 'frost-fox pup'],
    relatedIds: ['summon_cap_rules', 'companion_roles_guard_share', 'activity_loadouts'],
    deepLink: { tab: 'pets', label: 'View Tameable & Seasonal Companions' },
  },

  // Chapter 7 — Stronghold Wings, Realms & Bestiary
  {
    id: 'pale_bastion_wings',
    title: 'The Pale Bastion & Four Horsemen Wings',
    letter: 'P',
    chapterId: 'stronghold_realms',
    category: 'Stronghold & Realms',
    shortTag: 'Throne World',
    summary:
      'The walled Throne World of The Pale Bastion gathers all Four Horsemen wings, endgame crafting, Ascension selection, and the Training Altar under one roof.',
    bullets: [
      'Wing of War: Challenge War · 1st Horseman in brutal martial combat.',
      'Wing of Conquest: Challenge Conquest · Horse Rider amidst crowned banners.',
      'Wing of Famine: Challenge Famine · Horse Rider and spend Aether Marks at the Aether Reliquary.',
      'Throne of Death: Speak with Death · 4th Horseman to unseal Death’s Pale Seal and face the pale sovereign.',
      'Core Bastion Buildings: Stronghold Wings Hall (Crucible, Trophies & Vaults), Runic Affix Crafting Forge, Altar of Ascension, and Training Altar.',
    ],
    keywords: ['pale bastion', 'stronghold', 'wings', 'war', 'conquest', 'famine', 'death', 'horseman', 'horsemen', 'aether reliquary', 'altar of ascension', 'stronghold wings hall'],
    relatedIds: ['runic_affix_forge', 'endgame_ascensions', 'training_altar_bestiary'],
    deepLink: { tab: 'landmarks', label: 'Inspect World & Bastion Landmarks' },
  },
  {
    id: 'realm_portals_damage_push',
    title: 'Realm Portals (T1–T10), 1% Yield & Damage-Push Trials',
    letter: 'R',
    chapterId: 'stronghold_realms',
    category: 'Stronghold & Realms',
    shortTag: 'Realms',
    summary:
      'Realm Portals open progressively along the Tier Focus Guide (T1–T10) for Standard Realm Battles, culminating in the competitive Tier 10 Damage-Push Trial and global Leaderboards.',
    bullets: [
      'Enter Realm Portals directly through their physical gates within the world, or via the World Atlas once unlocked/attuned.',
      'Standard Realm Battles open early as you progress through Tiers 1–9, granting a 1% Standard Realm Battle yield flow plus Mythological Artifact drops.',
      'Reaching Tier 10 unlocks the competitive Damage-Push Trial where your highest damage burst and turns survived post to global Firebase Realm Leaderboards.',
      'Character names submitted to Leaderboards pass through the built-in character name profanity filter.',
    ],
    keywords: ['realm', 'realms', 'portal', 'portals', 'damage push', 'damage-push', 'leaderboard', 'leaderboards', '1%', 'yield', 'tier 10', 'tier focus guide'],
    relatedIds: ['realm_shrines_iceland', 'pale_bastion_wings', 'mythological_artifacts'],
    deepLink: { tab: 'tiers', label: 'View Tier Focus Guide & Realms' },
  },
  {
    id: 'realm_shrines_iceland',
    title: '5% Realm Shrines & Iceland Realm Room',
    letter: 'I',
    chapterId: 'stronghold_realms',
    category: 'Stronghold & Realms',
    shortTag: 'Blessings',
    summary:
      'Defeating Standard Realm Guardians empowers their Realm Shrine to grant permanent +5% stat blessings and unlocks the mythic Iceland Realm Room.',
    bullets: [
      'Track claimed and ready Realm Shrine blessings via the Shrines tracker chip in the Top HUD.',
      'Each Realm Shrine grants a permanent +5% stat blessing to your hero once unlocked and claimed.',
      'Conquering the realm milestones unlocks the Iceland Realm Room sanctuary and its northern throne encounter.',
    ],
    keywords: ['shrine', 'shrines', '5%', 'blessing', 'blessings', 'iceland', 'iceland realm room', 'tracker'],
    relatedIds: ['realm_portals_damage_push', 'pale_bastion_wings'],
    deepLink: { tab: 'tiers', label: 'Inspect Realm Progression' },
  },
  {
    id: 'training_altar_bestiary',
    title: 'Training Altar & Discovery-Gated Bestiary',
    letter: 'T',
    chapterId: 'stronghold_realms',
    category: 'Stronghold & Realms',
    shortTag: 'Practice & Lore',
    summary:
      'Test any skill bar or Ascension build in full-combat Training Altar encounters inside The Pale Bastion, and unlock Bestiary cards by encountering foes in the world.',
    bullets: [
      'Training Altar runs full turn-based combat encounters with configurable sparring targets so you can measure damage hierarchy, Elemental Triad timing, and Guard/Ward mitigation safely.',
      'Bestiary entries are discovery-gated: encounter and defeat monsters, dungeon guardians, and Realm bosses to reveal their weaknesses, immunities, and drop tables.',
    ],
    keywords: ['training altar', 'training', 'dummy', 'sparring', 'bestiary', 'discovery', 'monsters', 'enemies'],
    relatedIds: ['pale_bastion_wings', 'damage_hierarchy', 'combat_hud_autoloot'],
    deepLink: { tab: 'bestiary', label: 'Open Bestiary Archive' },
  },
  {
    id: 'boss_raid_cooldowns',
    title: '30-Minute Boss & Raid Cooldowns',
    letter: 'B',
    chapterId: 'stronghold_realms',
    category: 'Stronghold & Realms',
    shortTag: '30m Lockout',
    summary:
      'Seasonal Event Bosses and Event Raids use a fair, clock-skew-safe 30-minute cooldown timer that is shared between the Event Hub and overworld encounters and tracked live in your HUD status drawer.',
    formulaLine:
      'Event Boss Lockout: 30:00 · Event Raid Lockout: 30:00 · Clock-Skew Safe (backward clock jumps safely clamp to 30m max)',
    bullets: [
      'Shared Overworld & Hub Timer: Challenging Ymir-Vane, the Glacial Regent directly on the overworld or summoning him from the Event Hub starts the exact same 30-minute Boss lockout.',
      'HUD Status Drawer Tracking: Tap the compact buffs/status pill in the top HUD anytime to inspect remaining MM:SS lockout timers for Event Bosses and Raids alongside your active pet passives and shrine buffs.',
      'Clock-Skew Safety: Timers automatically clamp if your device clock shifts backward while offline, ensuring players are never permanently locked out.',
      'While waiting on a boss timer, hunt Rime-Touched roamers, open Frostbound Chests, or finish Daily Winter Bounties to keep stacking Frost Shards.',
    ],
    keywords: [
      'cooldown',
      'cooldowns',
      '30 minute',
      '30-minute',
      '30m',
      'lockout',
      'timer',
      'event boss',
      'raid cooldown',
      'ymir-vane',
      'hud drawer',
    ],
    relatedIds: ['live_events_midwinter', 'turn_order_and_ultimates', 'activity_loadouts'],
    deepLink: { tab: 'live_events', label: 'Inspect Live Events & Boss Rules' },
  },
  {
    id: 'card_duels_guide',
    title: 'Chronicles of Aether: 42-Card Deck Rules',
    letter: 'C',
    chapterId: 'hud_controls',
    category: 'HUD & Controls',
    shortTag: 'Card Duels',
    summary:
      'Build 42-card decks inside Deck Builder, collect species from packs & Champions, and challenge NPC Duelists across Pangaea.',
    formulaLine:
      'Deck Size: 42 Cards Exact · Max Copies: 4 Standard / 1–2 Boss & Mythic · Save up to 3 Biome Affinity Presets',
    bullets: [
      'Use Auto-Build 42 or Auto-Fill to rapidly construct a legal deck balancing Energy, Creatures/Pets, Trainers, and Mythic finishers.',
      'Drag cards or tap + from your Binder to customize, then assign a Region Affinity before saving into your 3 preset slots.',
      'Challenge Regional Champions in the Duelists tab or duel roving NPCs on the map to earn Gold, Booster Packs, and Champion Badges.',
    ],
    keywords: ['card', 'cards', 'deck', 'deck builder', 'duel', 'duelist', 'chronicles of aether', '42', 'champion', 'binder'],
    relatedIds: ['radial_hub_status', 'quest_markers_tracking'],
  },
  {
    id: 'bounties_exploration_guide',
    title: 'Bounties, Milestones, Raids & Boss Runes',
    letter: 'B',
    chapterId: 'stronghold_realms',
    category: 'Stronghold & Realms',
    shortTag: 'Bounties & Raids',
    summary:
      'Track regional extermination Bounties, tiered Soul Milestones, Raid Intensity difficulty, and World Event Bosses from your hub.',
    bullets: [
      'Bounties & Milestones: Complete regional contracts and lifetime tracks for steady Souls, then claim unlocked Mythic Avatars for your Wardrobe.',
      'Boss & Raid Runes: Burn Runes from your Bag to summon tier-scaled Bosses or persistent multi-phase Raids anytime; scale Raid Intensity for bonus drops.',
      'Celestial World Events: Weather-triggered bosses spawn across Pangaea—defeat them for Aether Marks redeemable in the Aether Reliquary.',
    ],
    keywords: ['bounty', 'bounties', 'milestone', 'milestones', 'boss rune', 'raid rune', 'raid intensity', 'world event', 'aether mark'],
    relatedIds: ['boss_raid_cooldowns', 'pale_bastion_wings', 'quest_markers_tracking'],
  },

  // Chapter 8 — Live Events & Seasons
  {
    id: 'live_events_midwinter',
    title: 'Midwinter: The Frostbound Sovereign (Dec 12 – Jan 5)',
    letter: 'M',
    chapterId: 'live_events_seasons',
    category: 'Live Events & Seasons',
    shortTag: 'Seasonal Event',
    summary:
      'Pangaea’s flagship winter festival brings cross-biome snowfall, Frostbound Treasure Chests, Rime-Touched roamers, Ymir-Vane, the Glacial Regent, Frost Shards, a 3-part story questline, daily bounties, and permanent frost rewards.',
    formulaLine:
      'Schedule: Dec 12 – Jan 5 (Calendar + Remote Config · 100% Offline) · Currency: Frost Shards · Boss Lockout: 30m',
    bullets: [
      'Overworld Atmosphere: Gentle falling snow sweeps across every biome while Midwinter is active, spawning glowing Frostbound Treasure Chests (+18 Frost Shards) and Rime-Touched roamers (Frostbound Stalker, Glacial Wisp, Rimeguard Sentinel).',
      '3-Part Story Chain & Daily Bounties: Complete Chill on the Wind (8 Rime-Touched foes), Shards of the Solstice (3 Frostbound Chests or 25 Frost Shards), and Shatter the Regent’s Crown (defeat Ymir-Vane), plus 2 repeatable Daily Winter Bounties refreshing each midnight.',
      'Event Boss — Ymir-Vane, the Glacial Regent: Weak to Fire, resists Ice/Water. Cycles 3 telegraphed Frost-Shatter Blizzard phases on a shared 30-minute lockout, awarding Frost Shards plus a 35% chance at a rare Midwinter relic/weapon (including Regent’s Frostbound Signet).',
      'Midwinter Exchange Shop (Permanent Rewards): 4 class-matched 2D articulated Frost Weapons (Glacierbreaker Greatsword, Rimefang Daggers, Solstice Longbow, Permafrost Sceptre), the Frost-Fox Pup companion pet (+10% Loot & Frost Shards), the equippable Solstice Warden player title, and repeatable Midwinter Booster Card Packs.',
      'Permanent Persistence: Every Frost Shard, weapon, companion pet, title, and booster card you unlock saves permanently to local storage and Firestore cloud sync after Midwinter concludes.',
    ],
    keywords: [
      'midwinter',
      'frostbound sovereign',
      'frost shards',
      'ymir-vane',
      'ymir vane',
      'glacial regent',
      'rime-touched',
      'frostbound stalker',
      'glacial wisp',
      'rimeguard sentinel',
      'frostbound chest',
      'frost-fox pup',
      'glacierbreaker',
      'rimefang',
      'solstice longbow',
      'permafrost sceptre',
      'solstice warden',
      'booster pack',
      'seasonal event',
      'live events',
    ],
    relatedIds: ['boss_raid_cooldowns', 'companion_roles_guard_share', 'quest_markers_tracking', 'zodiac_astral_loom'],
    deepLink: { tab: 'live_events', label: 'Open Live Events & Midwinter Guide' },
  },
];

const GLOSSARY_MAP_BASE: Record<string, EncyclopediaGlossaryEntry> = Object.fromEntries(
  ENCYCLOPEDIA_GLOSSARY_ENTRIES.map((e) => [e.id, e])
);

if (GLOSSARY_MAP_BASE.zodiac_astral_loom) {
  GLOSSARY_MAP_BASE.zodiac_constellation_tree = GLOSSARY_MAP_BASE.zodiac_astral_loom;
}

export const ENCYCLOPEDIA_GLOSSARY_BY_ID: Record<string, EncyclopediaGlossaryEntry> =
  GLOSSARY_MAP_BASE;

export const STAT_HELP_TO_GLOSSARY_ID: Record<string, string> = {
  hp: 'core_attributes',
  resource: 'class_resources',
  atk: 'core_attributes',
  mag: 'core_attributes',
  def: 'defense_vs_resistance',
  res: 'defense_vs_resistance',
  spd: 'core_attributes',
  crit: 'crit_and_dot_rules',
  critMult: 'crit_and_dot_rules',
  ward: 'ward_and_guard',
  viewDistance: 'radial_hub_status',
  experience: 'realm_portals_damage_push',
  next_level: 'realm_portals_damage_push',
};

export const QUICK_CROSSLINK_KEYWORDS: Array<{ label: string; articleId: string }> = [
  { label: 'Soul Skill Leveling', articleId: 'soul_skill_leveling' },
  { label: `${CRIMSON_MOON_DLC_ENABLED ? 10 : 9} Lineages & Ascensions`, articleId: 'eight_base_classes' },
  { label: `${CRIMSON_MOON_DLC_ENABLED ? 20 : 18} Ascensions`, articleId: 'endgame_ascensions' },
  { label: 'Zodiac Astral Loom', articleId: 'zodiac_astral_loom' },
  { label: 'Affixes & Pacts', articleId: 'affix_depth_guide' },
  { label: 'Midwinter Event', articleId: 'live_events_midwinter' },
  { label: '30m Boss Cooldowns', articleId: 'boss_raid_cooldowns' },
  { label: 'Bounties & Raids', articleId: 'bounties_exploration_guide' },
  { label: '42-Card Duels', articleId: 'card_duels_guide' },
  { label: 'Activity Loadouts', articleId: 'activity_loadouts' },
  { label: 'Quest Tracking', articleId: 'quest_markers_tracking' },
  { label: 'Spell vs. Skill & Icons', articleId: 'spell_vs_skill_taxonomy' },
  { label: 'Tier 3+ No Auto-Regen', articleId: 'post_tier2_no_regen' },
  { label: '5-Part Spell & Skill Forge', articleId: 'modular_spell_skill_forge' },
  { label: 'Defense vs. Resistance', articleId: 'defense_vs_resistance' },
  { label: 'Ward & Guard', articleId: 'ward_and_guard' },
  { label: 'Oiled & Synergies', articleId: 'oiled_and_synergies' },
  { label: 'Summons & Rush Attacks', articleId: 'summon_cap_rules' },
  { label: 'Pale Bastion Wings', articleId: 'pale_bastion_wings' },
];

const SEARCH_SYNONYMS: Record<string, string[]> = {
  soul: ['souls', 'skill leveling', 'potency', 'rank 5', 'apex'],
  zodiac: ['astral loom', 'constellation', 'horoscope', 'fork', 'convergence', 'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'],
  loom: ['zodiac astral loom', 'horoscope', 'origin anchor', 'sky domain', 'keystone', 'fork', 'convergence'],
  horoscope: ['zodiac astral loom', 'socket', 'luck', 'exp gain', 'stats'],
  constellation: ['zodiac astral loom', 'stars', 'horoscope', 'sky domain'],
  exorcist: ['sigils', 'binding sigils', 'anathema', 'vessel of grace', 'vessel of damnation', 'holy', 'white and gold'],
  skald: ['rolling note buffer', 'war-hymn', 'shield-wall saga', 'sunder dirge', 'blood-oath chant', 'storm-refrain', 'crescendo', 'harmonic skald', 'iron-horn skald', 'death-horn'],
  affix: ['prefix', 'suffix', 'pact', 'pierce', 'trigger', 'crafting', 'forge'],
  prefix: ['affix', 'suffix', 'pact', 'pierce'],
  suffix: ['affix', 'prefix', 'trigger', 'ward'],
  pact: ['affix', 'trade-off', 'titan', 'glassweaver', 'martyr'],
  card: ['deck', 'duel', 'duelist', 'chronicles of aether', '42'],
  bounty: ['bounties', 'milestone', 'raid rune', 'boss rune', 'world event'],
  midwinter: ['frostbound sovereign', 'ymir-vane', 'frost shards', 'frost-fox pup', 'rime-touched', 'glacierbreaker', 'rimefang', 'solstice longbow', 'permafrost sceptre'],
  ymir: ['ymir-vane', 'glacial regent', 'midwinter', 'lockout', '30m'],
  cooldown: ['30-minute', 'lockout', 'boss', 'raid', 'timer'],
  loadout: ['activity loadouts', 'preset', 'horoscope', 'farming', 'raid'],
  quest: ['quest markers', 'tracking', 'pin', 'bounty'],
  mage: ['omnimancer', 'astral', 'triad', 'mana burn'],
  omnimancer: ['mage', 'triad', 'astral', 'mana burn'],
  res: ['resistance', 'heal', 'ward', 'cleanse', 'magic'],
  resistance: ['res', 'heal', 'ward', 'cleanse'],
  def: ['defense', 'guard', 'physical', 'bleed', 'poison'],
  defense: ['def', 'guard', 'armor'],
  crit: ['critical', 'multiplier', 'dot', 'overflow'],
  oil: ['oiled', 'combustion', 'synergy'],
  oiled: ['oil', 'physical', 'combustion'],
  summon: ['companion', 'pet', 'warden', 'spirit warden', 'necro-sovereign', 'abomination'],
  pet: ['companion', 'frost-fox pup', 'summon', 'guardian', 'striker', 'mystic'],
  horseman: ['pale bastion', 'war', 'conquest', 'famine', 'death'],
  horsemen: ['pale bastion', 'war', 'conquest', 'famine', 'death'],
  wand: ['wands', 'staff', 'sceptre', 'magic', 'weapon'],
  ward: ['shield', 'barrier', 'resistance', '1h'],
  f1: ['shortcut', 'hotkey', 'keyboard'],
  forge: ['runic', 'affix', 'crafting', 'rune', '5-part', 'damage core', 'effect stone', 'inscription'],
  shrine: ['blessing', '5%', 'iceland', 'realm'],
  cleave: ['scimitar', 'slash', 'slashing', 'swipe'],
  chain: ['ricochet', 'arc', 'bounce', 'multi-target'],
  tri: ['tri hit', '2x hit', '3x hit', 'arrowheads', 'pierce', 'spear'],
  regen: ['auto-regen', 'tier 2', 'tier 3', 'gauntlet', 'dungeon', 'waves', 'potions'],
  holy: ['white and gold', 'exorcist', 'sanctum', 'consecrated'],
};

function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9%+/\\\- ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function boundedLevenshtein(a: string, b: string, maxDist: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (la === 0) return lb;
  if (lb === 0) return la;

  let prev = new Array<number>(lb + 1);
  let curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb];
}

function isOrderedSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 3) return false;
  let ni = 0;
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
    if (haystack.charCodeAt(hi) === needle.charCodeAt(ni)) {
      ni++;
    }
  }
  return ni === needle.length;
}

export function fuzzyScoreFields(query: string, fields: string[]): number {
  const normalizedQuery = normalizeToken(query);
  if (!normalizedQuery) return 1;

  const normalizedFields = fields
    .filter(Boolean)
    .map((f) => normalizeToken(f))
    .filter(Boolean);
  if (normalizedFields.length === 0) return 0;

  const combined = normalizedFields.join(' ');
  const primaryTitle = normalizedFields[0] ?? '';

  if (primaryTitle === normalizedQuery) return 220;
  if (primaryTitle.startsWith(normalizedQuery)) return 170;
  if (primaryTitle.includes(normalizedQuery)) return 135;
  if (combined.includes(normalizedQuery)) return 105;

  const queryTokens = normalizedQuery.split(' ').filter(Boolean);
  const candidateWords = Array.from(new Set(combined.split(' ').filter(Boolean)));

  let totalScore = 0;
  let matchedTokens = 0;

  for (const token of queryTokens) {
    let bestTokenScore = 0;

    if (primaryTitle.includes(token)) {
      bestTokenScore = Math.max(bestTokenScore, 75);
    } else if (combined.includes(token)) {
      bestTokenScore = Math.max(bestTokenScore, 52);
    }

    const synonyms = SEARCH_SYNONYMS[token];
    if (synonyms && bestTokenScore < 50) {
      for (const syn of synonyms) {
        if (primaryTitle.includes(syn)) {
          bestTokenScore = Math.max(bestTokenScore, 60);
          break;
        }
        if (combined.includes(syn)) {
          bestTokenScore = Math.max(bestTokenScore, 44);
        }
      }
    }

    if (bestTokenScore < 44 && token.length >= 3) {
      const maxDist = token.length >= 7 ? 2 : 1;
      for (const word of candidateWords) {
        if (Math.abs(word.length - token.length) > maxDist) continue;
        const dist = boundedLevenshtein(token, word, maxDist);
        if (dist <= maxDist) {
          const score = dist === 1 ? 42 : 28;
          if (score > bestTokenScore) bestTokenScore = score;
          if (dist === 1) break;
        }
      }
    }

    if (bestTokenScore === 0 && token.length >= 3) {
      for (const word of candidateWords) {
        if (word.length <= token.length + 5 && isOrderedSubsequence(token, word)) {
          bestTokenScore = 20;
          break;
        }
      }
    }

    if (bestTokenScore > 0) {
      matchedTokens++;
      totalScore += bestTokenScore;
    }
  }

  if (queryTokens.length === 1) {
    return matchedTokens === 1 ? totalScore : 0;
  }
  const minRequired = queryTokens.length >= 3 ? Math.ceil(queryTokens.length * 0.67) : queryTokens.length;
  if (matchedTokens < minRequired) return 0;
  return totalScore + matchedTokens * 12;
}

// =============================================================================
// TAWERET 3-PHASE HANDS-ON TUTORIAL QUEST (SINGLE SOURCE OF TRUTH)
// =============================================================================

export type TaweretTutorialPhaseId = 'phase_1_loadout' | 'phase_2_combat' | 'phase_3_progression';

export type TaweretTutorialStepId =
  | 'open_status_page'
  | 'inspect_gear_skills'
  | 'combat_basic_strike'
  | 'combat_class_skill_status'
  | 'combat_companion_finisher'
  | 'inspect_stronghold_wings'
  | 'open_encyclopaedia_almanac'
  | 'open_realm_portal';

export interface TaweretTutorialStepDef {
  id: TaweretTutorialStepId;
  phaseId: TaweretTutorialPhaseId;
  title: string;
  description: string;
  coachTip: string;
  actionLabel: string;
  encyclopediaArticleId: string;
}

export interface TaweretTutorialPhaseDef {
  id: TaweretTutorialPhaseId;
  phaseNumber: 1 | 2 | 3;
  title: string;
  subtitle: string;
  rewardHint: string;
  steps: TaweretTutorialStepDef[];
}

export const TAWERET_ALMANAC_REWARD = {
  gold: 150,
  aetherMarks: 25,
  label: '+150 Gold & +25 Aether Marks (Starter Almanac Bonus)',
};

export const TAWERET_TUTORIAL_PHASES: TaweretTutorialPhaseDef[] = [
  {
    id: 'phase_1_loadout',
    phaseNumber: 1,
    title: 'Phase 1 · Welcome & Loadout Basics',
    subtitle: 'Check your STATUS medallion, starter weapon isolation, and Lineage skill loadout.',
    rewardHint: 'Prepares your hero before stepping into combat.',
    steps: [
      {
        id: 'open_status_page',
        phaseId: 'phase_1_loadout',
        title: 'Open Player Stat Page (STATUS)',
        description:
          'Tap the central STATUS medallion to view your HP, ATK, MAG, DEF, RES, Crit Chance, and live Lineage resource.',
        coachTip:
          'Tip: Tap any [?] icon inside STATUS to see its exact combat formula and open the matching Encyclopedia page.',
        actionLabel: 'Open STATUS Page',
        encyclopediaArticleId: 'radial_hub_status',
      },
      {
        id: 'inspect_gear_skills',
        phaseId: 'phase_1_loadout',
        title: 'Inspect Starter Gear & Equipped Skills',
        description:
          'Verify your main weapon matches your Lineage stat (Staffs/Wands = MAG; Swords/Bows/Daggers = ATK; 1H weapons grant 0 Ward) and review your active skill bar.',
        coachTip:
          'Tip: You can apply a curated Showcase Preset in your Skills/Lineage tab at any time for a ready-to-play rotation.',
        actionLabel: 'Inspect Gear & Skills',
        encyclopediaArticleId: 'weapon_stat_split',
      },
    ],
  },
  {
    id: 'phase_2_combat',
    phaseNumber: 2,
    title: 'Phase 2 · Controlled Combat & Mechanics Drill',
    subtitle: 'Run a low-risk sparring skirmish with live step-by-step coaching from Taweret.',
    rewardHint: 'Teaches resource building, Guard/Ward/status setup, and finishers.',
    steps: [
      {
        id: 'combat_basic_strike',
        phaseId: 'phase_2_combat',
        title: '1. Basic Attack / Resource-Building Strike',
        description:
          'Open the skirmish with a Basic Attack or starter strike to build your Lineage resource and gauge enemy affinities.',
        coachTip:
          'Tip: Basic strikes build tempo cleanly while you read enemy weaknesses and status immunities.',
        actionLabel: 'Launch Combat Drill',
        encyclopediaArticleId: 'damage_hierarchy',
      },
      {
        id: 'combat_class_skill_status',
        phaseId: 'phase_2_combat',
        title: '2. Cast a Lineage Skill, Guard/Ward, or Status Primer',
        description:
          'Use an active Lineage skill, defensive Guard (DEF) / Ward (RES), or status primer (like Oiled, Burn, Bleed, or Wet).',
        coachTip:
          'Tip: Combining statuses like Oiled + Fire or Wet + Storm triggers explosive Elemental Synergies.',
        actionLabel: 'Launch Combat Drill',
        encyclopediaArticleId: 'oiled_and_synergies',
      },
      {
        id: 'combat_companion_finisher',
        phaseId: 'phase_2_combat',
        title: '3. Command Companion / Lineage Mechanic or Execute Finisher',
        description:
          'Use your Lineage mechanic (Triad, Flow, Top-Bar Stances, Spirit Bond, or rush strikes) or finish the sparring target.',
        coachTip:
          'Tip: Guardian companions intercept lethal blows with Guard-Share while Strikers pile on extra pressure.',
        actionLabel: 'Launch Combat Drill',
        encyclopediaArticleId: 'companion_roles_guard_share',
      },
    ],
  },
  {
    id: 'phase_3_progression',
    phaseNumber: 3,
    title: 'Phase 3 · Stronghold, Encyclopedia & Realm Portals',
    subtitle: 'Preview The Pale Bastion Horsemen wings, claim your Almanac bonus, and embark on Realm hunts.',
    rewardHint: 'Awards +150 Gold & +25 Aether Marks on Encyclopedia check-in.',
    steps: [
      {
        id: 'inspect_stronghold_wings',
        phaseId: 'phase_3_progression',
        title: 'Inspect Stronghold Wings (War, Conquest, Famine & Reliquary)',
        description:
          'Review The Pale Bastion’s Stronghold Wings — War, Conquest, Famine (Aether Reliquary), Death, Altar of Ascension, and Runic Affix Forge.',
        coachTip:
          'Tip: The Pale Bastion sits in Iceland and houses all endgame wings, crafting, and the full-combat Training Altar.',
        actionLabel: 'Preview Stronghold Wings',
        encyclopediaArticleId: 'pale_bastion_wings',
      },
      {
        id: 'open_encyclopaedia_almanac',
        phaseId: 'phase_3_progression',
        title: 'Open the Encyclopedia (Claim Starter Almanac Bonus)',
        description:
          'Open the searchable Encyclopedia from Taweret’s prompt (or press H / F1 anytime) to claim +150 Gold & +25 Aether Marks.',
        coachTip:
          'Tip: Use the Encyclopedia’s instant fuzzy search bar or A–Z index whenever you have a question about stats, bosses, or gear.',
        actionLabel: 'Open Encyclopedia (+Reward)',
        encyclopediaArticleId: 'shortcuts_navigation',
      },
      {
        id: 'open_realm_portal',
        phaseId: 'phase_3_progression',
        title: 'Survey Realm Portals & Tier 1 Hunt Plan',
        description:
          'Review the Realm Portals reference on the Tier Focus Guide, then travel to a portal in the world (or use an unlocked portal on the World Atlas) to start your Tier 1 hunt.',
        coachTip:
          'Tip: Stepping into a Realm Portal in the world unlocks it on the World Atlas for future Standard Battles and Tier 10 Damage-Push Trials.',
        actionLabel: 'View Realm Guide',
        encyclopediaArticleId: 'realm_portals_damage_push',
      },
    ],
  },
];

export interface ResolvedTaweretProgress {
  steps: Record<TaweretTutorialStepId, boolean>;
  phaseDone: Record<TaweretTutorialPhaseId, boolean>;
  completedCount: number;
  totalSteps: number;
  allComplete: boolean;
  almanacRewardClaimed: boolean;
  activePhaseNumber: 1 | 2 | 3;
}

export function computeTaweretTutorialProgress(hero: HeroBuildState): ResolvedTaweretProgress {
  const tut: TaweretTutorialState = hero.taweretTutorial ?? {};
  const legacyClaimed = hero.unlockedShrineIds?.includes('taweret-onboarding') ?? false;
  const hasKills = (hero.grind?.enemiesSlain ?? 0) > 0;
  const hasEquippedItems = Object.values(hero.equippedSlots ?? {}).some(Boolean);
  const hasEquippedSkills = (hero.equippedActiveSkillIds ?? []).length > 0;
  const hasRealmProgress =
    (hero.defeatedStandardRealms ?? []).length > 0 || (hero.claimedRealmBlessings ?? []).length > 0;
  const hasBastionProgress =
    Boolean(hero.paleBastionQuest?.visitedWings) ||
    Boolean(hero.paleBastionQuest?.visitedCrafting) ||
    hero.tier >= 10;

  const steps: Record<TaweretTutorialStepId, boolean> = {
    open_status_page: Boolean(tut.openedStatusPage || tut.completed || legacyClaimed),
    inspect_gear_skills: Boolean(
      tut.inspectedGearOrSkills ||
        tut.completed ||
        legacyClaimed ||
        (hasEquippedItems && hasEquippedSkills && hero.level >= 2)
    ),
    combat_basic_strike: Boolean(
      tut.drillBasicAttack || tut.drillCompleted || tut.completed || legacyClaimed || hasKills
    ),
    combat_class_skill_status: Boolean(
      tut.drillClassSkillOrStatus || tut.drillCompleted || tut.completed || legacyClaimed || (hero.grind?.enemiesSlain ?? 0) >= 2
    ),
    combat_companion_finisher: Boolean(
      tut.drillCompanionOrFinisher || tut.drillCompleted || tut.completed || legacyClaimed || (hero.grind?.enemiesSlain ?? 0) >= 3
    ),
    inspect_stronghold_wings: Boolean(
      tut.inspectedStrongholdWings || tut.completed || legacyClaimed || hasBastionProgress
    ),
    open_encyclopaedia_almanac: Boolean(
      tut.openedEncyclopaedia || tut.almanacRewardClaimed || tut.completed || legacyClaimed
    ),
    open_realm_portal: Boolean(
      tut.openedRealmPortal || tut.completed || legacyClaimed || hasRealmProgress
    ),
  };

  const phaseDone: Record<TaweretTutorialPhaseId, boolean> = {
    phase_1_loadout: steps.open_status_page && steps.inspect_gear_skills,
    phase_2_combat:
      steps.combat_basic_strike &&
      steps.combat_class_skill_status &&
      steps.combat_companion_finisher,
    phase_3_progression:
      steps.inspect_stronghold_wings &&
      steps.open_encyclopaedia_almanac &&
      steps.open_realm_portal,
  };

  const stepList = Object.values(steps);
  const completedCount = stepList.filter(Boolean).length;
  const totalSteps = stepList.length;
  const allComplete =
    Boolean(tut.completed) || (phaseDone.phase_1_loadout && phaseDone.phase_2_combat && phaseDone.phase_3_progression);

  const activePhaseNumber: 1 | 2 | 3 = !phaseDone.phase_1_loadout
    ? 1
    : !phaseDone.phase_2_combat
      ? 2
      : 3;

  return {
    steps,
    phaseDone,
    completedCount,
    totalSteps,
    allComplete,
    almanacRewardClaimed: Boolean(tut.almanacRewardClaimed),
    activePhaseNumber,
  };
}