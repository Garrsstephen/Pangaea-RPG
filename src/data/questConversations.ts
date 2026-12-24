import { ARCHETYPE_TREES } from '../data/classData';
import type { GuildMasterBuildStep, TierBuildHelperQuest } from '../data/buildGuideData';
import type {
  CampaignQuest,
  HorsemanTrackingInfo,
  ZoneQuestNpcDef,
  ZoneQuestProgressState,
} from './questData';
import {
  GATES_OF_TARTARUS_COORDS,
  TARTARUS_SOUL_REQUIREMENT,
} from './forgeEndgameData';
import { ASTRAL_SPIRE_COORDS } from './explorationGauntletData';
import {
  REGION_LORE_FLAVOR,
  VAN_HELSING_QUEST_REQUIREMENT,
} from './questData';
import { BIOMES } from './worldData';
import type { HeroBuildState } from '../types/game';
import type { QuestConversationData } from '../components/QuestConversationBox';

export function getZoneQuestConversation(
  def: ZoneQuestNpcDef,
  state: ZoneQuestProgressState,
  isCurrentReady: boolean
): QuestConversationData {
  const biome = BIOMES[def.biome];
  const regionLore = REGION_LORE_FLAVOR[def.biome] ?? '';
  const activeStageIndex = Math.min(4, Math.max(0, state.stage - 1));
  const featuredStage = def.stages[state.accepted ? activeStageIndex : 0];
  const finalStage = def.stages[def.stages.length - 1];

  let spokenLine = def.greeting;
  if (state.completed) {
    spokenLine = def.completionText;
  } else if (isCurrentReady) {
    spokenLine = `Well fought! "${featuredStage.title}" is finished—claim your stage bounty so we can press onward to the next trial.`;
  } else if (state.accepted) {
    spokenLine = `${featuredStage.description} Keep pressing forward until ${featuredStage.objectiveText.toLowerCase()}.`;
  }

  return {
    beats: [
      ...(regionLore
        ? [
            {
              speaker: 'Narrator',
              tone: 'narrator' as const,
              text: `${regionLore} ${def.npcName} watches the horizon intently as you approach.`,
            },
          ]
        : []),
      {
        speaker: def.npcName,
        tone: 'npc',
        text: spokenLine,
      },
    ],
    choices: [
      {
        id: 'threat',
        label: `Ask about ${biome.countryLabel}`,
        responseSpeaker: def.npcName,
        responseText: `${biome.countryLabel} has grown restless since the Pale Lantern began stirring old powers. ${def.stages[4].description} Only a seasoned traveler can ${def.stages[4].objectiveText.toLowerCase()}.`,
      },
      {
        id: 'objective',
        label: 'What must I do right now?',
        responseSpeaker: def.npcName,
        responseText: state.completed
          ? `Nothing further is asked of you here—${biome.countryLabel} stands secure by your deeds. Carry your strength onward across Pangaea.`
          : state.accepted
            ? `Your current charge is Stage ${featuredStage.stageNumber}: ${featuredStage.objectiveText}. Return or claim it as soon as the mark is met.`
            : `Accept my five-part contract and begin with "${featuredStage.title}": ${featuredStage.objectiveText}.`,
      },
      {
        id: 'rewards',
        label: 'What reward awaits my aid?',
        responseSpeaker: def.npcName,
        responseText: finalStage.rewardSkinName
          ? `Every stage grants XP, Gold, Souls, and elixirs—and clearing all five stages awards a Boss Summoning Rune plus the ${finalStage.rewardSkinName}.`
          : `Each stage pays out XP, Gold, Souls, and provisions—and seeing all five through grants a Boss Summoning Rune to summon local sovereigns at will.`,
      },
    ],
  };
}

