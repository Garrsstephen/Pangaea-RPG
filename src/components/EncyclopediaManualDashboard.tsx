import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, Circle, Compass, Search, Sparkles, X } from '@/src/components/LucideIcons';
import {
  ENCYCLOPEDIA_GLOSSARY_BY_ID,
  ENCYCLOPEDIA_GLOSSARY_ENTRIES,
  ENCYCLOPEDIA_MANUAL_CHAPTERS,
  EncyclopediaCatalogTabRef,
  EncyclopediaChapterId,
  EncyclopediaGlossaryEntry,
  TAWERET_TUTORIAL_PHASES,
  computeTaweretTutorialProgress,
  fuzzyScoreFields,
} from '../data/encyclopediaManualData';
import { ALL_SKILLS } from '../data/shopSkillsData';
import { getCraftableSpellRecipe } from '../data/spellCraftingData';
import { SPECIALISATIONS } from '../data/specialisationData';
import { ZONE_SETS } from '../data/zoneSetsData';
import { BIOMES } from '../data/worldData';
import { ENEMY_BESTIARY, STATUS_EFFECT_CATALOG } from '../data/combatData';
import { PET_CATALOG } from '../data/petData';
import { ARCHETYPE_TREES, ArchetypeId } from '../data/classData';
import { ZODIAC_BRANCHES } from '../data/zodiacConstellationData';
import { HOROSCOPE_CODEX_ENTRIES } from '../data/horoscopeCodexData';
import { SEASONAL_EVENTS } from '../data/seasonalEventsData';
import { EQUIPMENT_LOOT_POOL } from '../data/lootData';
import { DAMAGE_TYPES_CODEX, type DamageTypeCodexId } from '../data/damageTypesCodexData';
import type { HeroBuildState } from '../types/game';

export interface UniversalSearchHit {
  id: string;
  title: string;
  subtitle: string;
  category:
    | 'Manual & Glossary'
    | 'Damage Types'
    | 'Astral Loom & Horoscopes'
    | 'Live Events'
    | 'Classes'
    | 'Sub-Classes'
    | 'Statuses'
    | 'Skills'
    | 'Zone Sets'
    | 'Armory'
    | 'Companions'
    | 'Bestiary';
  score: number;
  onSelect: () => void;
}

interface UniversalEncyclopediaSearchBarProps {
  query: string;
  onQueryChange: (q: string) => void;
  onOpenArticle: (articleId: string) => void;
  onJumpToCatalog: (target: {
    tab: EncyclopediaCatalogTabRef;
    skillId?: string;
    enemyId?: string;
    templateId?: string;
    petId?: string;
    classArchetype?: ArchetypeId;
    specId?: string;
    effectId?: string;
    damageTypeId?: DamageTypeCodexId;
    zoneSetId?: string;
  }) => void;
}

