// Bespoke visual theme configurations, architectural motifs, ambient particle presets,
// active realm modifiers, and pre-fight dialogue sequences for all 17 Realm Throne Rooms.

import type { ImmortalId, OuterRealmId } from './realmImmortalData';

export type ThroneRealmId = OuterRealmId | 'atlantis' | 'iceland';

export type ThronePillarStyle =
  | 'coral_arch'
  | 'glacial_spire'
  | 'alabaster_column'
  | 'asgard_spear'
  | 'birch_totem'
  | 'starlight_obelisk'
  | 'jade_pagoda'
  | 'lotus_pillar'
  | 'obsidian_spike'
  | 'ochre_monolith'
  | 'eclipse_pylon'
  | 'void_stalactite'
  | 'stepped_pyramid'
  | 'antler_timber'
  | 'sarsen_megalith'
  | 'iron_forge'
  | 'fluted_marble'
  | 'volcanic_basalt';

export type ThroneParticlePreset =
  | 'deep_sea'
  | 'frost'
  | 'gold_dust'
  | 'lightning'
  | 'blood_embers'
  | 'starlight'
  | 'jade_petals'
  | 'ash_sparks'
  | 'embers'
  | 'prism_motes'
  | 'mist';

export interface RealmThemePalette {
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  deepBgHex: string;
  midBgHex: string;
  borderHex: string;
  crestGlow: string;
}

export interface RealmDialogueLine {
  speaker: string;
  line: string;
}

export interface RealmThemeConfig {
  realmId: ThroneRealmId;
  immortalId: ImmortalId;
  realmName: string;
  throneTitle: string;
  architectureLabel: string;
  anchorLabel: string;
  hazardLabel: string;
  pillarStyle: ThronePillarStyle;
  particlePreset: ThroneParticlePreset;
  particleColorA: string;
  particleColorB: string;
  palette: RealmThemePalette;
  realmModifiers: string[];
  dialogue: [RealmDialogueLine, RealmDialogueLine, RealmDialogueLine];
}

