import type { ArchetypeId } from './classData';

export interface ClassCodexLore {
  archetype: ArchetypeId;
  className: string;
  lineageName: string;
  origin: string;
  creed: string;
  unlockTag?: string;
}

export const BLOOD_MAGE_UNLOCKED_STORAGE_KEY = 'bloodMageUnlocked';

export function isBloodMageAccountUnlocked(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(BLOOD_MAGE_UNLOCKED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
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
      'When the gods abandoned Europe, steel remained the only truth—marching into the ruins to carve order from chaos and claim divine spoils.',
  },
  mage: {
    archetype: 'mage',
    className: 'Omnimancer',
    lineageName: 'Omnimancer Lineage',
    origin:
      'Heirs to sunken Alexandrian libraries and Alpine ley-line observatories.',
    creed:
      'Viewing the Shattered Pantheon as an unfinished equation, they hunt divine relics and rogue souls to unify all elemental and astral magic into the Omnimancer apex.',
  },
  rogue: {
    archetype: 'rogue',
    className: 'Rogue',
    lineageName: 'Rogue Lineage',
    origin: 'Born in lawless Mediterranean shadow-ports and fog-choked ruins.',
    creed:
      'Treating the fall of the gods as history’s greatest heist, they strike from blind spots with venom and precision to outlive empires.',
  },
  warden: {
    archetype: 'warden',
    className: 'Warden',
    lineageName: 'Warden Lineage',
    origin:
      'Sworn guardians of ancient stone circles, deep Caledonian woods, and unbroken mountain passes.',
    creed:
      'Bound by blood-oath to protect mortal remnants, they stand as living runic bulwarks against the encroaching abyss.',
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
      'Forbidden heretics who discovered that divine ichor and mortal blood share the same spark.',
    creed:
      'Unlocked through a Tier 7 blood-ritual questline, they burn their own vitality instead of mana to fuel devastating crimson magic and siphon life from Hades’ legions.',
    unlockTag: 'Locked — Unlocks via Tier 7 Crimson Questline',
  },
};
