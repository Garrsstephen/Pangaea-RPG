export type StorySceneId =
  | 'act_1_awakening'
  | 'act_1_soul'
  | 'act_2_soul'
  | 'act_3_soul'
  | 'act_4_soul'
  | 'act_5_soul'
  | 'act_6_soul'
  | 'act_7_soul'
  | 'act_8_soul'
  | 'act_9_orin_star_bell'
  | 'act_10_soul'
  | 'iceland_lv250_rift'
  | 'act_11_soul'
  | 'act_12_soul'
  | 'act_13_soul'
  | 'act_14_soul'
  | 'act_15_soul'
  | 'act_16_uluru_betrayal'
  | 'finale_beelzebub_reaped';

export type StorySceneSpeaker = 'Narrator' | 'Death' | 'Orin' | 'Beelzebub';

export interface StorySceneBeat {
  speaker: StorySceneSpeaker;
  text: string;
}

export interface StorySceneChoice {
  id: string;
  label: string;
  responseSpeaker: StorySceneSpeaker;
  responseText: string;
}

export interface StorySceneDef {
  id: StorySceneId;
  order: number;
  actNumber: number;
  milestoneKind: 'intro' | 'soul_harvest' | 'system_unlock' | 'betrayal' | 'finale';
  soulNotchIndex?: number;
  title: string;
  locationLabel: string;
  realmOrBossLabel: string;
  soulName?: string;
  unlockSummary: string;
  accentHex: string;
  beats: StorySceneBeat[];
  choices?: StorySceneChoice[];
  primaryActionLabel?: string;
  primaryActionKind?: 'zodiac_loom' | 'iceland_rift' | 'enter_hell' | 'new_game_plus' | 'open_atlas';
}