export function getVanHelsingConversation(
  hero: HeroBuildState,
  kills: number,
  readyToClaim: boolean,
  completed: boolean
): QuestConversationData {
  const accepted = Boolean(hero.vanHelsingQuest?.accepted);
  const opener = completed
    ? 'Dracul’s nocturnal grip on the taiga is broken, friend. Keep my hunter’s crest close—darker realms stir across Eurasia.'
    : readyToClaim
      ? 'Ten ash-marked vampyres felled cleanly! Take my Vladivostok war-chest and Boss Runes—you earned every sovereign of gold.'
      : accepted
        ? `You have struck down ${kills} of ${VAN_HELSING_QUEST_REQUIREMENT} coven thralls. Sweep the Ussuri taiga and Carpathian strongholds until ten fall.`
        : 'Slay ten of Dracul’s coven across Eastern Europe & Russia and claim my hunter’s war-chest—gold, Souls, elixirs, and Boss Summoning Runes.';

  return {
    beats: [
      {
        speaker: 'Narrator',
        tone: 'narrator',
        text: `${REGION_LORE_FLAVOR.eastern_europe} Silver bolt-cases clink as Abraham Van Helsing inspects his stake-crossbow beside the Vladivostok lantern.`,
      },
      {
        speaker: 'Abraham Van Helsing',
        tone: 'crimson',
        text: opener,
      },
    ],
    choices: [
      {
        id: 'dracul',
        label: 'Who is Voivode Dracul?',
        responseSpeaker: 'Abraham Van Helsing',
        responseText:
          'An ancient warlord who drank from crimson wells long before our empires rose. His Vampire Stalkers, Strigoi Knights, and Taiga Nosferatu spread out from his mountain keep under the cover of polar twilight.',
      },
      {
        id: 'hunt',
        label: 'Which foes count toward the hunt?',
        responseSpeaker: 'Abraham Van Helsing',
        responseText:
          'Every Vampire Stalker, Vampire Noble, Strigoi Knight, Nosferatu, Vampire Voivode, Taiga Nosferatu, or Voivode Dracul himself across Eastern Europe & Russia counts toward the ten.',
      },
      {
        id: 'relics',
        label: 'Why carry Boss Summoning Runes?',
        responseSpeaker: 'Abraham Van Helsing',
        responseText:
          'A Boss Summoning Rune lets you force an instant audience with a region’s apex sovereign without wandering blind. Spend them wisely—or use them to farm Dracul himself.',
      },
    ],
  };
}

export function getTaweretConversation(
  hero: HeroBuildState,
  activePhaseNumber: number,
  completedCount: number,
  totalSteps: number
): QuestConversationData {
  const done =
    Boolean(hero.taweretTutorial?.completed) ||
    Boolean(hero.unlockedShrineIds?.includes('taweret-onboarding'));

  const spoken = done
    ? 'Look how steady your stance has become since waking in Londinium. Whenever you need a refresher on Ward, synergies, or outer realms, return to my hearth.'
    : activePhaseNumber === 1
      ? 'Rise gently, reborn soul. Before stepping beyond Albion’s walls, open your Status & Loadout so your blade, armor, and skills match the road ahead.'
      : activePhaseNumber === 2
        ? 'Your kit is bound—now test your steel! Complete a guided Combat Drill so elemental synergies, Ward, and cooldown timing become second nature.'
        : 'You fight with conviction! Now learn the Stronghold Wings, consult the Encyclopaedia, and survey the Astral & Pale Realm Portals waiting at Tier 10.';

  return {
    beats: [
      {
        speaker: 'Narrator',
        tone: 'narrator',
        text: `Warm incense and Nile-lily perfume fill Londinium’s quiet alcove as Taweret, Hippo Goddess of Rebirth, inclines her carved staff toward you (${completedCount}/${totalSteps} steps complete).`,
      },
      {
        speaker: 'Taweret',
        tone: 'taweret',
        text: spoken,
      },
    ],
    choices: [
      {
        id: 'rebirth',
        label: 'Why did I awaken in Londinium?',
        responseSpeaker: 'Taweret',
        responseText:
          'Your spirit washed ashore at the chalk cliffs as Death’s Pale Lantern began drawing every fallen titan across Pangaea. I anchored your breath so you could choose your own fate before the fifteenth Seal breaks.',
      },
      {
        id: 'ward',
        label: 'How do Ward & Status Synergies work?',
        responseSpeaker: 'Taweret',
        responseText:
          'Every shimmering sky-cyan Ward bubble absorbs incoming damage before your Life is touched. Pair Oiled with Fire, Drenched with Storm, or Burning with Water and Ice to detonate devastating elemental Synergies.',
      },
      {
        id: 'journey',
        label: 'Where should I travel after Albion?',
        responseSpeaker: 'Taweret',
        responseText:
          'Sail from Dover’s port to Scandinavia at Tier 2, then follow the Horseman’s trail through Central Europe, Italy, Egypt, Africa, Asia, Japan, Eastern Europe, Greenland, the Americas, and Australia—before facing Hades and Iceland’s Pale Bastion.',
      },
    ],
  };
}