export const REALM_THEMES: Record<ThroneRealmId, RealmThemeConfig> = {
  atlantis: {
    realmId: 'atlantis',
    immortalId: 'immortal_poseidon',
    realmName: 'Atlantis',
    throneTitle: 'The Sunken Coral Dais',
    architectureLabel: 'Abyssal Kelp-Gilded Colonnade & Sunken Aqueducts',
    anchorLabel: 'Aegean World Archipelago',
    hazardLabel: 'Crushing Undertow & Storm-Tide Surges',
    pillarStyle: 'coral_arch',
    particlePreset: 'deep_sea',
    particleColorA: '#2DD4BF',
    particleColorB: '#7DD3FC',
    palette: {
      primaryHex: '#14B8A6',
      secondaryHex: '#38BDF8',
      accentHex: '#FACC15',
      deepBgHex: '#04191F',
      midBgHex: '#092F3B',
      borderHex: '#14B8A6',
      crestGlow: 'rgba(20, 184, 166, 0.45)',
    },
    realmModifiers: [
      'Abyssal Pressure: Drenched stacks reduce incoming healing by 25%.',
      'Tidal Resonance: Storm damage exploits Poseidon’s conducting trident.',
      'Enrage Escalation: Damage & Debuff RES rise every 5 turns; Turn 9 Cataclysm.',
    ],
    dialogue: [
      {
        speaker: 'Poseidon',
        line: 'You dare descend beneath the sunken crown of Atlantis with dry lungs and mortal steel?',
      },
      {
        speaker: 'Poseidon',
        line: 'Empires of bronze and marble rest as silt beneath my feet. The trench remembers every arrogance.',
      },
      {
        speaker: 'Poseidon',
        line: 'Raise your ward, surface-walker. Let the abyssal maelstrom weigh your resolve!',
      },
    ],
  },

  niflheim: {
    realmId: 'niflheim',
    immortalId: 'immortal_ymir',
    realmName: "Niflheim's Abyss",
    throneTitle: 'The Primordial Rime-Seat',
    architectureLabel: 'Jagged Glacial Spires & Frozen Fjord Chasm',
    anchorLabel: 'Greenland Anchor',
    hazardLabel: 'Sub-Zero Rime-Fog & Shattering Ice Shelves',
    pillarStyle: 'glacial_spire',
    particlePreset: 'frost',
    particleColorA: '#38BDF8',
    particleColorB: '#E0F2FE',
    palette: {
      primaryHex: '#38BDF8',
      secondaryHex: '#BAE6FD',
      accentHex: '#0284C7',
      deepBgHex: '#051525',
      midBgHex: '#0C2A45',
      borderHex: '#38BDF8',
      crestGlow: 'rgba(56, 189, 248, 0.45)',
    },
    realmModifiers: [
      'Glacial Permafrost: Immune to Slow and Freeze; Fire strikes melt Rime Armor.',
      'Frost-Giant Cleave: Telegraphed heavy swings shred unprotected Ward.',
      'Absolute Zero: Turn 9 Enrage freezes the arena solid.',
    ],
    dialogue: [
      {
        speaker: 'Ymir',
        line: 'Before the sun kindled, only the mist and the frost-breath of Ginnungagap endured.',
      },
      {
        speaker: 'Ymir',
        line: 'Your warm pulse cracks the silence of my glacier like a fragile twig.',
      },
      {
        speaker: 'Ymir',
        line: 'Step onto the rime-dais, little ember — let us see how long your fire lasts.',
      },
    ],
  },

  pale_bastion: {
    realmId: 'pale_bastion',
    immortalId: 'immortal_war',
    realmName: 'The Pale Bastion',
    throneTitle: 'The Alabaster War-Throne',
    architectureLabel: 'Pinnacle Alabaster Columns & Runic Gold War-Banners',
    anchorLabel: 'Iceland Threshold Anchor',
    hazardLabel: 'Consecrated Siege-Fire & Sundering Shockwaves',
    pillarStyle: 'alabaster_column',
    particlePreset: 'gold_dust',
    particleColorA: '#F5F3DF',
    particleColorB: '#D4A24C',
    palette: {
      primaryHex: '#F5F3DF',
      secondaryHex: '#D4A24C',
      accentHex: '#34D399',
      deepBgHex: '#14120E',
      midBgHex: '#282218',
      borderHex: '#D4A24C',
      crestGlow: 'rgba(212, 162, 76, 0.48)',
    },
    realmModifiers: [
      'First Horseman’s Mandate: Escalating Warmonger Aura ramps ATK every cycle.',
      'Pinnacle Crucible: Astral strikes pierce War’s consecrated plate.',
      'World-Breaker: Guard or Stagger telegraphed cleaves to survive.',
    ],
    dialogue: [
      {
        speaker: 'War (1st Horseman)',
        line: 'All roads of conquest climb these pale steps. Every blade ever forged owes me tribute.',
      },
      {
        speaker: 'War (1st Horseman)',
        line: 'You have broken lesser seals to stand before the Pinnacle Citadel — impressive, yet unproven.',
      },
      {
        speaker: 'War (1st Horseman)',
        line: 'Draw steel! Show the Pale Bastion whether you are conqueror or casualty!',
      },
    ],
  },

  valhalla: {
    realmId: 'valhalla',
    immortalId: 'immortal_odin',
    realmName: 'Valhalla',
    throneTitle: 'Hlidskjalf — Hall of the Slain',
    architectureLabel: 'Spear-Raftered Golden Mead Hall & Bifrost Lightning',
    anchorLabel: 'Scandinavia Anchor',
    hazardLabel: 'Arcing Bifrost Thunderbolts & Raven Omens',
    pillarStyle: 'asgard_spear',
    particlePreset: 'lightning',
    particleColorA: '#FBBF24',
    particleColorB: '#38BDF8',
    palette: {
      primaryHex: '#FBBF24',
      secondaryHex: '#FEF08A',
      accentHex: '#38BDF8',
      deepBgHex: '#191306',
      midBgHex: '#2E220B',
      borderHex: '#FBBF24',
      crestGlow: 'rgba(251, 191, 36, 0.45)',
    },
    realmModifiers: [
      'All-Father’s Sight: Immune to Stun and Slow; Curse hexes bypass Asgardian wards.',
      'Huginn & Muninn: Omens mark exposed targets before Gungnir strikes.',
      'Turn 8 Reckoning: Unerring Gungnir Pierce demands peak burst discipline.',
    ],
    dialogue: [
      {
        speaker: 'Odin',
        line: 'Huginn whispered your name at dawn; Muninn has already weighed every scar you carry.',
      },
      {
        speaker: 'Odin',
        line: 'No warrior enters the golden rafters of Valhalla without testing their mettle against Gungnir.',
      },
      {
        speaker: 'Odin',
        line: 'Stand fast beneath the thunder! Earn a seat at the Einherjar’s table — or fall in glory!',
      },
    ],
  },

  winter_dark: {
    realmId: 'winter_dark',
    immortalId: 'immortal_krampus',
    realmName: 'Winter-Dark',
    throneTitle: 'The Chained Birch-Shadow Altar',
    architectureLabel: 'Black-Ice Birch Pillars & Hanging Frost-Iron Chains',
    anchorLabel: 'Eastern Europe & Russia Anchor',
    hazardLabel: 'Rattling Soul-Chains & Blood-Ember Snowfall',
    pillarStyle: 'birch_totem',
    particlePreset: 'blood_embers',
    particleColorA: '#E11D48',
    particleColorB: '#7DD3FC',
    palette: {
      primaryHex: '#E11D48',
      secondaryHex: '#7DD3FC',
      accentHex: '#FB7185',
      deepBgHex: '#15060D',
      midBgHex: '#2A0D19',
      borderHex: '#E11D48',
      crestGlow: 'rgba(225, 29, 72, 0.45)',
    },
    realmModifiers: [
      'Solstice Scourge: Birch-Rod lash inflicts stacked Bleeding & Frost-Chains.',
      'Hearth-Fire Weakness: Fire damage sears through black-ice hide.',
      'Soul-Sack Verdict: Break phases quickly before Krampus chains your turns.',
    ],
    dialogue: [
      {
        speaker: 'Krampus',
        line: 'Hear the iron bells in the birch-dark? Every oath you broke echoes on my chains.',
      },
      {
        speaker: 'Krampus',
        line: 'The longest night has teeth, wanderer — and your lantern burns perilously low.',
      },
      {
        speaker: 'Krampus',
        line: 'Come closer! Let us weigh your sins against the weight of my iron sack!',
      },
    ],
  },

  astral_archive: {
    realmId: 'astral_archive',
    immortalId: 'immortal_orion',
    realmName: 'Astral Archive',
    throneTitle: 'The Star-Forged Orrery Dais',
    architectureLabel: 'Indigo Starlight Obelisks & Rotating Brass Constellations',
    anchorLabel: 'Japan Anchor',
    hazardLabel: 'Falling Meteor Volleys & Gravitational Constellation Locks',
    pillarStyle: 'starlight_obelisk',
    particlePreset: 'starlight',
    particleColorA: '#818CF8',
    particleColorB: '#FBBF24',
    palette: {
      primaryHex: '#6366F1',
      secondaryHex: '#FBBF24',
      accentHex: '#A855F7',
      deepBgHex: '#0A0921',
      midBgHex: '#181442',
      borderHex: '#6366F1',
      crestGlow: 'rgba(99, 102, 241, 0.48)',
    },
    realmModifiers: [
      'Celestial Sightline: Constellation Lock amplifies Orion’s follow-up volleys.',
      'Archive Resonance: Physical & Earth impacts disrupt starlight shields.',
      'Supernova Arrow: Brace Ward on telegraphed celestial draw turns.',
    ],
    dialogue: [
      {
        speaker: 'Orion',
        line: 'Every constellation in the Archive charts a prey I have already hunted across the void.',
      },
      {
        speaker: 'Orion',
        line: 'Your star flickers brightly tonight — bright enough to draw my bowstring taut.',
      },
      {
        speaker: 'Orion',
        line: 'Move swiftly, mortal. Between my arrows lies only starlight and silence!',
      },
    ],
  },

  the_jade: {
    realmId: 'the_jade',
    immortalId: 'immortal_sun_wukong',
    realmName: 'The Jade',
    throneTitle: 'Cloud-Court of Heaven’s Equal',
    architectureLabel: 'Imperial Jade Pagoda Columns & Floating Golden Clouds',
    anchorLabel: 'Mainland Asia Anchor',
    hazardLabel: '72-Transformation Clones & Sky-Pillar Cudgel Shockwaves',
    pillarStyle: 'jade_pagoda',
    particlePreset: 'jade_petals',
    particleColorA: '#10B981',
    particleColorB: '#FBBF24',
    palette: {
      primaryHex: '#10B981',
      secondaryHex: '#FBBF24',
      accentHex: '#A7F3D0',
      deepBgHex: '#051A14',
      midBgHex: '#0C3529',
      borderHex: '#10B981',
      crestGlow: 'rgba(16, 185, 129, 0.45)',
    },
    realmModifiers: [
      'Great Sage’s Guard: Immune to Stun & Slow; Curse hexes disrupt cloud decoys.',
      'Ruyi Jingu Bang: Heavy strikes pierce 50% DEF — Ward mitigation is vital.',
      'Havoc in Heaven: Turn 8 Enrage multiplies ten thousand golden staves.',
    ],
    dialogue: [
      {
        speaker: 'Sun Wukong',
        line: 'Haha! Another challenger climbing the jade clouds to spar with the Great Sage?',
      },
      {
        speaker: 'Sun Wukong',
        line: 'Ten thousand heavenly generals couldn’t scratch my crown — let’s see what tricks you brought!',
      },
      {
        speaker: 'Sun Wukong',
        line: 'Hold tight to your weapon! Ruyi Jingu Bang doesn’t pull its swings!',
      },
    ],
  },

  sanctum: {
    realmId: 'sanctum',
    immortalId: 'immortal_shiva',
    realmName: 'Sanctum',
    throneTitle: 'The Lotus-Ash Tandava Shrine',
    architectureLabel: 'Carved Violet Temple Pillars & Blazing Saffron Fire-Rings',
    anchorLabel: 'India Anchor',
    hazardLabel: 'Third-Eye Cosmic Ash Rays & Ring of Dissolution',
    pillarStyle: 'lotus_pillar',
    particlePreset: 'ash_sparks',
    particleColorA: '#A855F7',
    particleColorB: '#F97316',
    palette: {
      primaryHex: '#9333EA',
      secondaryHex: '#F97316',
      accentHex: '#FDE047',
      deepBgHex: '#160722',
      midBgHex: '#2C0F40',
      borderHex: '#A855F7',
      crestGlow: 'rgba(147, 51, 234, 0.48)',
    },
    realmModifiers: [
      'Cosmic Ascetic: Immune to Burning & Stun; Water cools the Tandava flame.',
      'Trishula Pierce: Three-hit astral dances bypass 45% DEF.',
      'Tandava Cataclysm: Turn 8 dissolution cycle tests sustained throughput.',
    ],
    dialogue: [
      {
        speaker: 'Shiva',
        line: 'Creation and ruin share a single rhythm, traveler. Every breath you draw beats to the drum.',
      },
      {
        speaker: 'Shiva',
        line: 'Step within the lotus ring of cosmic ash and let illusion burn away.',
      },
      {
        speaker: 'Shiva',
        line: 'My third eye opens. Endure the Tandava — or be reborn in its embers!',
      },
    ],
  },

  hell: {
    realmId: 'hell',
    immortalId: 'raid_beelzebub',
    realmName: 'Hell (The Pit of Ash & Flies)',
    throneTitle: 'The Brimstone Hive-Throne',
    architectureLabel: 'Jagged Obsidian Spikes & Rivers of Molten Brimstone',
    anchorLabel: 'Australia — Infernal Rift Anchor',
    hazardLabel: 'Chitinous Plague Swarms & Sulfurous Magma Vents',
    pillarStyle: 'obsidian_spike',
    particlePreset: 'embers',
    particleColorA: '#EF4444',
    particleColorB: '#F97316',
    palette: {
      primaryHex: '#EF4444',
      secondaryHex: '#F97316',
      accentHex: '#FDE047',
      deepBgHex: '#1A0505',
      midBgHex: '#330B0B',
      borderHex: '#EF4444',
      crestGlow: 'rgba(239, 68, 68, 0.5)',
    },
    realmModifiers: [
      'Plague-Swarm Escalation: Stacking venom & chitinous carapace ramp every cycle.',
      'Infernal Weakness: Water & Astral purges shatter brimstone wards.',
      'Swarm Detonation: High-tempo phase transitions summon hive adds.',
    ],
    dialogue: [
      {
        speaker: 'Beelzebub',
        line: 'A million wings hum your heartbeat across the Pit of Ash & Flies, little morsel.',
      },
      {
        speaker: 'Beelzebub',
        line: 'So the Pale Rider sent his harvest-scythe through Uluru’s sandstone seals at last.',
      },
      {
        speaker: 'Beelzebub',
        line: 'Kneel before the Fly Demon, or feed the swarm with your marrow!',
      },
    ],
  },

  uluru: {
    realmId: 'uluru',
    immortalId: 'immortal_rainbow_snake',
    realmName: 'The Uluru Dreaming Arena',
    throneTitle: 'The Songline Prism Monolith',
    architectureLabel: 'Crimson Ochre Sandstone Arches & Iridescent Dreamtime Veils',
    anchorLabel: 'Australia — Songline Monolith Anchor',
    hazardLabel: 'Refracted Prism Waves & Primordial Monsoon Tremors',
    pillarStyle: 'ochre_monolith',
    particlePreset: 'prism_motes',
    particleColorA: '#F59E0B',
    particleColorB: '#EC4899',
    palette: {
      primaryHex: '#D97706',
      secondaryHex: '#EC4899',
      accentHex: '#22D3EE',
      deepBgHex: '#1E0D05',
      midBgHex: '#3A1909',
      borderHex: '#D97706',
      crestGlow: 'rgba(217, 119, 6, 0.45)',
    },
    realmModifiers: [
      'Dreamtime Refraction: Prismatic Songline cycles elemental resistance shifts.',
      'Earth-Shaker Coils: Heavy Monolith Crush rewards timed Guard/Ward.',
      'Flood-Dream Escalation: Push maximum damage before the primordial deluge.',
    ],
    dialogue: [
      {
        speaker: 'The Rainbow Serpent',
        line: 'The red stone remembers the first rain, when my coils carved every river across the red earth.',
      },
      {
        speaker: 'The Rainbow Serpent',
        line: 'Wait—that pale lantern at your hip burns heavy with fourteen stolen god-souls.',
      },
      {
        speaker: 'The Rainbow Serpent',
        line: 'Strike your truest note against the Dreaming Arena, vessel of the Horseman!',
      },
    ],
  },

  overvoid: {
    realmId: 'overvoid',
    immortalId: 'immortal_khonsu',
    realmName: 'Overvoid',
    throneTitle: 'The Silver-Crescent Eclipse Dais',
    architectureLabel: 'Eclipsed Obsidian Pylons & Floating Lunar Sundials',
    anchorLabel: 'Mediterranean, Egypt & Sumer Anchor',
    hazardLabel: 'Time-Slip Fractures & Blood-Moon Gravity Wells',
    pillarStyle: 'eclipse_pylon',
    particlePreset: 'starlight',
    particleColorA: '#E2E8F0',
    particleColorB: '#94A3B8',
    palette: {
      primaryHex: '#E2E8F0',
      secondaryHex: '#94A3B8',
      accentHex: '#38BDF8',
      deepBgHex: '#0A0D15',
      midBgHex: '#182032',
      borderHex: '#CBD5E1',
      crestGlow: 'rgba(226, 232, 240, 0.4)',
    },
    realmModifiers: [
      'Chrono-Eclipse: Time-Slip Judgment punishes greedy un-warded turns.',
      'Lunar Veil: Fire & Solar bursts pierce Khonsu’s silver eclipse.',
      'Blood-Moon Oblivion: Turn-capped escalation rewards rapid burst windows.',
    ],
    dialogue: [
      {
        speaker: 'Khonsu',
        line: 'I have watched Pharaohs turn to sand and stars fold back into dark glass.',
      },
      {
        speaker: 'Khonsu',
        line: 'Step onto the crescent dais — here, seconds weigh as much as centuries.',
      },
      {
        speaker: 'Khonsu',
        line: 'Let the Eclipse judge whether your name belongs in time… or the Overvoid!',
      },
    ],
  },

  caverns: {
    realmId: 'caverns',
    immortalId: 'immortal_nyx',
    realmName: 'The Crypt',
    throneTitle: 'The Starless Veil Sanctum',
    architectureLabel: 'Void-Violet Stalactite Vaults & Shadow-Mirror Pools',
    anchorLabel: 'Central Africa Anchor',
    hazardLabel: 'Blinding Abyssal Veils & Ethereal Shadow Lashes',
    pillarStyle: 'void_stalactite',
    particlePreset: 'mist',
    particleColorA: '#7C3AED',
    particleColorB: '#E879F9',
    palette: {
      primaryHex: '#7C3AED',
      secondaryHex: '#E879F9',
      accentHex: '#C084FC',
      deepBgHex: '#0F061C',
      midBgHex: '#220D3B',
      borderHex: '#8B5CF6',
      crestGlow: 'rgba(124, 58, 237, 0.5)',
    },
    realmModifiers: [
      'Primordial Shroud: Abyssal Veil drains Ward unless broken with Astral/Light.',
      'Umbral Retribution: High debuff resistance escalates every 5 turns.',
      'Total Darkness: Maintain cleanse & barrier discipline through phase gates.',
    ],
    dialogue: [
      {
        speaker: 'Nyx',
        line: 'Even Zeus lowered his eyes when my wings crossed the threshold of Olympus.',
      },
      {
        speaker: 'Nyx',
        line: 'Down in The Crypt beneath Nyiragongo, every torch is merely a guest awaiting my permission.',
      },
      {
        speaker: 'Nyx',
        line: 'Come, bright spark — dance against the Mother of Night before your flame goes out.',
      },
    ],
  },

  xibalba: {
    realmId: 'xibalba',
    immortalId: 'immortal_quetzalcoatl',
    realmName: 'Xibalba',
    throneTitle: 'Apex of the Fifth Sun Cenote',
    architectureLabel: 'Carved Jade Stepped Pyramid & Feathered Solar Braziers',
    anchorLabel: 'Central America — Yucatán Anchor',
    hazardLabel: 'Emerald Gale Vortices & Obsidian Sun-Flames',
    pillarStyle: 'stepped_pyramid',
    particlePreset: 'jade_petals',
    particleColorA: '#10B981',
    particleColorB: '#F59E0B',
    palette: {
      primaryHex: '#10B981',
      secondaryHex: '#F59E0B',
      accentHex: '#34D399',
      deepBgHex: '#061A13',
      midBgHex: '#103526',
      borderHex: '#10B981',
      crestGlow: 'rgba(16, 185, 129, 0.46)',
    },
    realmModifiers: [
      'Feathered Tempest: 3× emerald gales strip 30% active Ward per volley.',
      'Obsidian Sun-Fang: Dual Burning + Bleeding strikes reward status cleansing.',
      'Fifth Sun’s Downfall: Turn 8 solar collapse demands crisp offensive tempo.',
    ],
    dialogue: [
      {
        speaker: 'Quetzalcoatl',
        line: 'Four suns have shattered before this skyway; only the worthy rise from Xibalba.',
      },
      {
        speaker: 'Quetzalcoatl',
        line: 'Wind and obsidian fire coil around my plumes to test the heart of Pangaea.',
      },
      {
        speaker: 'Quetzalcoatl',
        line: 'Spread your courage to the gale, champion — face the Feathered Serpent!',
      },
    ],
  },

  eye_of_the_tempest: {
    realmId: 'eye_of_the_tempest',
    immortalId: 'immortal_huracan',
    realmName: 'The Eye of the Tempest',
    throneTitle: 'Wreckage of the Cyclone Crown',
    architectureLabel: 'Shattered Galleon Timbers & Violet-Lightning Eyewall',
    anchorLabel: 'Caribbean — Barbados Reefs Anchor',
    hazardLabel: 'Spiral Gale Gusts & Arcing Hurricane Bolts',
    pillarStyle: 'coral_arch',
    particlePreset: 'lightning',
    particleColorA: '#818CF8',
    particleColorB: '#E879F9',
    palette: {
      primaryHex: '#6366F1',
      secondaryHex: '#E879F9',
      accentHex: '#38BDF8',
      deepBgHex: '#07081C',
      midBgHex: '#14173D',
      borderHex: '#818CF8',
      crestGlow: 'rgba(99, 102, 241, 0.48)',
    },
    realmModifiers: [
      'Cyclone Eyewall: High-speed 3× Wind flurries erode 30% active Ward.',
      'Earth-Grounded: Earth attacks disrupt Huracán’s tempest vortex.',
      'Storm-Hearth Flame: Guard against alternating Storm + Burn detonations.',
    ],
    dialogue: [
      {
        speaker: 'Huracán',
        line: 'A hundred caravels splintered to form this throne at the center of the sea.',
      },
      {
        speaker: 'Huracán',
        line: 'Think your tiny lantern can calm the breath that drowned the islands?',
      },
      {
        speaker: 'Huracán',
        line: 'Anchor your heels upon the broken deck — face the Lord of Wind & Fire!',
      },
    ],
  },

  solar_observatory: {
    realmId: 'solar_observatory',
    immortalId: 'immortal_inti',
    realmName: 'The Solar Observatory',
    throneTitle: 'Armillary Dais of the Andean Zenith',
    architectureLabel: 'Rotating Bronze Mirror Monoliths & Golden Sun-Beams',
    anchorLabel: 'South America — Patagonia Anchor',
    hazardLabel: 'Converging Sun-Mirror Rays & Coronal Solar Flares',
    pillarStyle: 'fluted_marble',
    particlePreset: 'gold_dust',
    particleColorA: '#FACC15',
    particleColorB: '#F97316',
    palette: {
      primaryHex: '#FACC15',
      secondaryHex: '#F97316',
      accentHex: '#FEF08A',
      deepBgHex: '#1C1104',
      midBgHex: '#382208',
      borderHex: '#FACC15',
      crestGlow: 'rgba(250, 204, 21, 0.5)',
    },
    realmModifiers: [
      'Mirror Convergence: Inti’s Zenith Beams pierce 40% DEF.',
      'Shadow Weakness: Curse & Shadow strikes fracture the sun-mirrors.',
      'Blazing Corona: Endure Phase II/III solar flares with Ward & Mitigation.',
    ],
    dialogue: [
      {
        speaker: 'Inti',
        line: 'Every glacier from the Andes to Patagonia bows when my four mirrors align at noon.',
      },
      {
        speaker: 'Inti',
        line: 'A chill hangs around your shadow — the pale breath of the Horseman’s lantern.',
      },
      {
        speaker: 'Inti',
        line: 'Stand beneath the unbroken sun! Let your steel prove colder than the zenith flame!',
      },
    ],
  },

  hunting_grounds: {
    realmId: 'hunting_grounds',
    immortalId: 'immortal_wendigo',
    realmName: 'The Hunting Grounds',
    throneTitle: 'The Blood-Moon Timber Hollow',
    architectureLabel: 'Antler-Crowned Boreal Spruce Totems & Frozen Blood-Snow',
    anchorLabel: 'North America Anchor',
    hazardLabel: 'Ravenous Bleed Stalking & Howling Boreal Frost',
    pillarStyle: 'antler_timber',
    particlePreset: 'blood_embers',
    particleColorA: '#DC2626',
    particleColorB: '#FCA5A5',
    palette: {
      primaryHex: '#DC2626',
      secondaryHex: '#FCA5A5',
      accentHex: '#94A3B8',
      deepBgHex: '#170606',
      midBgHex: '#2E0D0D',
      borderHex: '#DC2626',
      crestGlow: 'rgba(220, 38, 38, 0.48)',
    },
    realmModifiers: [
      'Endless Hunger: Wendigo siphons HP from Bleeding targets — guard heavy bites.',
      'Boreal Predator: Fire & Solar bursts scorch through winter hide.',
      'Apex Devouring: Phase transitions trigger savage speed surges.',
    ],
    dialogue: [
      {
        speaker: 'The Wendigo',
        line: 'The spruce boughs fall silent when the winter moon climbs… only your pulse still drums.',
      },
      {
        speaker: 'The Wendigo',
        line: 'Every hunter who wandered north swore they were the predator. Their antlers crown my hollow.',
      },
      {
        speaker: 'The Wendigo',
        line: 'Run or strike — either way, the eternal hunt begins!',
      },
    ],
  },

  stonehenge: {
    realmId: 'stonehenge',
    immortalId: 'immortal_dagda',
    realmName: 'Ring of Brodgar',
    throneTitle: 'The Emerald Sarsen Ley-Ring',
    architectureLabel: 'Towering Runic Sarsen Trilithons & Living Oak Canopy',
    anchorLabel: 'Albion — Caledonia Anchor',
    hazardLabel: 'Ley-Line Earth Tremors & Cauldron Surge Waves',
    pillarStyle: 'sarsen_megalith',
    particlePreset: 'gold_dust',
    particleColorA: '#10B981',
    particleColorB: '#D4A24C',
    palette: {
      primaryHex: '#10B981',
      secondaryHex: '#D4A24C',
      accentHex: '#6EE7B7',
      deepBgHex: '#071811',
      midBgHex: '#113224',
      borderHex: '#10B981',
      crestGlow: 'rgba(16, 185, 129, 0.45)',
    },
    realmModifiers: [
      'Cauldron of Plenty: Dagda fortifies defenses during 70% & 35% phase shifts.',
      'Living Oak Strikes: Heavy Earth blows reward Armor Break & Fire counters.',
      'Ley-Nexus Surge: Sustains rhythmic heavy slams every 3rd turn.',
    ],
    dialogue: [
      {
        speaker: 'The Dagda',
        line: 'Welcome to the Ring of Brodgar in northern Caledonia, traveler. The sarsen stones hum beneath your boots.',
      },
      {
        speaker: 'The Dagda',
        line: 'One end of my oak club breaks bone; the other calls the fallen back to stand again.',
      },
      {
        speaker: 'The Dagda',
        line: 'Plant your heels in the emerald ley-earth — let us test the weight of your spirit!',
      },
    ],
  },

  iron_wood: {
    realmId: 'iron_wood',
    immortalId: 'immortal_mars',
    realmName: 'The Iron-Wood',
    throneTitle: 'The Crimson Legion Foundry',
    architectureLabel: 'Forged Iron-Oak Bastions & Hanging Bronze War-Eagles',
    anchorLabel: 'Continental Europe Anchor',
    hazardLabel: 'Phalanx Spear-Walls & Glowing Furnace Sparks',
    pillarStyle: 'iron_forge',
    particlePreset: 'embers',
    particleColorA: '#D97706',
    particleColorB: '#DC2626',
    palette: {
      primaryHex: '#B45309',
      secondaryHex: '#DC2626',
      accentHex: '#FCD34D',
      deepBgHex: '#190C05',
      midBgHex: '#33170A',
      borderHex: '#D97706',
      crestGlow: 'rgba(217, 119, 6, 0.46)',
    },
    realmModifiers: [
      'Iron-Blood Banner: Mars rallies ATK & DEF across consecutive combat cycles.',
      'Phalanx Breaker: Heavy physical cleaves shatter unguarded Ward.',
      'Legion Discipline: Storm & Water breakthroughs corrode bronze plate.',
    ],
    dialogue: [
      {
        speaker: 'Mars',
        line: 'The forge-hammers never rest in the Iron-Wood. Here, bronze and iron decide all truth.',
      },
      {
        speaker: 'Mars',
        line: 'My legions marched across empires before your lineage drew its first breath.',
      },
      {
        speaker: 'Mars',
        line: 'Form ranks and raise your edge! Prove yourself worthy of the Crimson Standard!',
      },
    ],
  },

  marble_pantheon: {
    realmId: 'marble_pantheon',
    immortalId: 'immortal_jupiter',
    realmName: 'The Marble Pantheon',
    throneTitle: 'The Sky-Father’s Thunder Rotunda',
    architectureLabel: 'Cloud-Crowned White Marble Columns & Azure Storm Oculus',
    anchorLabel: 'Southern Europe — Italia Anchor',
    hazardLabel: 'Fulminating Lightning Bolts & Imperial Aegis Shockwaves',
    pillarStyle: 'fluted_marble',
    particlePreset: 'lightning',
    particleColorA: '#FACC15',
    particleColorB: '#38BDF8',
    palette: {
      primaryHex: '#FACC15',
      secondaryHex: '#2563EB',
      accentHex: '#FEF9C3',
      deepBgHex: '#0B1226',
      midBgHex: '#18264D',
      borderHex: '#FACC15',
      crestGlow: 'rgba(250, 204, 21, 0.48)',
    },
    realmModifiers: [
      'Imperial Aegis: Sky-Father raises golden lightning barriers on phase thresholds.',
      'Fulminating Bolt: Earth & Curse strikes ground Jupiter’s storm surge.',
      'Wrath of the Sky-Father: High-voltage enrage demands strict telegraph counters.',
    ],
    dialogue: [
      {
        speaker: 'Jupiter',
        line: 'Above the clouds of Italia, thunder answers only to the Marble Pantheon.',
      },
      {
        speaker: 'Jupiter',
        line: 'Mortals climb these steps praying for mercy, or foolishly demanding a crown.',
      },
      {
        speaker: 'Jupiter',
        line: 'Hold your ground beneath the oculus! Let the Sky-Father’s bolt measure your legend!',
      },
    ],
  },

  iceland: {
    realmId: 'iceland',
    immortalId: 'immortal_thor',
    realmName: 'Iceland · Glacial Caldera',
    throneTitle: 'The Hall of Fire, Frost & Aurora',
    architectureLabel: 'Volcanic Basalt Columns, Magma Veins & Glacial Aurora Vault',
    anchorLabel: 'Iceland Pinnacle Sanctum (All 17 Standard Realms Bested)',
    hazardLabel: 'Caldera Magma Eruptions & Glacial Thunderstorms',
    pillarStyle: 'volcanic_basalt',
    particlePreset: 'lightning',
    particleColorA: '#38BDF8',
    particleColorB: '#F97316',
    palette: {
      primaryHex: '#38BDF8',
      secondaryHex: '#F97316',
      accentHex: '#34D399',
      deepBgHex: '#07111F',
      midBgHex: '#13243B',
      borderHex: '#38BDF8',
      crestGlow: 'rgba(56, 189, 248, 0.5)',
    },
    realmModifiers: [
      'Volcanic-Glacial Convergence: Fire & Storm surges empower Mjölnir’s blows; Earth grounds Thor’s lightning.',
      'Pinnacle Unlock: Opened only to champions who have bested every Standard Realm God across Pangaea.',
      'Mjölnir Altar: Besting Thor unlocks the +5% All Core Stats Pinnacle Shrine Blessing.',
    ],
    dialogue: [
      {
        speaker: 'Thor',
        line: 'Ha! Every Realm God from Atlantis to Valhalla has yielded to your blade, and now the Caldera doors stand wide!',
      },
      {
        speaker: 'Thor',
        line: 'Where fire splits the glacier beneath the Northern Lights, only thunder-forged champions endure.',
      },
      {
        speaker: 'Thor',
        line: 'Lift your steel, hero of Pangaea — let Mjölnir test if your legend shakes the sky!',
      },
    ],
  },
};

export const REALM_THEME_ORDER: ThroneRealmId[] = [
  'atlantis',
  'niflheim',
  'pale_bastion',
  'valhalla',
  'winter_dark',
  'astral_archive',
  'the_jade',
  'sanctum',
  'hell',
  'uluru',
  'overvoid',
  'caverns',
  'xibalba',
  'eye_of_the_tempest',
  'solar_observatory',
  'hunting_grounds',
  'stonehenge',
  'iron_wood',
  'marble_pantheon',
  'iceland',
];

export function getRealmTheme(realmId: ThroneRealmId): RealmThemeConfig {
  return REALM_THEMES[realmId] ?? REALM_THEMES.atlantis;
}

export function getRealmThemeByImmortalId(immortalId: ImmortalId): RealmThemeConfig {
  for (const id of REALM_THEME_ORDER) {
    if (REALM_THEMES[id].immortalId === immortalId) {
      return REALM_THEMES[id];
    }
  }
  return REALM_THEMES.atlantis;
}
