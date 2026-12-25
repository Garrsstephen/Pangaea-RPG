import type { ArchetypeId } from './classData';

export interface ClassCodexLore {
  archetype: ArchetypeId;
  className: string;
  lineageName: string;
  origin: string;
  creed: string;
  unlockTag?: string;
}

export const CRIMSON_MOON_DLC_ENABLED = true;

export const BLOOD_MAGE_UNLOCKED_STORAGE_KEY = 'bloodMageUnlocked';

export function isBloodMageAccountUnlocked(): boolean {
  return CRIMSON_MOON_DLC_ENABLED;
}

export function setBloodMageAccountUnlocked(unlocked: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BLOOD_MAGE_UNLOCKED_STORAGE_KEY, unlocked ? 'true' : 'false');
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export const CLASS_CODEX_LORE: Record<ArchetypeId, ClassCodexLore> = {
  warrior: {
    archetype: 'warrior',
    className: 'Warrior',
    lineageName: 'Warrior Lineage',
    origin:
      'Forged in the broken legions of Rome and the iron-bound warbands of the Northern Marches.',
    creed:
      'When the gods abandoned Europe, steel remained the only truth—converging through Tier 5 Martial Paragon / Warlord before branching into Titan, Ansei, or hybrid World Warden paths.',
  },
  mage: {
    archetype: 'mage',
    className: 'Omnimancer',
    lineageName: 'Omnimancer Lineage',
    origin:
      'Heirs to sunken Alexandrian libraries and Alpine ley-line observatories.',
    creed:
      'Viewing the Shattered Pantheon as an unfinished equation, all mage schools converge through Tier 5 Omnimancer – Sage before dividing into Triad Omnimancer, melee Shadow Weaver, or bridging into World Warden.',
  },
  rogue: {
    archetype: 'rogue',
    className: 'Rogue',
    lineageName: 'Rogue Lineage',
    origin: 'Born in lawless Mediterranean shadow-ports and fog-choked ruins.',
    creed:
      'Treating the fall of the gods as history’s greatest heist, skirmishers converge at Tier 5 Shadow Stalker / Nightblade—bridging stealth and Bleed pressure onward to Duskweaver and Shadow Weaver.',
  },
  warden: {
    archetype: 'warden',
    className: 'Warden',
    lineageName: 'Warden Lineage',
    origin:
      'Sworn guardians of ancient stone circles, deep Caledonian woods, and unbroken mountain passes.',
    creed:
      'Bound by blood-oath to protect mortal remnants, they converge at Tier 5 World Warden / Soulweaver—linking beast, spirit, martial-ki, and undead traditions across the realm.',
  },
  shadowmancer: {
    archetype: 'shadowmancer',
    className: 'Shadowmancer',
    lineageName: 'Shadowmancer Lineage',
    origin:
      'Exiled oracle-mystics who peered into the rifts between Europe and the Underworld and mastered the whispers within.',
    creed:
      'Weaponizing hexes, twilight, and bound wraiths, they walk half-dead in service to the Pale Rider.',
  },
  monk: {
    archetype: 'monk',
    className: 'Monk',
    lineageName: 'Monk Lineage',
    origin: 'Ascetics from cliff-top sanctuaries bordering the eastern steppes.',
    creed:
      'Knowing weapons rust and armor breaks, they refine breath, stance, and inner Flow to channel raw astral force through bare fists.',
  },
  sword_dancer: {
    archetype: 'sword_dancer',
    className: 'Sword-Dancer',
    lineageName: 'Sword-Dancer Lineage',
    origin:
      'Wandering blade-mystics descended from ancient desert-sea nomads who brought their soul-blade traditions to southern Europe.',
    creed:
      'Refusing crude iron, they weave evasion and meditation to manifest living Spirit Blades, ascending to the legendary Ansei—Saints of the Sword.',
  },
  blood_mage: {
    archetype: 'blood_mage',
    className: 'Blood Mage',
    lineageName: 'Blood Mage Lineage',
    origin:
      'High-risk Eastern European gothic hemomancers aligned with Van Helsing lore.',
    creed:
      'You don’t press a button to Ward—you bleed to Ward. Sacrificing % HP to cast, leveraging low HP via Thin Veil, and weaving Mist Form before ascending into Elder Blood Mage or Blood Ward Mage.',
  },
  exorcist: {
    archetype: 'exorcist',
    className: 'Exorcist',
    lineageName: 'Exorcist Lineage',
    origin:
      'Street-hardened occult detectives and relic-binders who guard the veil between mortal settlements and ancient astral haunts.',
    creed:
      'Relying strictly on Binding Mana and Binding Sigils with zero HP-cost sacrifice, they draw chalk salt circles, ignite Brimstone Flares, and banish Unholy threats under Anathema.',
  },
  skald: {
    archetype: 'skald',
    className: 'Skald',
    lineageName: 'Skald Lineage',
    origin:
      'Nordic frontline warrior-poets who hammer iron rhythms into shields and war-horns across frozen fjords and mead-halls.',
    creed:
      'Weaving four monotone strikes (Iron Strike, Horn Call, Steel Ring, and Battle Cry) through a rolling note buffer, they trigger free end-of-turn Songs and unleash Crescendo at full Resonance.',
  },
};