export const STORY_SCENES: StorySceneDef[] = [
  {
    id: 'act_1_awakening',
    order: 1,
    actNumber: 1,
    milestoneKind: 'intro',
    title: 'Awakening in Londinium',
    locationLabel: 'Act 1 · Albion',
    realmOrBossLabel: 'Londinium & Britannia’s Standing Stones',
    unlockSummary: 'Received The Pale Lantern (0 / 15 Soul Notches) · Albion Unlocked',
    accentHex: '#2DD4BF',
    beats: [
      {
        speaker: 'Narrator',
        text: 'Cold rain hammers the broken marble of Londinium. You pull yourself upright beside a cracked standing stone as a tall, hooded figure dismounts a silent pale steed, holding out a dark iron-and-glass lantern.',
      },
      {
        speaker: 'Death',
        text: 'Breathe, little spark. The mud is not ready to keep you yet. Look to the northern horizon—the old gods have grown heavy with pride, and the mortal earth cracks beneath their weight.',
      },
      {
        speaker: 'Death',
        text: 'Take this vessel. Walk the roads of Albion, cross the northern sea, and unseat those who refuse to yield their season. When a god falls, the lantern will drink what remains—so the world may breathe again.',
      },
    ],
    choices: [
      {
        id: 'take_lantern',
        label: 'Take the lantern silently',
        responseSpeaker: 'Narrator',
        responseText: 'The iron handle is freezing, yet a faint ember flickers inside the glass. Fifteen empty notches are etched into the frame.',
      },
      {
        id: 'ask_why_mortal',
        label: 'Ask: "Why choose a mortal for this?"',
        responseSpeaker: 'Death',
        responseText: 'Because immortals fear ending. You know how to bleed—and therefore, you know how to strike.',
      },
    ],
    primaryActionLabel: 'Open World Atlas',
    primaryActionKind: 'open_atlas',
  },
  {
    id: 'act_1_soul',
    order: 2,
    actNumber: 1,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 1,
    title: 'Ring of Brodgar — The Dagda',
    locationLabel: 'Act 1 · Albion Climax',
    realmOrBossLabel: 'The Dagda · Ring of Brodgar',
    soulName: 'The Soul of Abundance & Seasons',
    unlockSummary: 'Lantern Notch 1 / 15 Sealed · Act 2: Scandinavia (Hardangerfjord) Unlocked',
    accentHex: '#2FB573',
    beats: [
      {
        speaker: 'Narrator',
        text: 'The Dagda collapses beside his overturned bronze cauldron. A ribbon of emerald-gold light spirals out of the standing stones and slams into your Pale Lantern. At the edge of the water-filled ditch, Death watches in stillness.',
      },
      {
        speaker: 'Death',
        text: 'The Good God of the North, reduced to embers in glass. Even abundance rots when left unharvested. One lock broken—fourteen remain across the waters. Set your sail for the fjords.',
      },
    ],
  },
  {
    id: 'act_2_soul',
    order: 3,
    actNumber: 2,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 2,
    title: 'Hall of the Slain — Odin',
    locationLabel: 'Act 2 · Scandinavia Climax',
    realmOrBossLabel: 'Odin · Valhalla',
    soulName: 'The Soul of War-Wisdom',
    unlockSummary: 'Lantern Notch 2 / 15 Sealed · Act 3: Central Europe (Holstein) Unlocked',
    accentHex: '#38BDF8',
    beats: [
      {
        speaker: 'Narrator',
        text: "Gungnir clatters across the golden floorboards of Valhalla as Odin's essence vanishes into your lantern. Smoke curls from the fire pits as Death steps out from behind a carved timber pillar.",
      },
      {
        speaker: 'Death',
        text: 'Odin traded an eye to see the end of all things, yet he never looked behind his own throne. Feel how the lantern warms against your hip? Keep that heat close—ahead lie the iron woods of the south.',
      },
    ],
    choices: [
      {
        id: 'ask_locks',
        label: 'Ask: "Why call the gods locks?"',
        responseSpeaker: 'Death',
        responseText: 'Because they hold the world frozen in their own age. Only when they fall can the true harvest begin.',
      },
    ],
  },
  {
    id: 'act_3_soul',
    order: 4,
    actNumber: 3,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 3,
    title: 'Roots of Rust — Mars',
    locationLabel: 'Act 3 · Central Europe Climax',
    realmOrBossLabel: 'Mars · The Iron-Wood',
    soulName: 'The Soul of Conquest',
    unlockSummary: 'Lantern Notch 3 / 15 Sealed · Act 4: Italy (The Po Valley) Unlocked',
    accentHex: '#E07A38',
    beats: [
      {
        speaker: 'Narrator',
        text: 'Mars drops to one knee amid the jagged, rusted-steel trees of The Iron-Wood. His crimson spear shatters into ash as a third fiery soul-thread surges into your lantern.',
      },
      {
        speaker: 'Death',
        text: 'War wears many masks—bronze, iron, blood—yet all of them rust when their season passes. Three weights lifted from the earth. Ascend the white peaks ahead, where thunder thinks itself eternal.',
      },
    ],
  },
  {
    id: 'act_4_soul',
    order: 5,
    actNumber: 4,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 4,
    title: 'Shattered Sky — Jupiter',
    locationLabel: 'Act 4 · Italy Climax',
    realmOrBossLabel: 'Jupiter · The Marble Pantheon',
    soulName: 'The Soul of Imperial Thunder',
    unlockSummary: 'Lantern Notch 4 / 15 Sealed · Act 5: Egypt (The Nile Delta) Unlocked',
    accentHex: '#F59E0B',
    beats: [
      {
        speaker: 'Narrator',
        text: 'Thunder fades into silence above the broken Carrara marble columns floating in the clouds. Four sovereign souls now pulse in a steady, heavy rhythm inside the glass at your belt.',
      },
      {
        speaker: 'Death',
        text: 'The Sky-Father ruled by lightning, forgetting that a flash only lasts a heartbeat before the dark returns. Soon we cross the salt sea to the sands—where time itself bows to the moon.',
      },
    ],
    choices: [
      {
        id: 'inspect_lantern_4',
        label: 'Inspect the Pale Lantern',
        responseSpeaker: 'Narrator',
        responseText: 'Four of the fifteen notches glow with trapped divine light. The glass feels noticeably heavier against your ribs.',
      },
    ],
  },
  {
    id: 'act_5_soul',
    order: 6,
    actNumber: 5,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 5,
    title: 'Eclipse of Glass — Khonsu',
    locationLabel: 'Act 5 · Egypt Climax',
    realmOrBossLabel: 'Khonsu · Overvoid',
    soulName: 'The Soul of Nocturnal Time',
    unlockSummary: 'Lantern Notch 5 / 15 Sealed · Act 6: Central Africa (The Source) Unlocked',
    accentHex: '#D4A24C',
    beats: [
      {
        speaker: 'Narrator',
        text: "Across the mirror-black obsidian floor of the Overvoid, Khonsu's silver khopesh dissolves into stardust. Orbiting moons slow to a halt as a fifth pale-silver soul enters your vessel.",
      },
      {
        speaker: 'Death',
        text: 'Even the Traveler of the Night Sky must yield when his circuit ends. Five locks shattered. Follow the great river south into the deep green—where daylight itself is being swallowed.',
      },
    ],
  },
  {
    id: 'act_6_soul',
    order: 7,
    actNumber: 6,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 6,
    title: 'Veil of Shadows — Nyx',
    locationLabel: 'Act 6 · Central Africa Climax',
    realmOrBossLabel: 'Nyx · The Crypt',
    soulName: 'The Soul of Primordial Night',
    unlockSummary: 'Lantern Notch 6 / 15 Sealed · Act 7: India (Western Ghats) Unlocked',
    accentHex: '#A855F7',
    beats: [
      {
        speaker: 'Narrator',
        text: 'At the edge of the smoking Nyiragongo caldera, the star-speckled veil of Nyx unravels into your lantern. Death stands near the volcanic vent, gazing down into the pitch-black abyss.',
      },
      {
        speaker: 'Death',
        text: 'Even Primordial Night must yield when the ledger comes due. Remember this dark, little reaper. One day, you will need a light bright enough to pierce a far deeper pit.',
      },
    ],
    choices: [
      {
        id: 'ask_deeper_pit',
        label: 'Ask: "What lies in a pit deeper than Primordial Night?"',
        responseSpeaker: 'Death',
        responseText: 'Something older than shadow, and far hungrier. Keep walking.',
      },
    ],
  },
  {
    id: 'act_7_soul',
    order: 8,
    actNumber: 7,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 7,
    title: 'End of the Tandava — Shiva',
    locationLabel: 'Act 7 · India Climax',
    realmOrBossLabel: 'Shiva · The Sanctum',
    soulName: 'The Soul of Cosmic Destruction',
    unlockSummary: 'Lantern Notch 7 / 15 Sealed · Act 8: China (The Stone Forest) Unlocked',
    accentHex: '#FB923C',
    beats: [
      {
        speaker: 'Narrator',
        text: 'The ring of eternal fire around the basalt lotus platform cools to white ash as Shiva lowers his trident and yields his spark. Seven souls now swirl inside the Pale Lantern.',
      },
      {
        speaker: 'Death',
        text: 'The Lord of Destruction knew that every creation must burn to make room for what comes next—yet he never dreamed he would be the kindling. Cross the roof of the world, vessel. The Monkey King awaits.',
      },
    ],
  },
  {
    id: 'act_8_soul',
    order: 9,
    actNumber: 8,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 8,
    title: 'Fall of the Great Sage — Sun Wukong',
    locationLabel: 'Act 8 · China Climax',
    realmOrBossLabel: 'Sun Wukong · The Jade',
    soulName: 'The Soul of Immortal Defiance',
    unlockSummary: 'Lantern Notch 8 / 15 Sealed · Act 9: Japan (The Shimabara Coast) Unlocked',
    accentHex: '#2DD4BF',
    beats: [
      {
        speaker: 'Narrator',
        text: 'Golden peach blossoms drift across the floating jade tiles as Sun Wukong plants his iron pillar into the stone and laughs softly before his immortal essence flows into your lantern.',
      },
      {
        speaker: 'Death',
        text: 'Not even the Great Sage Equal to Heaven could leap beyond the palm of the inevitable. Eight souls gathered—more than half the ledger cleared. Before you turn north into the frozen wastes, sail east to the archipelago of falling stars. Seek the Keeper of the Bell.',
      },
    ],
  },
  {
    id: 'act_9_orin_star_bell',
    order: 10,
    actNumber: 9,
    milestoneKind: 'system_unlock',
    title: 'Song of the Star-Bell — Orin',
    locationLabel: 'Act 9 · Japan System Unlock',
    realmOrBossLabel: 'Orin, Keeper of the Star-Bell · The Astral Archive',
    unlockSummary: 'Zodiac Constellation Tree Unlocked · Act 10: Eastern Europe & Russia Unlocked',
    accentHex: '#F472B6',
    beats: [
      {
        speaker: 'Narrator',
        text: 'You step across a bridge of solidified starlight onto a white-marble observatory floating inside an indigo nebula. Beside a massive bronze singing bowl stands an ageless archivist in constellation-patterned robes.',
      },
      {
        speaker: 'Orin',
        text: 'Footsteps upon the star-bridges... three thousand winters have passed since a mortal walked these terraces. Welcome to the Astral Archive.',
      },
      {
        speaker: 'Narrator',
        text: "Orin's gaze drops to the Pale Lantern at your belt. His serene expression falters for a fraction of a second.",
      },
      {
        speaker: 'Orin',
        text: 'That lantern... I know the chill radiating from that glass. You carry the quiet of the Fourth Rider upon your shoulders. Eight divine souls, compressed into a single spark.',
      },
      {
        speaker: 'Narrator',
        text: 'Orin strikes the bronze bowl. A deep, resonant chime ripples through the nebula, igniting a spinning sphere of constellations above the marble floor.',
      },
      {
        speaker: 'Orin',
        text: 'Each soul you have gathered answers a star in the great wheel. Trace your path through the Zodiac—and when you reach the Pale Bastion across the northern sea, break your limits once more.',
      },
    ],
    choices: [
      {
        id: 'ask_orin_death',
        label: 'Ask: "Do you know Death?"',
        responseSpeaker: 'Orin',
        responseText: 'All who chart the end of stars know the Pale Rider. Whatever errand he has set you upon, traveler, the frozen north will tear an unawakened spirit apart.',
      },
      {
        id: 'step_to_bowl',
        label: 'Step toward the bronze singing bowl',
        responseSpeaker: 'Orin',
        responseText: 'Stand still, lantern-bearer. Let the brass speak to the souls you carry.',
      },
    ],
    primaryActionLabel: 'Open Zodiac Tree',
    primaryActionKind: 'zodiac_loom',
  },
  {
    id: 'act_10_soul',
    order: 11,
    actNumber: 10,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 9,
    title: 'Silence in the Blizzard — Krampus',
    locationLabel: 'Act 10 · Eastern Europe & Russia Climax',
    realmOrBossLabel: 'Krampus · Winter-Dark',
    soulName: 'The Soul of the Long Night',
    unlockSummary: 'Lantern Notch 9 / 15 Sealed · Act 11: Greenland (Tunulliarfik Fjord) Unlocked',
    accentHex: '#F43F5E',
    beats: [
      {
        speaker: 'Narrator',
        text: 'Rusted iron chains and crimson lanterns crash into the snow of Winter-Dark as Krampus collapses, his dark frost-soul pulled violently into your lantern.',
      },
      {
        speaker: 'Death',
        text: 'The punisher of the long night is silenced. Nine notches filled. The Old World is nearly stripped bare—only the ancient ice and the New World remain.',
      },
    ],
  },
  {
    id: 'iceland_lv250_rift',
    order: 12,
    actNumber: 10,
    milestoneKind: 'system_unlock',
    title: 'The Rift Altar — Iceland Sanctuary',
    locationLabel: 'Special Milestone · Level 250 Automatic Unlock',
    realmOrBossLabel: 'Thingvellir & The Geyser Forge · Tectonic Rift',
    unlockSummary: 'Iceland Sanctuary Unlocked · Class Ascension & Split Paths Available',
    accentHex: '#38BDF8',
    beats: [
      {
        speaker: 'Narrator',
        text: "Across Iceland's steaming black-sand wastes, a tectonic rift opens into a towering citadel of pale alabaster spires and luminous soulfire pools. Death waits before the central Rift Altar.",
      },
      {
        speaker: 'Death',
        text: 'You have outgrown the shape you were born in, vessel. No mortal frame can hold the harvest waiting across the western ocean. Step into the Rift Altar—split your soul, shed your weakness, and ascend.',
      },
    ],
    primaryActionLabel: 'Visit Tectonic Rift',
    primaryActionKind: 'iceland_rift',
  },
  {
    id: 'act_11_soul',
    order: 13,
    actNumber: 11,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 10,
    title: 'Shattered Rime — Ymir',
    locationLabel: 'Act 11 · Greenland Climax',
    realmOrBossLabel: "Ymir · Niflheim's Abyss",
    soulName: 'The Primordial Frost-Soul',
    unlockSummary: 'Lantern Notch 10 / 15 Sealed · Act 12: North America (Quebec City) Unlocked',
    accentHex: '#7DD3FC',
    beats: [
      {
        speaker: 'Narrator',
        text: "Ymir's colossal form crumbles into freezing mist over the bottomless chasm of Niflheim's Abyss. A blinding surge of primordial frost-light fills the tenth notch of your Pale Lantern.",
      },
      {
        speaker: 'Death',
        text: 'From ice and void the first giant was born, and to glass he returns. Ten souls now sing inside your hand. Cross the western strait—the wild woods of the New World hunger for your blade.',
      },
    ],
  },
  {
    id: 'act_12_soul',
    order: 14,
    actNumber: 12,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 11,
    title: 'End of the Hunger — The Wendigo',
    locationLabel: 'Act 12 · North America Climax',
    realmOrBossLabel: 'The Wendigo · The Hunting Grounds',
    soulName: 'The Soul of Ravenous Winter',
    unlockSummary: 'Lantern Notch 11 / 15 Sealed · Act 13: Central America (The Gulf Coast) Unlocked',
    accentHex: '#D99B38',
    beats: [
      {
        speaker: 'Narrator',
        text: "Under the silver light of a lunar eclipse, the Wendigo's icy heart shatters. Its ravenous spirit howls once before vanishing into the eleventh notch of your lantern.",
      },
      {
        speaker: 'Death',
        text: 'Even insatiable hunger can be starved when Death collects the feast. Eleven locks broken. Turn south toward the jungles and cenotes—where the Feathered Serpent waits in the dark beneath the earth.',
      },
    ],
  },
  {
    id: 'act_13_soul',
    order: 15,
    actNumber: 13,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 12,
    title: 'Fall of the Morning Star — Quetzalcoatl',
    locationLabel: 'Act 13 · Central America Climax',
    realmOrBossLabel: 'Quetzalcoatl · Xibalba',
    soulName: 'The Soul of the Morning Star',
    unlockSummary: 'Lantern Notch 12 / 15 Sealed · Act 14: The Caribbean (Port Royal) Unlocked',
    accentHex: '#10B981',
    beats: [
      {
        speaker: 'Narrator',
        text: 'Iridescent emerald feathers drift across the black waters of Xibalba as Quetzalcoatl coils upon the obsidian altar and surrenders his starlight into your vessel.',
      },
      {
        speaker: 'Death',
        text: "Twelve pantheons harvested. Feel how the glass trembles against your ribs? Three anchors remain to hold the world's seal shut. Sail east into the storm.",
      },
    ],
  },
  {
    id: 'act_14_soul',
    order: 16,
    actNumber: 14,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 13,
    title: 'Calm in the Vortex — Huracán',
    locationLabel: 'Act 14 · The Caribbean Climax',
    realmOrBossLabel: 'Huracán · The Eye of the Tempest',
    soulName: 'The Soul of Wind & Fire',
    unlockSummary: 'Lantern Notch 13 / 15 Sealed · Act 15: South America (Cartagena) Unlocked',
    accentHex: '#60A5FA',
    beats: [
      {
        speaker: 'Narrator',
        text: 'The towering cylinder of storm clouds collapses into mirror-calm turquoise sea. Thirteen divine souls hum in a deafening chord inside your cracked lantern.',
      },
      {
        speaker: 'Death',
        text: 'Wind and fire quieted. Only two anchors remain—the golden sun at the bottom of the world, and the ancient serpent sleeping in the red desert beyond the sea. Finish the circuit, and our work begins.',
      },
    ],
  },
  {
    id: 'act_15_soul',
    order: 17,
    actNumber: 15,
    milestoneKind: 'soul_harvest',
    soulNotchIndex: 14,
    title: 'Zenith Extinguished — Inti',
    locationLabel: 'Act 15 · South America Climax',
    realmOrBossLabel: 'Inti · The Solar Observatory',
    soulName: 'The Soul of the Blazing Sun',
    unlockSummary: 'Lantern Notch 14 / 15 Sealed · Act 16: Australia (The Blue Mountains) Unlocked',
    accentHex: '#FBBF24',
    beats: [
      {
        speaker: 'Narrator',
        text: "The orbiting golden mirrors of Hanan Pacha dim as Inti's blazing crown cools to tarnished gold. Fourteen notches blaze with blinding white-gold fire inside your Pale Lantern.",
      },
      {
        speaker: 'Death',
        text: 'Even the Sun-Lord sets when his hour strikes. Fourteen locks shattered—only one remains on the oldest continent on Earth. Cross the western ocean, my finest reaper. The Red Centre awaits.',
      },
    ],
  },
  {
    id: 'act_16_uluru_betrayal',
    order: 18,
    actNumber: 16,
    milestoneKind: 'betrayal',
    soulNotchIndex: 15,
    title: 'The Last Lock — Betrayal at Uluru',
    locationLabel: 'Act 16 · Uluru Summit & Hell Unsealed',
    realmOrBossLabel: 'The Rainbow Serpent -> Hell (The Pit of Ash & Flies)',
    soulName: 'The Dreaming Serpent Soul (Critical Mass)',
    unlockSummary: 'All 15 Locks Shattered · Hell Unsealed & Soul-Reaper Empowerment Granted',
    accentHex: '#EF4444',
    beats: [
      {
        speaker: 'Narrator',
        text: 'On the floating red-sandstone summit of Uluru inside The Dreaming, the Rainbow Serpent dissolves into prismatic mist. The fifteenth and final divine soul slams into your Pale Lantern—and the iron frame violently fractures with blinding black-and-white fire.',
      },
      {
        speaker: 'Narrator',
        text: 'The starry sky of The Dreaming shatters like glass. Death rides out of the ash-clouds atop his pale steed, dismounting slowly before you.',
      },
      {
        speaker: 'Death',
        text: 'Fifteen pantheons. Fifteen ages of myth, pride, and immortality... condensed into a single key.',
      },
      {
        speaker: 'Death',
        text: 'Tell me—when a farmer reaps a field of wheat, does he do it to save the soil? No. He clears the field to reach what lies buried beneath the roots.',
      },
      {
        speaker: 'Death',
        text: "For eons, the old gods acted as living locks upon the Earth's crust, sealing away the oldest, foulest prisoner in creation. Even I could not break their seal alone. So I forged a mortal blade, fed it their souls, and let you cut the locks away one by one.",
      },
      {
        speaker: 'Narrator',
        text: 'Before you can strike, Death seizes the overflowing lantern and drives it straight into the red sandstone of Uluru. A deafening roar splits the monolith open, tearing a bottomless, sulfur-belching chasm straight down into Hell.',
      },
      {
        speaker: 'Death',
        text: 'Down there, in the Pit of Ash and Flies, sits the one soul that has evaded my ledger since the dawn of rebellion—Beelzebub. The Devil himself. Descend, my finest reaper. Claim the final soul for my harvest... or burn with him in the dark.',
      },
    ],
    choices: [
      {
        id: 'hold_cracked_lantern',
        label: 'Hold up the cracked lantern',
        responseSpeaker: 'Death',
        responseText: 'You fought well, little scythe. You believed you were saving the mortal world from unruly gods.',
      },
      {
        id: 'demand_what_happening',
        label: 'Demand: "What is happening to the lantern?"',
        responseSpeaker: 'Death',
        responseText: 'It is fulfilling its true design. Every notch you lit was a countdown to the bottommost pit.',
      },
    ],
    primaryActionLabel: 'Enter Hell',
    primaryActionKind: 'enter_hell',
  },
  {
    id: 'finale_beelzebub_reaped',
    order: 19,
    actNumber: 16,
    milestoneKind: 'finale',
    title: 'The Final Harvest — Beelzebub Reaped',
    locationLabel: 'True Finale · Hell (The Pit of Ash & Flies)',
    realmOrBossLabel: 'Beelzebub, The Fly Demon (The Devil)',
    soulName: "Beelzebub's Fallen Soul",
    unlockSummary: 'Death’s Grand Design Complete · New Game+ Unlocked',
    accentHex: '#F59E0B',
    beats: [
      {
        speaker: 'Narrator',
        text: 'Beelzebub collapses onto the shattered basalt, his chitinous armor crumbling into embers as a massive, dark-gold soul is drawn upward into the abyssal sky. Death materializes beside you as the last embers fade.',
      },
      {
        speaker: 'Death',
        text: 'It is done. From the stones of Albion to the bottom of the Pit... the ledger is finally balanced.',
      },
      {
        speaker: 'Narrator',
        text: 'Death pauses, studying the blinding divine radiance now surging through your ascended mortal frame.',
      },
      {
        speaker: 'Death',
        text: 'Yet look at you now. You hold more divinity within your mortal skin than any god we slew. The scales are empty... save for you and I.',
      },
      {
        speaker: 'Death',
        text: 'Rest for now, reaper. When the wheel turns again, we shall see who harvests whom.',
      },
    ],
    primaryActionLabel: 'Begin New Game+',
    primaryActionKind: 'new_game_plus',
  },
];

export const STORY_SCENES_BY_ID: Record<StorySceneId, StorySceneDef> = Object.fromEntries(
  STORY_SCENES.map((scene) => [scene.id, scene])
) as Record<StorySceneId, StorySceneDef>;

export function getStorySceneById(id: StorySceneId | string | null | undefined): StorySceneDef | undefined {
  if (!id) return undefined;
  return STORY_SCENES_BY_ID[id as StorySceneId];
}

export function getSoulHarvestSceneIdForAct(act: number): StorySceneId | undefined {
  if (act === 16) return 'act_16_uluru_betrayal';
  const match = STORY_SCENES.find((s) => s.milestoneKind === 'soul_harvest' && s.actNumber === act);
  return match?.id;
}