export function UniversalEncyclopediaSearchBar({
  query,
  onQueryChange,
  onOpenArticle,
  onJumpToCatalog,
}: UniversalEncyclopediaSearchBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | UniversalSearchHit['category']>('all');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const hits = useMemo<UniversalSearchHit[]>(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];

    const results: UniversalSearchHit[] = [];

    // 1. Glossary & Manual Articles
    for (const entry of ENCYCLOPEDIA_GLOSSARY_ENTRIES) {
      const score = fuzzyScoreFields(trimmed, [
        entry.title,
        entry.shortTag,
        entry.category,
        entry.summary,
        ...entry.keywords,
        ...entry.bullets,
      ]);
      if (score > 0) {
        results.push({
          id: `article:${entry.id}`,
          title: entry.title,
          subtitle: `${entry.category} · ${entry.shortTag}`,
          category: 'Manual & Glossary',
          score: score + 24,
          onSelect: () => {
            onOpenArticle(entry.id);
            onQueryChange('');
          },
        });
      }
    }

    // 1b. All 10 Damage Types + Physical Subtypes (Stab, Crush, Slash, Poison, Guard)
    for (const dmg of DAMAGE_TYPES_CODEX) {
      const score = fuzzyScoreFields(trimmed, [
        dmg.name,
        dmg.shortLabel,
        dmg.mitigationLabel,
        dmg.combatRole,
        ...dmg.searchKeywords,
        ...dmg.interactions.map((ix) => ix.title),
      ]);
      if (score > 0) {
        results.push({
          id: `damage_type:${dmg.id}`,
          title: dmg.name,
          subtitle: `Damage Type · ${dmg.shortLabel} · ${dmg.mitigationLabel}`,
          category: 'Damage Types',
          score: score + 22,
          onSelect: () => {
            onJumpToCatalog({ tab: 'damage_types', damageTypeId: dmg.id });
            onQueryChange('');
          },
        });
      }
    }

    const physicalSubtypes: Array<{
      id: string;
      name: string;
      subtitle: string;
      keywords: string;
      targetDmgId: DamageTypeCodexId;
    }> = [
      {
        id: 'subtype_stab',
        name: 'Stab (Piercing Physical Subtype)',
        subtitle: 'Physical Subtype · Daggers, Bows, Crossbows & Spears',
        keywords: 'stab pierce piercing dagger bow spear physical symbol',
        targetDmgId: 'physical',
      },
      {
        id: 'subtype_crush',
        name: 'Crush (Blunt Physical Subtype)',
        subtitle: 'Physical Subtype · Hammers, Maces, Quarterstaves & Unarmed',
        keywords: 'crush blunt hammer mace quarterstaff unarmed stagger physical symbol',
        targetDmgId: 'physical',
      },
      {
        id: 'subtype_slash',
        name: 'Slash (Edged Physical Subtype)',
        subtitle: 'Physical Subtype · Swords, Axes, Scimitars & Cleaves',
        keywords: 'slash cleave sword axe scimitar bleed physical symbol',
        targetDmgId: 'physical',
      },
      {
        id: 'subtype_guard',
        name: 'Guard & Ward Mitigation Symbol',
        subtitle: 'Defensive Mitigation · Shield Block, Defend & Ward Barriers',
        keywords: 'guard defend ward shield block mitigation symbol',
        targetDmgId: 'physical',
      },
      {
        id: 'subtype_poison',
        name: 'Poison / Venom Symbol',
        subtitle: 'Venom Damage Type · Toxic vials & Alchemical DoTs',
        keywords: 'poison venom toxin vial status dot symbol',
        targetDmgId: 'venom_poison',
      },
    ];
    for (const st of physicalSubtypes) {
      const score = fuzzyScoreFields(trimmed, [st.name, st.subtitle, st.keywords]);
      if (score > 0) {
        results.push({
          id: st.id,
          title: st.name,
          subtitle: st.subtitle,
          category: 'Damage Types',
          score: score + 20,
          onSelect: () => {
            onJumpToCatalog({ tab: 'damage_types', damageTypeId: st.targetDmgId });
            onQueryChange('');
          },
        });
      }
    }

    // 2. Zodiac Astral Loom (12 Constellations & Horoscope Index)
    for (const branch of ZODIAC_BRANCHES) {
      const starNames = branch.stars.map((s) => `${s.name} ${s.astronomicalDesignation}`);
      const score = fuzzyScoreFields(trimmed, [
        `${branch.name} ${branch.title}`,
        branch.element,
        branch.summary,
        ...starNames,
      ]);
      if (score > 0) {
        results.push({
          id: `zodiac:${branch.id}`,
          title: `${branch.glyph} ${branch.name} — ${branch.title}`,
          subtitle: `Zodiac Astral Loom · ${branch.element} · ${branch.statFocus.join('/').toUpperCase()}`,
          category: 'Astral Loom & Horoscopes',
          score: score + 18,
          onSelect: () => {
            onJumpToCatalog({ tab: 'constellation' });
            onQueryChange('');
          },
        });
      }
    }

    for (const horo of HOROSCOPE_CODEX_ENTRIES) {
      const score = fuzzyScoreFields(trimmed, [
        horo.name,
        horo.constellationName,
        horo.categoryLabel,
        horo.rarity,
        ...horo.bonuses,
        ...horo.dropSources,
      ]);
      if (score >= 38) {
        results.push({
          id: `horoscope:${horo.id}`,
          title: horo.name,
          subtitle: `${horo.rarity} ${horo.categoryLabel} Horoscope · ${horo.constellationName}`,
          category: 'Astral Loom & Horoscopes',
          score: score + 16,
          onSelect: () => {
            onJumpToCatalog({ tab: 'constellation' });
            onQueryChange('');
          },
        });
      }
    }

    // 2b. Live Seasonal Events & Midwinter Guide
    for (const ev of SEASONAL_EVENTS) {
      const score = fuzzyScoreFields(trimmed, [
        ev.name,
        ev.tagline,
        ev.shortLabel,
        ev.currencyName,
        ev.bossEncounter.title,
        ev.description,
        ...ev.quests.map((q) => q.title),
        ...ev.rewards.map((s) => s.name),
      ]);
      if (score >= 36) {
        results.push({
          id: `event:${ev.id}`,
          title: ev.name,
          subtitle: `Live Season · ${ev.currencyName} · Boss: ${ev.bossEncounter.title}`,
          category: 'Live Events',
          score: score + 22,
          onSelect: () => {
            onJumpToCatalog({ tab: 'live_events' });
            onQueryChange('');
          },
        });
      }
    }

    // 2c. Core Encyclopaedia Sections (Tier Focus Guide & Classes & Progression)
    const tierFocusScore = fuzzyScoreFields(trimmed, [
      'Tier Focus Guide',
      'Core Systems',
      'tier focus guide priorities progression t1 t10',
    ]);
    if (tierFocusScore > 0) {
      results.push({
        id: 'section:tiers',
        title: 'Tier Focus Guide',
        subtitle: 'Core Systems · Decide what to prioritize at your current tier',
        category: 'Manual & Glossary',
        score: tierFocusScore + 26,
        onSelect: () => {
          onJumpToCatalog({ tab: 'tiers' });
          onQueryChange('');
        },
      });
    }

    const classesGuideScore = fuzzyScoreFields(trimmed, [
      'Classes & Progression',
      'Playable Classes Sprite Tier Progression',
      'warrior omnimancer rogue warden shadowmancer exorcist sword dancer monk blood mage skald',
    ]);
    if (classesGuideScore > 0) {
      results.push({
        id: 'section:classes',
        title: 'Classes & Progression',
        subtitle: 'Core Systems · Sprite & Tier Progression and Playable Classes',
        category: 'Classes',
        score: classesGuideScore + 24,
        onSelect: () => {
          onJumpToCatalog({ tab: 'classes' });
          onQueryChange('');
        },
      });
    }

    // 3. Base Classes (all 10 playable lineages)
    for (const [archId, tree] of Object.entries(ARCHETYPE_TREES)) {
      const score = fuzzyScoreFields(trimmed, [
        tree.title,
        tree.fantasy,
        archId === 'mage' ? 'omnimancer mage triad' : archId === 'blood_mage' ? 'blood mage sanguine mist bleed' : archId === 'skald' ? 'skald note song crescendo' : archId,
      ]);
      if (score > 0) {
        results.push({
          id: `class:${archId}`,
          title: tree.title,
          subtitle: tree.fantasy,
          category: 'Classes',
          score: score + 14,
          onSelect: () => {
            onJumpToCatalog({ tab: 'classes', classArchetype: archId as ArchetypeId });
            onQueryChange('');
          },
        });
      }
    }

    // 3b. Universal Sub-Classes (Specialisations)
    for (const sp of SPECIALISATIONS) {
      const score = fuzzyScoreFields(trimmed, [
        sp.name,
        sp.subtitle,
        sp.flavorLabel,
        sp.passiveName,
        sp.passiveDescription,
        sp.lore,
      ]);
      if (score >= 34) {
        results.push({
          id: `spec:${sp.id}`,
          title: sp.name,
          subtitle: `Sub-Class · T${sp.minTier}+ · ${sp.passiveName}`,
          category: 'Sub-Classes',
          score: score + 12,
          onSelect: () => {
            onJumpToCatalog({ tab: 'classes', specId: sp.id });
            onQueryChange('');
          },
        });
      }
    }

    // 4. Status Effects
    for (const [statusId, statusDef] of Object.entries(STATUS_EFFECT_CATALOG)) {
      const score = fuzzyScoreFields(trimmed, [statusDef.label, statusId, statusDef.shortRule]);
      if (score > 0) {
        results.push({
          id: `status:${statusId}`,
          title: statusDef.label,
          subtitle: `Status Effect · ${statusDef.shortRule.slice(0, 68)}`,
          category: 'Statuses',
          score: score + 10,
          onSelect: () => {
            onJumpToCatalog({ tab: 'effects', effectId: `status:${statusId}` });
            onQueryChange('');
          },
        });
      }
    }

    // 5. Skills, Spells & Crafted Arcane Grimoire (top matches)
    for (const sk of ALL_SKILLS) {
      const craftedRecipe = sk.source === 'crafted' ? getCraftableSpellRecipe(sk.id) : undefined;
      const score = fuzzyScoreFields(trimmed, [
        sk.name,
        sk.element,
        sk.description,
        sk.source === 'crafted' ? 'crafted spell arcane vellum crafting' : '',
      ]);
      if (score >= 40) {
        results.push({
          id: `skill:${sk.id}`,
          title: sk.name,
          subtitle: craftedRecipe
            ? `Crafted Spell (${craftedRecipe.vellumCost} Vellum) · ${sk.element} · T${sk.tierUnlock}`
            : `${sk.skillKind === 'spell' ? 'Magic Spell' : 'Skill'} · ${sk.element} · T${sk.tierUnlock}`,
          category: 'Skills',
          score: craftedRecipe ? score + 10 : score,
          onSelect: () => {
            onJumpToCatalog({ tab: 'skills', skillId: sk.id });
            onQueryChange('');
          },
        });
      }
    }

    // 5b. Zone Sets (All 83 Campaign Zone Set Bonuses)
    for (const zs of ZONE_SETS) {
      const biomeLabel = BIOMES[zs.biome]?.countryLabel ?? zs.biome;
      const score = fuzzyScoreFields(trimmed, [
        zs.setName,
        zs.zoneName,
        biomeLabel,
        zs.focus,
        zs.bonus2pcLabel,
        zs.bonus3pcLabel,
        `act ${zs.actNumber}`,
        'zone set bonus 2pc 3pc',
      ]);
      if (score >= 38) {
        results.push({
          id: `zone_set:${zs.id}`,
          title: zs.setName,
          subtitle: `${zs.zoneName} · Act ${zs.actNumber} · 2pc: ${zs.bonus2pcLabel}`,
          category: 'Zone Sets',
          score: score + 8,
          onSelect: () => {
            onJumpToCatalog({ tab: 'zone_sets', zoneSetId: zs.id });
            onQueryChange('');
          },
        });
      }
    }

    // 6. Companions / Pets
    for (const pet of PET_CATALOG) {
      const score = fuzzyScoreFields(trimmed, [pet.name, pet.role, pet.petType, pet.element]);
      if (score >= 42) {
        results.push({
          id: `pet:${pet.id}`,
          title: pet.name,
          subtitle: `${pet.rarity} ${pet.role} Companion · T${pet.tier}`,
          category: 'Companions',
          score,
          onSelect: () => {
            onJumpToCatalog({ tab: 'pets', petId: pet.id });
            onQueryChange('');
          },
        });
      }
    }

    // 7. Bestiary / Bosses
    for (const enemy of Object.values(ENEMY_BESTIARY)) {
      const score = fuzzyScoreFields(trimmed, [enemy.name, enemy.category ?? '', enemy.lore ?? '']);
      if (score >= 42) {
        results.push({
          id: `enemy:${enemy.id}`,
          title: enemy.name,
          subtitle: `Bestiary · T${enemy.tier} Lv.${enemy.level} ${enemy.isBoss ? 'Boss' : enemy.category}`,
          category: 'Bestiary',
          score,
          onSelect: () => {
            onJumpToCatalog({ tab: 'bestiary', enemyId: enemy.id });
            onQueryChange('');
          },
        });
      }
    }

    // 8. Seasonal & Notable Armory Gear
    for (const item of EQUIPMENT_LOOT_POOL) {
      if (!item.isWorldEventGear && item.rarity !== 'Mythic' && item.rarity !== 'Legendary') {
        continue;
      }
      const score = fuzzyScoreFields(trimmed, [item.name, item.slot, item.lore ?? '']);
      if (score >= 48) {
        results.push({
          id: `gear:${item.templateId}`,
          title: item.name,
          subtitle: `${item.isWorldEventGear ? 'Seasonal Armory' : item.rarity} · ${item.slot}`,
          category: 'Armory',
          score: item.isWorldEventGear ? score + 14 : score - 4,
          onSelect: () => {
            onJumpToCatalog({ tab: 'weapons', templateId: item.templateId });
            onQueryChange('');
          },
        });
      }
    }

    return results.sort((a, b) => b.score - a.score).slice(0, 28);
  }, [query, onOpenArticle, onJumpToCatalog, onQueryChange]);

  const hitCategories = useMemo(() => {
    const counts = new Map<UniversalSearchHit['category'], number>();
    for (const hit of hits) {
      counts.set(hit.category, (counts.get(hit.category) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [hits]);

  const visibleHits = useMemo(() => {
    if (categoryFilter === 'all') return hits;
    const filtered = hits.filter((h) => h.category === categoryFilter);
    return filtered.length > 0 ? filtered : hits;
  }, [hits, categoryFilter]);

  const groupedHits = useMemo(() => {
    const map = new Map<UniversalSearchHit['category'], UniversalSearchHit[]>();
    for (const hit of visibleHits) {
      const list = map.get(hit.category) ?? [];
      list.push(hit);
      map.set(hit.category, list);
    }
    return Array.from(map.entries());
  }, [visibleHits]);

  return (
    <div className="relative min-w-0 max-w-full">
      <div className="relative flex items-center min-w-0">
        <Search className="w-4 h-4 text-[#8892A0] absolute left-3 pointer-events-none" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value);
            if (!e.target.value.trim()) setCategoryFilter('all');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onQueryChange('');
              setCategoryFilter('all');
            } else if (e.key === 'Enter' && visibleHits.length > 0) {
              e.preventDefault();
              visibleHits[0].onSelect();
              setCategoryFilter('all');
            }
          }}
          placeholder="Search all manuals, damage types, classes, skills, zone sets, pets, items, or bosses... (Press /)"
          aria-label="Universal Encyclopedia Fuzzy Search"
          className="w-full min-w-0 min-h-[38px] pl-9 pr-9 py-1.5 rounded-lg bg-[#0B0F17] border border-white/15 focus:border-sky-400/70 text-xs sm:text-sm text-[#F3F4F6] placeholder:text-[#64748B] outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              onQueryChange('');
              setCategoryFilter('all');
            }}
            aria-label="Clear Wiki Search"
            className="absolute right-2 w-6 h-6 rounded bg-white/5 hover:bg-white/15 text-[#9AA4B2] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Live Grouped Fuzzy Search Results */}
      {query.trim().length >= 2 && (
        <div className="mt-2 rounded-xl bg-[#0B0F17] border border-sky-400/30 p-2.5 max-h-[360px] overflow-y-auto space-y-2.5 shadow-2xl">
          {hitCategories.length > 1 && (
            <div className="flex flex-wrap items-center gap-1 pb-2 border-b border-white/10">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer transition-colors whitespace-nowrap ${
                  categoryFilter === 'all'
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 font-bold'
                    : 'bg-[#131926] border-white/10 text-[#9AA4B2] hover:text-white'
                }`}
              >
                All ({hits.length})
              </button>
              {hitCategories.map(([cat, count]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 font-bold'
                      : 'bg-[#131926] border-white/10 text-[#9AA4B2] hover:text-white'
                  }`}
                >
                  {cat} ({count})
                </button>
              ))}
            </div>
          )}

          {groupedHits.length === 0 ? (
            <p className="text-xs font-mono text-[#9AA4B2] py-2 text-center break-words">
              No entries matched “{query.trim()}”. Try searching Zone Sets, Arcane Vellum, Astral Loom, Horoscope, or a class.
            </p>
          ) : (
            groupedHits.map(([category, items]) => (
              <div key={category} className="space-y-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C] px-1">
                  {category} ({items.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {items.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() => {
                        hit.onSelect();
                        setCategoryFilter('all');
                      }}
                      className="rounded-lg bg-[#131926] hover:bg-[#1B253A] border border-white/8 hover:border-sky-400/45 px-2.5 py-1.5 text-left transition-colors cursor-pointer min-w-0"
                    >
                      <p className="text-xs font-semibold text-[#F6E2B3] truncate">{hit.title}</p>
                      <p className="text-[10.5px] font-mono text-[#9AA4B2] truncate">{hit.subtitle}</p>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

interface EncyclopediaManualDashboardProps {
  hero: HeroBuildState;
  activeChapterId: EncyclopediaChapterId;
  activeArticleId: string;
  onSelectChapter: (chapterId: EncyclopediaChapterId) => void;
  onSelectArticle: (articleId: string) => void;
  onJumpToCatalog: (target: {
    tab: EncyclopediaCatalogTabRef;
    classArchetype?: ArchetypeId;
    effectId?: string;
    enemyId?: string;
    templateId?: string;
    petId?: string;
  }) => void;
  onOpenTaweretGuide?: () => void;
}

export function EncyclopediaManualDashboard({
  hero,
  activeChapterId,
  activeArticleId,
  onSelectChapter,
  onSelectArticle,
  onJumpToCatalog,
  onOpenTaweretGuide,
}: EncyclopediaManualDashboardProps) {
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');
  const [showChecklist, setShowChecklist] = useState(false);

  const activeChapter =
    ENCYCLOPEDIA_MANUAL_CHAPTERS.find((c) => c.id === activeChapterId) ??
    ENCYCLOPEDIA_MANUAL_CHAPTERS[0];
  const activeArticle: EncyclopediaGlossaryEntry =
    ENCYCLOPEDIA_GLOSSARY_BY_ID[activeArticleId] ??
    ENCYCLOPEDIA_GLOSSARY_BY_ID[activeChapter.featuredArticleIds[0]] ??
    ENCYCLOPEDIA_GLOSSARY_ENTRIES[0];

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const e of ENCYCLOPEDIA_GLOSSARY_ENTRIES) {
      set.add(e.letter.toUpperCase());
    }
    return Array.from(set).sort();
  }, []);

  const azEntries = useMemo(() => {
    const base =
      selectedLetter === 'ALL'
        ? ENCYCLOPEDIA_GLOSSARY_ENTRIES.filter((e) => e.chapterId === activeChapter.id)
        : ENCYCLOPEDIA_GLOSSARY_ENTRIES.filter(
            (e) => e.letter.toUpperCase() === selectedLetter
          );
    return [...base].sort((a, b) => a.title.localeCompare(b.title));
  }, [selectedLetter, activeChapter.id]);

  const taweretProgress = useMemo(() => computeTaweretTutorialProgress(hero), [hero]);

  return (
    <div className="space-y-4 min-w-0 max-w-full overflow-x-hidden">
      {/* Compact Editorial Manual Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[260px_minmax(0,1fr)] gap-4 items-start min-w-0">
        {/* Left Rail: Chapters + Topic Index */}
        <div className="bg-[#121622] border border-white/10 rounded-xl p-3 space-y-4 min-w-0">
          <div className="space-y-1">
            <div className="flex items-center justify-between px-1.5 pb-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#8892A0]">
                Manual Chapters
              </span>
              <span className="text-[10px] font-mono text-[#64748B]">H / F1</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-1 gap-1">
              {ENCYCLOPEDIA_MANUAL_CHAPTERS.map((chap) => {
                const isSel = chap.id === activeChapter.id;
                return (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => {
                      setSelectedLetter('ALL');
                      onSelectChapter(chap.id);
                      if (chap.featuredArticleIds[0]) {
                        onSelectArticle(chap.featuredArticleIds[0]);
                      }
                    }}
                    className={`w-full px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer min-w-0 border ${
                      isSel
                        ? 'bg-[#1B2232] border-white/15 text-[#F6E2B3]'
                        : 'bg-transparent border-transparent text-[#9AA4B2] hover:bg-white/[0.04] hover:text-[#E2E8F0]'
                    }`}
                  >
                    <span
                      className="block text-[9.5px] font-mono uppercase tracking-wider truncate"
                      style={{ color: chap.accentHex }}
                    >
                      {chap.badgeText}
                    </span>
                    <span className="block text-xs font-semibold truncate">{chap.shortTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#8892A0]">
                Topics &amp; A–Z
              </span>
              <select
                value={selectedLetter}
                onChange={(e) => setSelectedLetter(e.target.value)}
                aria-label="Filter Glossary by Letter"
                className="bg-[#0B0F17] border border-white/12 rounded-md px-2 py-1 text-[10.5px] font-mono text-[#CBD5E1] outline-none cursor-pointer"
              >
                <option value="ALL">This Chapter ({ENCYCLOPEDIA_GLOSSARY_ENTRIES.filter((e) => e.chapterId === activeChapter.id).length})</option>
                {availableLetters.map((letter) => (
                  <option key={letter} value={letter}>
                    Letter {letter}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-0.5 max-h-[260px] overflow-y-auto pr-0.5">
              {azEntries.map((entry) => {
                const isSel = entry.id === activeArticle.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onSelectChapter(entry.chapterId);
                      onSelectArticle(entry.id);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer truncate ${
                      isSel
                        ? 'bg-sky-500/15 text-[#7DD3FC] font-semibold'
                        : 'text-[#B7C0CE] hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    {entry.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Reader: Clean Editorial Article View */}
        <div className="bg-[#131824] border border-white/12 rounded-xl p-4 sm:p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-white/10">
            <div className="min-w-0 space-y-1">
              <p className="text-[10.5px] font-mono uppercase tracking-wider text-[#8892A0]">
                <span style={{ color: activeChapter.accentHex }} className="font-semibold">
                  {activeChapter.shortTitle}
                </span>{' '}
                · {activeArticle.category} · {activeArticle.shortTag}
              </p>
              <h3 className="text-lg sm:text-xl font-display font-bold text-[#F6E2B3] leading-snug break-words">
                {activeArticle.title}
              </h3>
            </div>

            {activeArticle.deepLink && (
              <button
                type="button"
                onClick={() =>
                  onJumpToCatalog({
                    tab: activeArticle.deepLink!.tab,
                    classArchetype: activeArticle.deepLink!.classArchetype,
                    effectId: activeArticle.deepLink!.effectId,
                  })
                }
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#D4A24C] hover:bg-[#E0B15E] text-[#090D16] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>{activeArticle.deepLink.label}</span>
              </button>
            )}
          </div>

          <p className="text-sm text-[#E2E8F0] leading-relaxed break-words">
            {activeArticle.summary}
          </p>

          {activeArticle.formulaLine && (
            <div className="rounded-lg bg-[#0B0F17] border border-white/10 px-3.5 py-2.5 space-y-0.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C]">
                Rule / Formula
              </p>
              <p className="text-xs font-mono text-[#FDE68A] leading-relaxed break-words">
                {activeArticle.formulaLine}
              </p>
            </div>
          )}

          <ul className="divide-y divide-white/[0.06] text-xs sm:text-[13px] text-[#CBD5E1]">
            {activeArticle.bullets.map((b, i) => (
              <li key={i} className="py-2.5 first:pt-1 last:pb-1 leading-relaxed break-words">
                {b}
              </li>
            ))}
          </ul>

          {activeChapter.keyTakeaways.length > 0 && (
            <div className="pt-3 border-t border-white/10 space-y-1.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#8892A0]">
                {activeChapter.shortTitle} Key Takeaways
              </p>
              <ul className="space-y-1 text-xs text-[#9AA4B2]">
                {activeChapter.keyTakeaways.map((point, idx) => (
                  <li key={idx} className="leading-relaxed break-words">
                    • {point}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {activeArticle.relatedIds.length > 0 && (
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#8892A0]">
                Related:
              </span>
              {activeArticle.relatedIds.map((relId) => {
                const rel = ENCYCLOPEDIA_GLOSSARY_BY_ID[relId];
                if (!rel) return null;
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => {
                      onSelectChapter(rel.chapterId);
                      onSelectArticle(rel.id);
                    }}
                    className="text-xs font-medium text-[#7DD3FC] hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <BookOpen className="w-3 h-3 shrink-0" />
                    <span>{rel.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Taweret Tutorial Checklist Strip */}
      <div className="bg-[#121622] border border-white/10 rounded-xl px-4 py-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs font-semibold text-[#F6E2B3]">
              Taweret’s Onboarding Checklist
            </span>
            <span className="text-[11px] font-mono tabular-nums text-teal-300">
              {taweretProgress.completedCount}/{taweretProgress.totalSteps} Complete
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenTaweretGuide && (
              <button
                type="button"
                onClick={onOpenTaweretGuide}
                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/40 text-[11px] font-semibold text-teal-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>Interactive Guide</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowChecklist((v) => !v)}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#0B0F17] border border-white/12 text-[11px] font-medium text-[#CBD5E1] hover:text-white cursor-pointer"
            >
              {showChecklist ? 'Hide Steps' : 'Show Steps'}
            </button>
          </div>
        </div>

        {showChecklist && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-white/10">
            {TAWERET_TUTORIAL_PHASES.map((phase) => {
              const done = taweretProgress.phaseDone[phase.id];
              return (
                <div key={phase.id} className="space-y-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#F6E2B3] break-words">{phase.title}</p>
                    {done && (
                      <span className="text-[10px] font-mono text-emerald-300 shrink-0">Done</span>
                    )}
                  </div>
                  <ul className="space-y-1.5">
                    {phase.steps.map((step) => {
                      const stepDone = taweretProgress.steps[step.id];
                      return (
                        <li key={step.id} className="flex items-start gap-1.5 text-[11px] leading-snug">
                          {stepDone ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-[#64748B] shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                const art = ENCYCLOPEDIA_GLOSSARY_BY_ID[step.encyclopediaArticleId];
                                if (art) {
                                  onSelectChapter(art.chapterId);
                                  onSelectArticle(art.id);
                                }
                              }}
                              className={`text-left hover:underline cursor-pointer break-words ${
                                stepDone ? 'text-emerald-200/90' : 'text-[#DCE3EE]'
                              }`}
                            >
                              {step.title}
                            </button>
                            <p className="text-[10px] text-[#8892A0] break-words">{step.coachTip}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
