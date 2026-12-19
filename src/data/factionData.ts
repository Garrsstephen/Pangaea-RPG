import { ElementType } from './classData';

export type FactionId = 'iron_phalanx' | 'celestial_dawn' | 'duat_arbiters' | 'tempest_stalkers';

export interface FactionDefinition {
  id: FactionId;
  name: string;
  title: string;
  description: string;
  favoredElements: ElementType[];
  damageBonusPct: number;
  resistanceBonusPct: number;
  accentHex: string;
  badgeClass: string;
}

export const PLAYER_FACTIONS: Record<FactionId, FactionDefinition> = {
  iron_phalanx: {
    id: 'iron_phalanx',
    name: 'Iron Phalanx',
    title: 'Masters of Bronze & Shield',
    description: 'Disciplined confederation of hoplites and vanguard warlords specializing in unstoppable physical impact and earth mitigation.',
    favoredElements: ['physical', 'earth'],
    damageBonusPct: 15,
    resistanceBonusPct: 15,
    accentHex: '#D97736',
    badgeClass: 'bg-orange-500/15 border-orange-500/40 text-orange-400',
  },
  celestial_dawn: {
    id: 'celestial_dawn',
    name: 'Celestial Dawn Covenant',
    title: 'Invocers of Solar & Astral Fire',
    description: 'Priests and star-readers of ancient ziggurats harnessing blazing solar sparks and celestial astral cataclysms.',
    favoredElements: ['fire', 'astral'],
    damageBonusPct: 15,
    resistanceBonusPct: 15,
    accentHex: '#EAB308',
    badgeClass: 'bg-amber-500/15 border-amber-500/40 text-amber-400',
  },
  duat_arbiters: {
    id: 'duat_arbiters',
    name: 'Underworld Arbiters',
    title: 'Servants of the Grim Reaper',
    description: 'Enforcers of the Duat wielding underworld curses, toxic venoms, and abyssal waters co-signed by Death.',
    favoredElements: ['curse', 'water'],
    damageBonusPct: 15,
    resistanceBonusPct: 15,
    accentHex: '#9333EA',
    badgeClass: 'bg-purple-500/15 border-purple-500/40 text-purple-400',
  },
  tempest_stalkers: {
    id: 'tempest_stalkers',
    name: 'Tempest Stalker Vanguard',
    title: 'Lords of Lightning & Bleed',
    description: 'Agile skirmishers and storm callers channeling flashing sky-lightning and razor-sharp obsidian bleeds.',
    favoredElements: ['storm', 'physical'],
    damageBonusPct: 15,
    resistanceBonusPct: 15,
    accentHex: '#38BDF8',
    badgeClass: 'bg-sky-500/15 border-sky-500/40 text-sky-400',
  },
};