export function getBuildGuideConversation(
  tab: 'forge_helper' | 'guild_master',
  hero: HeroBuildState,
  tierDef: TierBuildHelperQuest,
  currentGuildStep: GuildMasterBuildStep,
  spokeLondinium: boolean
): QuestConversationData {
  const classTitle = ARCHETYPE_TREES[hero.archetype]?.title ?? hero.archetype;
  if (tab === 'forge_helper') {
    return {
      beats: [
        {
          speaker: 'Narrator',
          tone: 'narrator',
          text: 'Sparks cascade across blackened anvil stone as the Forge Master turns an inscription blade beneath the hammer.',
        },
        {
          speaker: 'Forge Master',
          tone: 'amber',
          text: spokeLondinium
            ? `Studying Tier ${tierDef.tier} (${tierDef.biomeLabel.replace(/^T\d+\s*·\s*/, '')})? Follow "${tierDef.questTitle}" below to keep your gear, level, and resistances sharp before tackling the local boss.`
            : 'Step closer to the Londinium anvil, recruit. Here is my Tier 1–10 Forge Blueprint—check your readiness at every tier and claim gold bounties as your steel matures.',
        },
      ],
      choices: [
        {
          id: 'salvage',
          label: 'What should I do with spare gear?',
          responseSpeaker: 'Forge Master',
          responseText:
            'Never let obsolete drops clutter your satchel—salvage them inside the Equipment & Rune Forge tab for regional materials like Orichalcum, Pearl Shards, Oak Resin, and Astral Dust to craft Runes.',
        },
        {
          id: 'tier_check',
          label: `What matters most at Tier ${tierDef.tier}?`,
          responseSpeaker: 'Forge Master',
          responseText: `${tierDef.objectiveSummary} Keep your weapon and core armor upgraded to match Tier ${tierDef.tier} enemy damage so hits never overwhelm your Ward or Life.`,
        },
      ],
    };
  }

  return {
    beats: [
      {
        speaker: 'Narrator',
        tone: 'narrator',
        text: `Leather-bound combat manuals for every Pangaean lineage line the Guild Steward’s oak desk beside tactical battle-boards.`,
      },
      {
        speaker: 'Guild Master',
        tone: 'sky',
        text: `Ah, a ${classTitle}! Your next Guild Mastery step is "${currentGuildStep.title}". Complete each drill to sharpen your ${classTitle} rotation and earn Guild honors.`,
      },
    ],
    choices: [
      {
        id: 'class_role',
        label: `How should a ${classTitle} build?`,
        responseSpeaker: 'Guild Master',
        responseText: `Lean into ${classTitle}'s core scaling loop—pair your primary damage attribute with defensive Ward or Guard uptime, and socket Ancestral Echoes that trigger alongside your main skills.`,
      },
      {
        id: 'ascension_preview',
        label: 'When do Class Ascensions unlock?',
        responseSpeaker: 'Guild Master',
        responseText:
          'Hold fast until Tier 10 (Level 250) and enter The Pale Bastion in Iceland. Once you claim Death’s Pale Seal at his bastion, you can split into one of two Ascended Forms for your class.',
      },
    ],
  };
}

