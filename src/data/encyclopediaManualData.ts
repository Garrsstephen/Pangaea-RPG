import type { HeroBuildState, TaweretTutorialState } from '../types/game';
import type { ArchetypeId } from './classData';

export type EncyclopediaChapterId =
  | 'hud_controls'
  | 'stats_mitigation'
  | 'classes_ascensions'
  | 'combat_statuses'
  | 'gear_crafting'
  | 'companions_summons'
  | 'stronghold_realms';

export type EncyclopediaCatalogTabRef =
  | 'guide'
  | 'tiers'
  | 'classes'
  | 'skills'
  | 'weapons'
  | 'effects'
  | 'pets'
  | 'bestiary'
  | 'landmarks';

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
    | 'Stronghold & Realms';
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
      'Radial Player Hub places the central STATUS medallion at the heart of your menu — tap it for full Stat Ledger formulas, dynamic class/lineage resource tracking, and loadout overviews.',
      'Press H or F1 on keyboard (or tap the Tome icon in the top-right HUD / STATUS header) to jump into this Encyclopedia from anywhere — inputs safely ignore shortcuts while typing.',
      'Combat HUD displays turn order, live HP/Resource/Ward bars, clickable buff/debuff pips, and one-tap Encyclopedia [?] links on enemies, skills, and statuses.',
      'Auto-loot & salvage thresholds automatically convert unwanted lower-rarity drops into Gold & Astral Dust while preserving Mythic & Mythological Artifact drops.',
      'Open Settings -> UI to switch between Desktop, Tablet, and Mobile layouts plus HUD scale without restarting your session.',
    ],
    featuredArticleIds: [
      'radial_hub_status',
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
      'Base Critical Chance is 3% for most classes, 5% for Monk & Sword-Dancer, and 7% for Rogue. Base Class + Level Crit Damage Multiplier is capped at +10% (gear/affixes can push total Crit Multiplier higher), and DoT ticks can never crit.',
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
    title: 'Classes, Resources & Endgame Ascensions',
    shortTitle: 'Classes & Ascensions',
    subtitle: '8 Base Archetypes, Omnimancer Elemental Triad, Showcase Presets & 16 Ascensions',
    accentHex: '#A78BFA',
    badgeText: 'Chapter 3',
    summary:
      'Pangaea features 8 distinct Base Classes — including the Omnimancer (Elemental Triad caster) and Tier 7 unlockable Blood Mage — each powered by a bespoke combat resource and branching into 2 Endgame Ascensions (16 total) at the Altar of Ascension.',
    keyTakeaways: [
      '8 Base Classes: Warrior (Stance Poise), Omnimancer (Astral Mana & 3-slot Elemental Triad), Rogue (Shadow & Blood), Warden (Spirit Bond), Shadowmancer (Shadow Focus), Monk (Chi Mana), Sword-Dancer (Flow / Spirit Blades), and Tier 7 Blood Mage (Blood Pact HP).',
      'Class Showcase Presets inside the Class & Loadout screens give a ready-to-play, complementary skill/spell kit that teaches each class and tier rotation.',
      'Omnimancer tracks a 3-slot Elemental Triad (0/3 to 3/3 across Fire, Earth, Storm, Ice/Water, Arcane) to empower prismatic finishers.',
      'Zodiac Constellation Tree spans all 12 Zodiac Star Signs (Aries through Pisces), chaining real stars for permanent +Flat HP, +Flat ATK, +Flat MAG, +Flat DEF, +Flat RES, and +Flat SPD with free respec.',
      'At Tier 10 inside The Pale Bastion, unseal the Altar of Ascension with Death to awaken 1 of 16 Endgame Ascension Classes (2 per base class).',
    ],
    featuredArticleIds: [
      'zodiac_constellation_tree',
      'eight_base_classes',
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
      'Separate a skill’s Type Classification (Magic Spell vs. Physical Skill vs. Support) from its scaling stat. Prime enemies with statuses like Oiled, Wet, Burning, or Bleed to trigger devastating elemental synergies and respect Boss Ultimate telegraphs.',
    keyTakeaways: [
      'Type Classification: Magic Spells cover Fire, Earth, Storm, Ice/Water, Arcane/Astral, Shadow/Hex/Curse; Physical Skills cover Slash, Pierce, Blunt, Bleed, Poison, and Oiled; Support covers Guard (scales DEF), Heal/Ward/Cleanse (scale RES), and Buffs/Stances.',
      'Oiled is classified as a Physical (Skill) status — ignite Oiled targets with Fire to detonate Combustion!',
      'Speed (SPD) decides turn order, while Elemental Synergies (e.g., Wet + Storm = Electrocute, Oiled + Fire = Combustion, Frozen + Blunt = Shatter) multiply burst and trigger custom Web Audio cues.',
      'Boss Ultimates use stepped 50%–1000% Max HP telegraphs — answer heavy telegraphs with Guard, Ward, Cleanse, or Guardian summon interception.',
    ],
    featuredArticleIds: [
      'spell_vs_skill_taxonomy',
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
      'Equip weapons aligned to your scaling stat, balance Big vs. Small armor pieces for Defense and Resistance, chase Mythological Artifacts, and reforge affixes at the Runic Affix Crafting Forge.',
    keyTakeaways: [
      'Standard Weapon Stat Split: Staffs & 1-Handed Wands grant Magic (MAG) only; Bows, Swords, and Daggers grant Attack (ATK) only.',
      'Main 1-Handed Weapons NEVER grant Ward — acquire Ward from Off-Hand Shields/Tombs/Focuses, Chest/Armor pieces, Runes, and Ward spells.',
      'Mythic & Ultra-Mythic Hybrid Cap: combined ATK + MAG hybrid damage scaling on a single Mythic/Ultra-Mythic item is capped at 80% per item.',
      'Big Armor (Chest/Legs/Shields) anchors high Defense & HP while Small Armor (Helm/Gloves/Boots/Jewelry) sharpens Resistance, Speed, and Crit.',
      'Visit the Runic Affix Crafting Forge in The Pale Bastion to lock prized affixes, reroll modifiers, and pair Support Runes with your equipped skills.',
    ],
    featuredArticleIds: [
      'weapon_stat_split',
      'one_handed_no_ward',
      'mythic_hybrid_cap',
      'big_small_armor_balance',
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
    subtitle: 'Dynamic summon caps (3 -> 6), Striker/Guardian/Mystic roles & Guard-Share interception',
    accentHex: '#2DD4BF',
    badgeText: 'Chapter 6',
    summary:
      'Tame beasts and call spirits to fight alongside you. Companions fill Striker, Guardian, or Mystic roles, follow Pack Commands, and intercept lethal blows through Guard-Share.',
    keyTakeaways: [
      'Summon Cap scales by class & Ascension: Base cap is 3 active summons, expanding to 4 for Tier 7+ Warden, 5 for Spirit Warden Ascension, and 6 for Necro-Sovereign Ascension.',
      'Three Companion Roles: Striker (bonus direct/status pressure), Guardian (Guard-Share block & damage interception), and Mystic (Ward, Heal, and status support).',
      'Guard-Share Interception lets Guardian companions & summons absorb enemy strikes aimed at your hero — crucial for surviving Boss Ultimates.',
      'Issue Pack Commands in combat to focus damage, rally defenses, or synchronize with Warden Spirit Bond skills.',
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
    subtitle: 'The Pale Bastion Horsemen, Realm Portals T1–T10, 5% Shrines & Bestiary discovery',
    accentHex: '#F472B6',
    badgeText: 'Chapter 7',
    summary:
      'Explore The Pale Bastion’s walled Throne World and its Four Horsemen wings, push through Tier 1–10 Realm Portals, claim permanent +5% Realm Shrine blessings, unlock the Iceland Realm Room, and fill your discovery-gated Bestiary.',
    keyTakeaways: [
      'The Pale Bastion houses the Four Horsemen wings: Wing of War (War · 1st Horseman), Wing of Conquest (Conquest · Horse Rider), Wing of Famine (Famine · Horse Rider & the Aether Reliquary), and Death · 4th Horseman on His Throne.',
      'Bastion Facilities: Stronghold Wings Hall (Crucible, Trophies & Vaults), Runic Affix Crafting Forge, Altar of Ascension (16 Endgame Classes), and Training Altar (full-combat damage & rotation testing).',
      'Realm Portals open progressively from Tier 1 to Tier 10 for Standard Realm Battles (1% yield flow on standard clear/attempts) with the competitive Tier 10 Damage-Push Trial & global Leaderboards unlocking at Tier 10.',
      'Defeating Standard Realm Guardians unlocks permanent +5% Stat Blessings at each Realm Shrine (tracked in the Shrines HUD chip) and unlocks the Iceland Realm Room.',
      'Bestiary entries unlock as you encounter and defeat creatures across Europe, Ancient Greece, Dungeons, and Outer Realms.',
    ],
    featuredArticleIds: [
      'pale_bastion_wings',
      'realm_portals_damage_push',
      'realm_shrines_iceland',
      'training_altar_bestiary',
    ],
    relatedCatalogTab: 'landmarks',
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
      'Your class or lineage resource (Stance Poise, Astral Mana, Chi Mana, Spirit Bond, Blood Pact, Shadow Focus) dynamically updates in the STATUS header.',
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
      'The Turn-Based Combat HUD surfaces enemy affinities, active buff/debuff chips, Ward shields, and one-tap Encyclopedia links, while post-battle rewards auto-salvage low-tier clutter.',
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
    relatedIds: ['radial_hub_status', 'shortcuts_navigation'],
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
      '1. Base Stat & Skill Scaling: Uses ATK (Physical Skills) or MAG (Magic Spells) multiplied by the skill ratio.',
      '2. Flat Additions: Adds flat skill, rune, and weapon bonus damage.',
      '3. Weapon / Archetype Proficiency: Grants +25% when wielding a proficient weapon class.',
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
      'Critical strikes reward precision builds with class-differentiated base Crit Chance, a strict +10% base Class + Level Crit Damage cap, and clear DoT separation.',
    formulaLine: 'Base Crit: 3% Standard · 5% Monk & Sword-Dancer · 7% Rogue · Base Class+Level Crit Mult Bonus Cap: +10%',
    bullets: [
      'Base Critical Chance starts at 3% for Warrior, Omnimancer, Warden, Shadowmancer, and Blood Mage; 5% for Monk and Sword-Dancer; and 7% for Rogue.',
      'Base Critical Damage Multiplier gained from Class + Level progression is capped at +10% (further Crit Multiplier comes from gear, runes, stances, and Ascension nodes).',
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
      'Every piece of gear, Rune, Shrine blessing, and Tier milestone feeds your core attributes — inspect full itemized sources anytime in the STATUS medallion.',
    bullets: [
      'HP (Health): Your life pool; Blood Mage also spends Blood Pact HP to fuel crimson rituals.',
      'ATK (Attack): Primary offensive scaling stat for Physical Skills and Bows, Swords, and Daggers.',
      'MAG (Magic): Primary offensive scaling stat for Magic Spells and Staffs & 1-Handed Wands.',
      'SPD (Speed): Governs turn initiative in combat and unlocks faster tempo before enemies act.',
    ],
    keywords: ['hp', 'health', 'atk', 'attack', 'mag', 'magic', 'spd', 'speed', 'stats', 'attributes'],
    relatedIds: ['damage_hierarchy', 'defense_vs_resistance', 'weapon_stat_split'],
  },

  // Chapter 3 — Classes, Resources & Ascensions
  {
    id: 'zodiac_constellation_tree',
    title: 'Zodiac Constellation Tree (12 Star Signs)',
    letter: 'Z',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Flat Stats',
    summary:
      'Trace authentic constellation star chains across all 12 Zodiac Star Signs — Aries, Taurus, Gemini, Cancer, Leo, Virgo, Libra, Scorpio, Sagittarius, Capricorn, Aquarius, and Pisces — to unlock pure Flat Stat increases (+Flat HP, +Flat ATK, +Flat MAG, +Flat DEF, +Flat RES, +Flat SPD).',
    formulaLine:
      '12 Signs × 5 Real Stars (4 Chain Stars + 1 Capstone) · Pure Base -> Flat stats · Free leaf refund & full Respec anytime',
    bullets: [
      'Earn Zodiac Star Points automatically as you grow: 1 starter point at Lv.1, +1 every 3 Levels, +2 per Tier advancement, and +1 per Standard Realm Guardian defeated.',
      'Physical & Vanguard Signs: Aries (Hamal · ATK/SPD), Leo (Regulus · ATK/HP), Scorpio (Antares · ATK/SPD).',
      'Arcane & Resistance Signs: Virgo (Spica · MAG/RES), Aquarius (Sadalmelik · MAG/SPD), Pisces (Alpherg · RES/MAG/HP).',
      'Bulwark & Hybrid Signs: Taurus (Aldebaran · HP/DEF), Cancer (Altarf · HP/RES/DEF), Libra (Derakrab · DEF/RES), Capricorn (Deneb Algedi · DEF/HP), Gemini (Pollux · SPD/ATK/MAG), Sagittarius (Kaus Australis · SPD/ATK/MAG).',
      'All Zodiac bonuses are flat additions entering the Base -> Flat damage pipeline cleanly: +Flat DEF strengthens Physical/Bleed/Poison mitigation and Guard, while +Flat RES strengthens Magic/Elemental/Astral/Curse/Hex mitigation (65% cap) and scales Heal, Ward, and Cleanse.',
    ],
    keywords: [
      'zodiac',
      'constellation',
      'constellations',
      'star',
      'stars',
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
      'capstone',
      'flat stats',
      'hamal',
      'aldebaran',
      'pollux',
      'regulus',
      'spica',
      'antares',
      'sadalmelik',
      'alpherg',
    ],
    relatedIds: ['damage_hierarchy', 'defense_vs_resistance', 'core_attributes', 'endgame_ascensions'],
  },
  {
    id: 'eight_base_classes',
    title: 'The 8 Base Classes (Incl. Omnimancer & Blood Mage)',
    letter: 'B',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Archetypes',
    summary:
      'Switch freely among unlocked Base Archetypes to build distinct loadouts, inherit cross-class Echoes, and unlock the Tier 7 Blood Mage via Van Helsing in Carpathia.',
    bullets: [
      'Warrior (ATK/DEF): Martial vanguard wielding Stance Poise, Guard pressure, and heavy cleave skills.',
      'Omnimancer (MAG/RES): Formerly Mage — master of Astral Mana and the 3-slot Elemental Triad (0/3–3/3).',
      'Rogue (ATK/SPD · 7% Base Crit): Precision assassin weaving Shadow & Blood, Bleed, Poison, and Oiled setups.',
      'Warden (Hybrid/Summon): Primal caller harnessing Spirit Bond with an expanded summon cap (4 at Tier 7+).',
      'Shadowmancer (MAG/Curse): Occult weaver manipulating Shadow Focus, Hexes, Curses, and dark summons.',
      'Monk (ATK/SPD · 5% Base Crit): Martial mystic balancing Chi Mana combos, stances, and rapid strikes.',
      'Sword-Dancer (ATK/Flow · 5% Base Crit): Agile duelist chaining Flow stances and conjured Spirit Blades.',
      'Blood Mage (Tier 7 Unlock): Complete Van Helsing’s Carpathia quest to unleash Blood Pact (HP-fueled) crimson sorcery.',
    ],
    keywords: ['class', 'classes', 'archetype', 'warrior', 'omnimancer', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword dancer', 'blood mage'],
    relatedIds: ['class_resources', 'elemental_triad', 'flow_spirit_blades', 'endgame_ascensions'],
    deepLink: { tab: 'classes', label: 'Open Classes & Ascensions Tree' },
  },
  {
    id: 'class_resources',
    title: 'Class & Lineage Combat Resources',
    letter: 'R',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Resources',
    summary:
      'Each class manages a unique combat resource displayed inside the STATUS medallion and Combat HUD, rewarding alternating builders and spenders.',
    bullets: [
      'Warrior: Stance Poise — builds through strikes and Guard to unleash devastating martial finishers.',
      'Omnimancer: Astral Mana — fuels Elemental Triad spells and high-tier Arcane discharges.',
      'Rogue: Shadow & Blood — cycles stealth combos, Bleeds, and lethal execute turns.',
      'Warden: Spirit Bond — empowers beasts, totems, and Pack Commands.',
      'Shadowmancer: Shadow Focus — sustains Hexes, Curses, and spectral calls.',
      'Monk: Chi Mana — flows between offensive palms, deflections, and centered strikes.',
      'Sword-Dancer: Flow & Spirit Blades — builds blade cadence for multi-hit flourishes.',
      'Blood Mage: Blood Pact (HP) — sacrifices controlled slivers of HP for immense crimson power and lifesteal.',
    ],
    keywords: ['resource', 'mana', 'astral mana', 'stance poise', 'shadow', 'spirit bond', 'blood pact', 'chi mana', 'shadow focus', 'flow'],
    relatedIds: ['eight_base_classes', 'elemental_triad', 'flow_spirit_blades'],
  },
  {
    id: 'elemental_triad',
    title: 'Omnimancer 3-Slot Elemental Triad (0/3–3/3)',
    letter: 'E',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Omnimancer',
    summary:
      'Casting distinct elemental Magic Spells fills the Omnimancer’s 3-slot Elemental Triad tracker from 0/3 up to 3/3, supercharging prismatic payoffs.',
    bullets: [
      'Weave different offensive spell elements (Fire, Earth, Storm, Ice/Water, Arcane) across turns to charge Triad pips (0/3 -> 1/3 -> 2/3 -> 3/3).',
      'At 3/3 Triad Resonance, Omnimancer finishers gain heightened potency and trigger dramatic multi-element synergy bursts.',
      'Equipping a balanced Class Showcase Preset ensures you always carry 3 complementary elements to reach 3/3 effortlessly.',
    ],
    keywords: ['elemental triad', 'triad', 'omnimancer', 'mage', '0/3', '3/3', 'prismatic', 'astral mana'],
    relatedIds: ['eight_base_classes', 'showcase_presets', 'oiled_and_synergies'],
    deepLink: { tab: 'classes', classArchetype: 'mage', label: 'Inspect Omnimancer' },
  },
  {
    id: 'flow_spirit_blades',
    title: 'Flow & Spirit Blades (Sword-Dancer)',
    letter: 'F',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Sword-Dancer',
    summary:
      'Sword-Dancers combine 5% base Crit Chance with rhythmic Flow stances and conjured Spirit Blades that follow up strikes with razor precision.',
    bullets: [
      'Open with Flow-building slashes to stack tempo and summon orbiting Spirit Blades.',
      'Spend accumulated Flow on sweeping blade dances that synergize with Bleed and Crit multipliers.',
      'Pair Sword-Dancer with 1-handed Swords (ATK only) and lightweight Small Armor for high Speed and Crit.',
    ],
    keywords: ['flow', 'spirit blades', 'sword dancer', 'sword-dancer', 'stance', 'duelist'],
    relatedIds: ['eight_base_classes', 'crit_and_dot_rules', 'showcase_presets'],
    deepLink: { tab: 'classes', classArchetype: 'sword_dancer', label: 'Inspect Sword-Dancer' },
  },
  {
    id: 'showcase_presets',
    title: 'Class Showcase Presets & Loadout Setup',
    letter: 'S',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Loadouts',
    summary:
      'Every Base Class and Endgame Ascension includes a curated Showcase Preset that equips a complementary starter-to-endgame skill bar and teaches its rotation.',
    bullets: [
      'A balanced skill loadout pairs: (1) a reliable resource builder, (2) a status primer or defensive Guard/Ward tool, (3) a signature spender/finisher, and (4) an optional utility or summon command.',
      'Apply a Class Showcase Preset with one tap in your Class or Skills view to see recommended synergies immediately.',
      'As you climb Tiers 1–10, extra skill slots and inherited Echo slots open — customize your bar for Realm bosses and Horsemen.',
    ],
    keywords: ['preset', 'showcase', 'loadout', 'skill bar', 'rotation', 'build', 'setup'],
    relatedIds: ['eight_base_classes', 'elemental_triad', 'endgame_ascensions'],
    deepLink: { tab: 'skills', label: 'Browse Skills & Echoes' },
  },
  {
    id: 'endgame_ascensions',
    title: '16 Endgame Ascensions & Altar of Ascension',
    letter: 'A',
    chapterId: 'classes_ascensions',
    category: 'Classes & Resources',
    shortTag: 'Tier 10',
    summary:
      'At Tier 10, unseal the Altar of Ascension in The Pale Bastion to evolve each of the 8 Base Classes into one of 2 specialized Endgame Ascensions (16 total).',
    bullets: [
      'Speak with Death · 4th Horseman on His Throne in The Pale Bastion and inspect the Stronghold Wings Hall & Runic Affix Forge to claim Death’s Pale Seal.',
      'Each Ascension transforms class mechanics — e.g., Spirit Warden raises Summon Cap to 5, Necro-Sovereign raises Summon Cap to 6, and Astral Monk pierces 50% DEF & RES.',
      'You can respec between your class’s two Ascension variants at the Altar of Ascension using Reaped Souls and Astral Dust.',
    ],
    keywords: ['ascension', 'ascensions', 'altar of ascension', '16', 'endgame', 'tier 10', 'pale seal', 'respec', 'spirit warden', 'necro-sovereign'],
    relatedIds: ['eight_base_classes', 'pale_bastion_wings', 'summon_cap_rules'],
    deepLink: { tab: 'classes', label: 'Explore All 16 Ascensions' },
  },

  // Chapter 4 — Combat, Status Effects & Elemental Synergies
  {
    id: 'spell_vs_skill_taxonomy',
    title: 'Spell vs. Skill vs. Support Classification',
    letter: 'S',
    chapterId: 'combat_statuses',
    category: 'Combat & Status',
    shortTag: 'Taxonomy',
    summary:
      'Every ability has an archetype classification (Magic Spell, Physical Skill, or Support) separate from its scaling stat and mitigation domain.',
    bullets: [
      'Magic (Spell) Type: Fire, Earth, Storm, Ice/Water, Arcane/Astral, Shadow, Curse, and Hex — scaled by MAG and checked against target RES.',
      'Physical (Skill) Type: Physical strikes, Bleed, Poison, and Oiled — scaled by ATK and checked against target DEF.',
      'Support Type: Guard (scales with DEF), Heal / Ward / Cleanse (scale with RES), plus Stances, Buffs, and Summon Commands.',
    ],
    keywords: ['spell', 'skill', 'support', 'classification', 'taxonomy', 'magic', 'physical', 'fire', 'earth', 'storm', 'oiled'],
    relatedIds: ['defense_vs_resistance', 'oiled_and_synergies', 'ward_and_guard'],
    deepLink: { tab: 'skills', label: 'Browse All Skills & Spells' },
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
    title: 'Standard Weapon Stat Split (Wands/Staffs vs. Martial)',
    letter: 'W',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: 'Weapons',
    summary:
      'Standard weapons cleanly isolate Attack and Magic so item upgrades are always unmistakable for your class.',
    bullets: [
      'Magic Weapons: Staffs and 1-Handed Wands roll Magic (MAG) only — never raw ATK.',
      'Martial Weapons: Swords, Daggers, and Bows roll Attack (ATK) only — never raw MAG.',
      '1-Handed Wands pair with an Off-Hand Focus, Tome, or Shield for flexible Resistance and Ward builds.',
    ],
    keywords: ['weapon', 'weapons', 'wand', 'wands', 'staff', 'staffs', 'bow', 'bows', 'sword', 'swords', 'dagger', 'daggers', 'stat split'],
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
    title: 'Mythic & Ultra-Mythic 80% Hybrid Damage Cap',
    letter: 'M',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: 'Mythic Cap',
    summary:
      'Rare Mythic and Ultra-Mythic relics that bridge both Attack and Magic obey a strict 80% combined hybrid damage cap per item.',
    bullets: [
      'While standard weapons stay strictly ATK-only or MAG-only, select Mythic and Ultra-Mythic pieces may carry hybrid offensive scaling.',
      'Total combined hybrid damage bonus on any single Mythic/Ultra-Mythic item is capped at 80% to preserve build diversity and prevent runaway scaling.',
    ],
    keywords: ['mythic', 'ultra mythic', 'hybrid', 'cap', '80%', 'combined damage'],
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
      'Balancing both ensures neither Defense nor Resistance lags behind Tier 5–10 encounters.',
    ],
    keywords: ['armor', 'armour', 'big armor', 'small armor', 'chest', 'helm', 'boots', 'gloves', 'shield', 'balance'],
    relatedIds: ['defense_vs_resistance', 'one_handed_no_ward', 'runic_affix_forge'],
  },
  {
    id: 'runic_affix_forge',
    title: 'Runic Affix Crafting Forge & Support Runes',
    letter: 'R',
    chapterId: 'gear_crafting',
    category: 'Gear & Crafting',
    shortTag: 'Crafting',
    summary:
      'Located in the East Sanctum of The Pale Bastion, the Runic Affix Crafting Forge lets you lock prized item affixes, reforge stats, and socket Support Runes.',
    bullets: [
      'Lock your best rolls with Astral Dust before reforging remaining affixes on high-tier weapons and armor.',
      'Socket Support Runes onto equipped skills inside your Skills menu to alter scaling, cost, or status potency.',
      'Salvaging surplus loot feeds Gold and Astral Dust straight into your crafting economy.',
    ],
    keywords: ['forge', 'crafting', 'runic', 'affix', 'affixes', 'rune', 'runes', 'support runes', 'lock', 'reroll', 'astral dust'],
    relatedIds: ['pale_bastion_wings', 'one_handed_no_ward', 'mythic_hybrid_cap'],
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
    title: 'Summon Cap Progression (3 -> 4 -> 5 -> 6)',
    letter: 'S',
    chapterId: 'companions_summons',
    category: 'Companions',
    shortTag: 'Summon Cap',
    summary:
      'Active summons follow a clear class-and-ascension cap progression, letting summoner specialists field larger squads.',
    formulaLine: 'Base Cap: 3 · Tier 7+ Warden: 4 · Spirit Warden Ascension: 5 · Necro-Sovereign Ascension: 6',
    bullets: [
      'All classes can maintain up to 3 active summons/companions by default.',
      'Warden expands the active Summon Cap to 4 upon reaching Tier 7.',
      'Awakening Spirit Warden (Warden Ascension) expands the cap to 5; awakening Necro-Sovereign (Shadowmancer Ascension) reaches the pinnacle cap of 6.',
    ],
    keywords: ['summon', 'summons', 'summon cap', 'cap', '3', '4', '5', '6', 'warden', 'spirit warden', 'necro-sovereign'],
    relatedIds: ['companion_roles_guard_share', 'pack_commands_taming', 'endgame_ascensions'],
    deepLink: { tab: 'pets', label: 'Open Companions & Pets' },
  },
  {
    id: 'companion_roles_guard_share',
    title: 'Companion Roles & Guard-Share Interception',
    letter: 'G',
    chapterId: 'companions_summons',
    category: 'Companions',
    shortTag: 'Guard-Share',
    summary:
      'Companions specialize as Strikers, Guardians, or Mystics — with Guardians able to intercept incoming enemy attacks through Guard-Share.',
    bullets: [
      'Striker: Adds offensive follow-ups, elemental pressure, and Bleed/Poison/Burn procs.',
      'Guardian: High Block % and Guard-Share interception — leaps in front of enemy strikes and Boss Ultimates to shield your hero.',
      'Mystic: Channels Ward barriers, Healing pulses, and tactical debuffs.',
    ],
    keywords: ['companion', 'pet', 'pets', 'striker', 'guardian', 'mystic', 'guard-share', 'guard share', 'intercept', 'block'],
    relatedIds: ['summon_cap_rules', 'pack_commands_taming', 'turn_order_and_ultimates'],
    deepLink: { tab: 'pets', label: 'Inspect Companion Roles' },
  },
  {
    id: 'pack_commands_taming',
    title: 'Pack Commands & Companion Taming',
    letter: 'P',
    chapterId: 'companions_summons',
    category: 'Companions',
    shortTag: 'Taming',
    summary:
      'Defeating wild creatures or visiting Biome Spell Shops lets you tame loyal Companions, rename them, and direct them with Pack Commands.',
    bullets: [
      'Equip your chosen Companion in the Pets tab (accessible from the Radial Hub or STATUS screen).',
      'Use Pack Commands and Warden Spirit Bond skills to coordinate focus-fire or rally Guard-Share defenses before a boss telegraph.',
    ],
    keywords: ['pack command', 'pack commands', 'tame', 'taming', 'pet shop', 'rename'],
    relatedIds: ['summon_cap_rules', 'companion_roles_guard_share'],
    deepLink: { tab: 'pets', label: 'View Tameable Companions' },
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
      'The walled Throne World of The Pale Bastion gathers all Four Horsemen wings, endgame crafting, class ascensions, and the Training Altar under one roof.',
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
      'Realm Portals open progressively along the Tier Roadmap (T1–T10) for Standard Realm Battles, culminating in the competitive Tier 10 Damage-Push Trial and global Leaderboards.',
    bullets: [
      'Standard Realm Battles open early as you progress through Tiers 1–9, granting a 1% Standard Realm Battle yield flow plus Mythological Artifact drops.',
      'Reaching Tier 10 unlocks the competitive Damage-Push Trial where your highest damage burst and turns survived post to global Firebase Realm Leaderboards.',
      'Character names submitted to Leaderboards pass through the built-in character name profanity filter.',
    ],
    keywords: ['realm', 'realms', 'portal', 'portals', 'damage push', 'damage-push', 'leaderboard', 'leaderboards', '1%', 'yield', 'tier 10', 'tier roadmap'],
    relatedIds: ['realm_shrines_iceland', 'pale_bastion_wings', 'mythological_artifacts'],
    deepLink: { tab: 'tiers', label: 'Open Tier Roadmap & Portals' },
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
];

export const ENCYCLOPEDIA_GLOSSARY_BY_ID: Record<string, EncyclopediaGlossaryEntry> =
  Object.fromEntries(ENCYCLOPEDIA_GLOSSARY_ENTRIES.map((e) => [e.id, e]));

/** Maps HeroStatusView Stat Ledger help keys directly to authoritative Encyclopedia glossary articles. */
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

/** Contextual clickable keyword pills surfaced throughout Wiki chapters for instant cross-navigation. */
export const QUICK_CROSSLINK_KEYWORDS: Array<{ label: string; articleId: string }> = [
  { label: 'Zodiac Constellation Tree', articleId: 'zodiac_constellation_tree' },
  { label: 'Damage Hierarchy', articleId: 'damage_hierarchy' },
  { label: 'Defense vs. Resistance', articleId: 'defense_vs_resistance' },
  { label: 'Ward & Guard', articleId: 'ward_and_guard' },
  { label: 'Oiled & Synergies', articleId: 'oiled_and_synergies' },
  { label: 'Elemental Triad', articleId: 'elemental_triad' },
  { label: 'Flow & Spirit Blades', articleId: 'flow_spirit_blades' },
  { label: '0-Ward 1H Weapons', articleId: 'one_handed_no_ward' },
  { label: '80% Mythic Hybrid Cap', articleId: 'mythic_hybrid_cap' },
  { label: 'Summon Cap (3–6)', articleId: 'summon_cap_rules' },
  { label: 'Pale Bastion Wings', articleId: 'pale_bastion_wings' },
  { label: 'Realm Portals & Shrines', articleId: 'realm_portals_damage_push' },
];

// =============================================================================
// FUZZY SEARCH ENGINE (TYPO-TOLERANT + SYNONYMS)
// =============================================================================

const SEARCH_SYNONYMS: Record<string, string[]> = {
  zodiac: ['constellation', 'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'],
  constellation: ['zodiac', 'stars', 'capstone', 'flat stats'],
  mage: ['omnimancer', 'astral', 'triad'],
  omnimancer: ['mage', 'triad', 'astral'],
  res: ['resistance', 'heal', 'ward', 'cleanse', 'magic'],
  resistance: ['res', 'heal', 'ward', 'cleanse'],
  def: ['defense', 'guard', 'physical', 'bleed', 'poison'],
  defense: ['def', 'guard', 'armor'],
  crit: ['critical', 'multiplier', 'dot'],
  oil: ['oiled', 'combustion', 'synergy'],
  oiled: ['oil', 'physical', 'combustion'],
  summon: ['companion', 'pet', 'warden', 'cap'],
  pet: ['companion', 'summon', 'guardian', 'striker', 'mystic'],
  horseman: ['pale bastion', 'war', 'conquest', 'famine', 'death'],
  horsemen: ['pale bastion', 'war', 'conquest', 'famine', 'death'],
  wand: ['wands', 'staff', 'magic', 'weapon'],
  ward: ['shield', 'barrier', 'resistance', '1h'],
  f1: ['shortcut', 'hotkey', 'keyboard'],
  forge: ['runic', 'affix', 'crafting', 'rune'],
  shrine: ['blessing', '5%', 'iceland', 'realm'],
};

function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9%+/\- ]+/g, ' ')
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

/**
 * Computes a relevance score (>= 0) for a user query against one or more candidate strings.
 * Handles exact matches, prefix matches, typos (Levenshtein 1-2), ordered subsequences, and RPG synonyms.
 */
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

  // Fast exact / prefix title wins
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

    // 1. Direct substring in title or body
    if (primaryTitle.includes(token)) {
      bestTokenScore = Math.max(bestTokenScore, 75);
    } else if (combined.includes(token)) {
      bestTokenScore = Math.max(bestTokenScore, 52);
    }

    // 2. Synonym expansion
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

    // 3. Typo-tolerant Levenshtein match on words >= 3 chars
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

    // 4. Ordered subsequence match for abbreviated queries (e.g. "dmg", "omncr")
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

  // Require all query tokens to match for multi-word queries (or >= 75% for 3+ words)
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
    subtitle: 'Check your STATUS medallion, starter weapon isolation, and class skill loadout.',
    rewardHint: 'Prepares your hero before stepping into combat.',
    steps: [
      {
        id: 'open_status_page',
        phaseId: 'phase_1_loadout',
        title: 'Open Player Stat Page (STATUS)',
        description:
          'Tap the central STATUS medallion to view your HP, ATK, MAG, DEF, RES, Crit Chance, and live class resource.',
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
          'Verify your main weapon matches your class stat (Staffs/Wands = MAG; Swords/Bows/Daggers = ATK; 1H weapons grant 0 Ward) and review your active skill bar.',
        coachTip:
          'Tip: You can apply a curated Class Showcase Preset in your Skills/Class tab at any time for a ready-to-play rotation.',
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
          'Open the skirmish with a Basic Attack or starter strike to build your class resource and gauge enemy affinities.',
        coachTip:
          'Tip: Basic strikes build tempo cleanly while you read enemy weaknesses and status immunities.',
        actionLabel: 'Launch Combat Drill',
        encyclopediaArticleId: 'damage_hierarchy',
      },
      {
        id: 'combat_class_skill_status',
        phaseId: 'phase_2_combat',
        title: '2. Cast a Class Skill, Guard/Ward, or Status Primer',
        description:
          'Use an active class skill, defensive Guard (DEF) / Ward (RES), or status primer (like Oiled, Burn, Bleed, or Wet).',
        coachTip:
          'Tip: Combining statuses like Oiled + Fire or Wet + Storm triggers explosive Elemental Synergies.',
        actionLabel: 'Launch Combat Drill',
        encyclopediaArticleId: 'oiled_and_synergies',
      },
      {
        id: 'combat_companion_finisher',
        phaseId: 'phase_2_combat',
        title: '3. Command Companion / Class Mechanic or Execute Finisher',
        description:
          'Summon or command a companion, trigger your class mechanic (Triad, Flow, Stance, Spirit Bond), or finish the sparring target.',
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
        title: 'Open Realm Portals / Embark on Tier 1 Hunt',
        description:
          'Open the Tier Roadmap & Realm Portals view to plan your first Tier 1 Realm hunt and permanent +5% Realm Shrine blessings.',
        coachTip:
          'Tip: Realm Portals unlock Standard Realm Battles as you level up, with competitive Damage-Push Leaderboards opening at Tier 10.',
        actionLabel: 'Open Realm Portals',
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

/**
 * Evaluates Taweret tutorial completion with automatic soft-lock protection:
 * If a veteran player already slew enemies, inspected gear, reached higher tiers, or claimed the legacy onboarding shrine,
 * corresponding steps auto-sync cleanly so they can never get stuck.
 */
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