export function getHorsemanTownConversation(
  quest: CampaignQuest,
  hero: HeroBuildState,
  trackInfo: HorsemanTrackingInfo
): QuestConversationData {
  const harvested = hero.soulReliquary?.harvestedSouls.length ?? 0;
  const isDone = quest.isComplete(hero);
  return {
    beats: [
      {
        speaker: 'Narrator',
        tone: 'narrator',
        text: `Lantern-light dims and frost gathers softly along the cobbles as Death, the 4th Horseman, turns his shrouded gaze toward you (${harvested}/15 Reliquary Notches sealed).`,
      },
      {
        speaker: 'Death',
        tone: 'death',
        text: isDone
          ? `Your charge "${quest.title}" is fulfilled. Press onward to the outer realms and the Pale Bastion—our final reckoning draws nearer with every fallen sovereign.`
          : `You walk closer to the truth, mortal. Next in our ledger is "${quest.title}": ${quest.description}`,
      },
    ],
    choices: [
      {
        id: 'why_towns',
        label: 'Why do you appear in every Safe Town?',
        responseSpeaker: 'Death',
        responseText:
          'Mortality gathers wherever walls and hearthfires hold back the wilds. I wait beside the sanctuary stones to measure your growth—and to remind you which sovereigns still cling to stolen eternity.',
      },
      {
        id: 'next_step',
        label: 'Where must I go next?',
        responseSpeaker: 'Death',
        responseText: `Your active charge is "${quest.title}" (${quest.objective}). Seek ${trackInfo.regionName} around ${trackInfo.townName}—or pin this quest to follow my compass across Pangaea.`,
      },
      {
        id: 'pale_lantern',
        label: 'What is the Pale Lantern collecting?',
        responseSpeaker: 'Death',
        responseText:
          harvested >= 15
            ? 'All fifteen notches burn bright with the souls of gods and monsters across Pangaea. Take the Star-Bell in Japan’s Astral Archive and the Pale Bastion in Iceland—then face what waits in Hell.'
            : `Fifteen sovereign notches encircle the Pale Lantern; ${harvested} are sealed so far. When every pantheon’s apex falls, Earth’s oldest seal will shatter at last.`,
      },
      {
        id: 'pale_bastion',
        label: 'What awaits inside Iceland’s Pale Bastion?',
        responseSpeaker: 'Death',
        responseText:
          hero.tier >= 10
            ? 'My seat of judgment lies open at Thingvellir (196, 28). Walk the Stronghold Wings and Runic Affix Forge, claim my Pale Seal, and unseal your Ascended Form.'
            : 'My Pale Bastion stays sealed until you reach Tier 10 (Level 250) and conquer Hades in the Underworld. Climb steadily—we do not summon an unready vessel to the Pale Altar.',
      },
    ],
  };
}

export function getDeathsBastionConversation(
  hero: HeroBuildState,
  visitedBoth: boolean,
  sealClaimed: boolean,
  reapedSouls: number
): QuestConversationData {
  const spoken = sealClaimed
    ? 'My Pale Seal rests upon your spirit. Now wield the Stronghold Wings, lock your finest affixes at the East Forge, kneel at the Pale Altar for Class Ascension, and reap souls for Tartarus.'
    : visitedBoth
      ? 'You have walked both the Stronghold Wings Hall and the Runic Affix Forge. Claim Death’s Pale Seal upon my throne to unlock Class Ascension and Tier 12 endgame trials.'
      : 'You claimed Tier 10, mortal. Welcome to my Pale Bastion—inspect both the South-West Stronghold Wings Hall and South-East Runic Forge so I may unseal your Ascended Form.';

  return {
    beats: [
      {
        speaker: 'Narrator',
        tone: 'narrator',
        text: `Cold obsidian pillars tower beneath a stormy throne-sky as Death leans over his Pale Throne, pale emerald fire illuminating the Reliquary Ledger.`,
      },
      {
        speaker: 'Death',
        tone: 'death',
        text: spoken,
      },
    ],
    choices: [
      {
        id: 'wings',
        label: 'What lies in the West Stronghold Wings?',
        responseSpeaker: 'Death',
        responseText:
          'Inside the South-West Hall (5, 14), brew Soul-Crucible potions, empower Trophy Pedestals from fallen titans, and expand your Vault up to 500 slots.',
      },
      {
        id: 'forge',
        label: 'How does the Runic Affix Forge work?',
        responseSpeaker: 'Death',
        responseText:
          'At the South-East Forge (18, 14), lock a prized Prefix or Suffix in place before reforging, rerolling suffixes, or augmenting open mod slots on your finest endgame gear.',
      },
      {
        id: 'tartarus',
        label: 'How do I unseal the Gates of Tartarus?',
        responseSpeaker: 'Death',
        responseText: `Defeat endgame bosses, raids, and rift trials to gather ${TARTARUS_SOUL_REQUIREMENT} Reaped Souls (you hold ${reapedSouls}). Then carry your Pale Seal to (${GATES_OF_TARTARUS_COORDS.x}, ${GATES_OF_TARTARUS_COORDS.y}).`,
      },
    ],
  };
}

export function getAquariusConversation(
  hero: HeroBuildState,
  clearedFloorOne: boolean,
  questCompleted: boolean
): QuestConversationData {
  const spoken = questCompleted
    ? 'Your spirit resonates with the Archive star-charts. Keep ascending deeper into the Shattered Gauntlet—every 10th-floor guardian anchors a permanent checkpoint.'
    : clearedFloorOne
      ? 'You survived your first descent into the Shattered Gauntlet! Claim my Archive Seal now to receive Souls and Astral Dust for the Zodiac Constellation Tree.'
      : 'Welcome to the Astral Archive, wanderer. Above these celestial ruins twists the Celestial Spire & Shattered Gauntlet—an endless star-forged climb of astral lightning and void-nebulae.';

  return {
    beats: [
      {
        speaker: 'Narrator',
        tone: 'narrator',
        text: `Starlight ribbons orbit floating celestial archways in the Astral Archive (${ASTRAL_SPIRE_COORDS.x}, ${ASTRAL_SPIRE_COORDS.y}) as Aquarius lowers an astrolabe.`,
      },
      {
        speaker: 'Aquarius',
        tone: 'aquarius',
        text: spoken,
      },
    ],
    choices: [
      {
        id: 'carryover',
        label: 'How do vitals carry across Gauntlet floors?',
        responseSpeaker: 'Aquarius',
        responseText:
          'Your remaining HP, Mana or Resource, Ward, Buffs, and Debuffs carry directly from one floor to the next—making sustain and restorative choices critical.',
      },
      {
        id: 'sanctuaries',
        label: 'What happens on every 5th & 10th floor?',
        responseSpeaker: 'Aquarius',
        responseText:
          'Every 5th floor offers an Astral Sanctuary: 60% Restorative Spring + Cleanse, a stacking Tower Boon, or a Gamble for a Boss Rune. Every 10th floor pits you against an Apex Guardian that saves a permanent Checkpoint.',
      },
      {
        id: 'tier12',
        label: 'How does the Zodiac Constellation Tree empower me?',
        responseSpeaker: 'Aquarius',
        responseText: `Socket Astral Dust and Horoscopes earned in the Spire (current highest floor: ${hero.gauntletHighestFloor ?? 0}) into Constellation Nodes at the West Observatory (6, 7); Ascended Heroes can push into Tier 12 Guardians.`,
      },
    ],
  };
}

export function getOrinConversation(hero: HeroBuildState): QuestConversationData {
  return {
    beats: [
      {
        speaker: 'Narrator',
        tone: 'narrator',
        text: 'A crescent bell of pale silver floats above a pool of liquid starlight. Orin turns away from a drifting Zodiac diagram as your footsteps echo across the quiet Astral Archive.',
      },
      {
        speaker: 'Orin',
        tone: 'orin',
        text: 'Not every realm demands steel, traveler. Strike the Star-Bell, and I shall attune your spirit to the Zodiac Constellation Tree—and chart your voyage north across the Ussuri sea.',
      },
    ],
    choices: [
      {
        id: 'orin_bell',
        label: 'Ask Orin about the Zodiac Constellation Tree',
        responseSpeaker: 'Orin',
        responseText:
          'Your mortal skill web teaches how to swing a blade. The Zodiac Constellation Tree weaves the constellations themselves—Physical, Magic, and Summon stars socketed with Horoscopes you pry from fallen guardians.',
      },
      {
        id: 'orin_death',
        label: 'Mention Death and the Pale Lantern',
        responseSpeaker: 'Orin',
        responseText:
          'If the Fourth Horseman walks beside you, guard your soul well. He only asks mortals to reap fifteen divine sparks when he intends to break a lock older than Pangaea.',
      },
      {
        id: 'orin_act10',
        label: 'Ask about Act 10 & Vladivostok',
        responseSpeaker: 'Orin',
        responseText: hero.orinZodiacUnlocked
          ? 'The sea passage to Vladivostok and the Ussuri Taiga is permanently charted—sail north whenever you are ready to confront the polar night and Van Helsing’s hunt.'
          : 'Touch the Star-Bell and open the Constellation Loom; its chime will clear the northern fog straight toward Vladivostok and the Ussuri Taiga.',
      },
    ],
  };
}

export function getPaleHarvestModalConversation(
  mode: 'hell_unsealed' | 'beelzebub_reaped',
  soulsCount: number,
  ngCycle: number
): QuestConversationData {
  if (mode === 'hell_unsealed') {
    return {
      beats: [
        {
          speaker: 'Narrator',
          tone: 'narrator',
          text: 'As the Rainbow Serpent collapses inside The Uluru Dreaming Arena, your Soul Reliquary erupts in pale emerald fire. Death manifests atop the red sandstone summit.',
        },
        {
          speaker: 'Death',
          tone: 'death',
          text: `Balance was never my purpose, vessel. Every god and titan you broke across sixteen lands was kindling for a single strike. Now the ${soulsCount} souls shatter Earth's oldest seal—descend into Hell and reap Beelzebub for me.`,
        },
      ],
      choices: [
        {
          id: 'why_beelzebub',
          label: 'Ask why Beelzebub must fall',
          responseSpeaker: 'Death',
          responseText:
            'The Fly Demon hoards the first stolen ember beneath the Pit of Ash & Flies. With Soul-Reaper Empowerment, your strikes cut 35% deeper while his plagues bounce off your Ward.',
        },
        {
          id: 'ready_hell',
          label: 'Ask how to reach the Pit of Ash & Flies',
          responseSpeaker: 'Death',
          responseText:
            'Step directly into Hell from this threshold, or prepare inside The Pale Bastion first and enter the Abyssal Hell Sanctuary when your potions and Ward are full.',
        },
      ],
    };
  }

  return {
    beats: [
      {
        speaker: 'Narrator',
        tone: 'narrator',
        text: 'Beelzebub’s final ember spirals upward into the Pale Lantern. Quiet settles across both Hell and Pangaea as Death inclines his hooded brow in rare respect.',
      },
      {
        speaker: 'Death',
        tone: 'death',
        text: `It is done. Fifteen sovereigns and the Fly Demon himself rest within the Pale Lantern. Walk free across the outer realms—or turn the hourglass into New Game+ Cycle ${ngCycle + 1}.`,
      },
    ],
    choices: [
      {
        id: 'ng_plus_keep',
        label: `Ask what carries into New Game+ Cycle ${ngCycle + 1}`,
        responseSpeaker: 'Death',
        responseText:
          'You keep your level, gear, currencies, Ascension Class, and Zodiac Constellation Tree intact—while all sixteen lands reset so you may reap every sovereign anew.',
      },
      {
        id: 'keep_exploring',
        label: 'Ask what remains in this cycle',
        responseSpeaker: 'Death',
        responseText:
          'Every outer realm throne, colosseum tournament, Stygian rift, and Shattered Gauntlet floor remains open whenever you wish to test your Ascended might.',
      },
    ],
  };
}
