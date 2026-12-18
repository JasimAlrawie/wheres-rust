import appsRaw from '../data/apps.json';
import { parseGithubRepo } from './stars';
import type { AppEntry, SearchResult, SortMode } from './types';

export const APPS: AppEntry[] = (appsRaw as AppEntry[]).toReversed();

const CATEGORY_ORDER = [
  'Databases & Dev Tools',
  'Office & Productivity',
  'CAD & 3D',
  'Video & Media',
  'Photo & Design',
  'System & Desktop',
  'Editors & IDEs',
  'Communication',
  'Games & Engines',
];

const CATEGORY_ICONS: Record<string, string> = {
  All: 'apps',
  'Databases & Dev Tools': 'database',
  'Office & Productivity': 'work',
  'CAD & 3D': 'view_in_ar',
  'Video & Media': 'movie',
  'Photo & Design': 'palette',
  'System & Desktop': 'desktop_windows',
  'Editors & IDEs': 'code',
  Communication: 'chat',
  'Games & Engines': 'sports_esports',
};

export const CATEGORIES: string[] = [
  'All',
  ...Array.from(new Set(APPS.map((app) => app.category))).sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a);
    const ib = CATEGORY_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  }),
];

export interface CategoryOption {
  value: string;
  label: string;
  icon: string;
  count: number;
}

export const CATEGORY_OPTIONS: CategoryOption[] = CATEGORIES.map((category) => ({
  value: category,
  label: category === 'All' ? 'All Categories' : category,
  icon: CATEGORY_ICONS[category] ?? 'category',
  count:
    category === 'All'
      ? APPS.length
      : APPS.filter((app) => app.category === category).length,
}));

const PLATFORM_ORDER = ['Windows', 'macOS', 'Linux', 'Android', 'iOS', 'Web'];

export const PLATFORMS: string[] = [
  'All',
  ...Array.from(new Set(APPS.flatMap((app) => app.platforms))).sort((a, b) => {
    const ia = PLATFORM_ORDER.indexOf(a);
    const ib = PLATFORM_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  }),
];

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

export function matchesOriginalProgram(entry: AppEntry, query: string): boolean {
  const q = normalize(query);
  if (!q) return false;
  if (normalize(entry.originalProgram).includes(q)) return true;
  return entry.originalAliases.some((alias) => normalize(alias).includes(q));
}

export function isExactOriginalMatch(entry: AppEntry, query: string): boolean {
  const q = normalize(query);
  if (!q) return false;
  if (normalize(entry.originalProgram) === q) return true;
  return entry.originalAliases.some((alias) => normalize(alias) === q);
}

export function searchAndFilterApps(options: {
  query: string;
  category: string;
  platform: string;
  sortMode: SortMode;
  stars?: Record<string, number>;
}): SearchResult[] {
  const q = normalize(options.query);

  const filtered = APPS.filter((entry) => {
    if (options.category !== 'All' && entry.category !== options.category) {
      return false;
    }
    if (options.platform !== 'All' && !entry.platforms.includes(options.platform)) {
      return false;
    }
    return true;
  });

  const results: SearchResult[] = [];

  for (const entry of filtered) {
    if (!q) {
      results.push({
        entry,
        matchedOriginal: false,
        matchedField: 'name',
        score: 0,
      });
      continue;
    }

    const exactOriginal = isExactOriginalMatch(entry, q);
    const partialOriginal = matchesOriginalProgram(entry, q);
    const nameMatch = normalize(entry.name).includes(q);
    const tagMatch = entry.tags.some((t) => normalize(t).includes(q));
    const categoryMatch = normalize(entry.category).includes(q);
    const descMatch =
      normalize(entry.description).includes(q) ||
      normalize(entry.rustNote).includes(q);

    if (!partialOriginal && !nameMatch && !tagMatch && !categoryMatch && !descMatch) {
      continue;
    }

    let score = 10;
    let matchedField: SearchResult['matchedField'] = 'description';

    if (exactOriginal) {
      score = 100;
      matchedField = 'original';
    } else if (normalize(entry.name) === q) {
      score = 95;
      matchedField = 'name';
    } else if (partialOriginal) {
      score = 80;
      matchedField = 'original';
    } else if (nameMatch) {
      score = 70;
      matchedField = 'name';
    } else if (tagMatch) {
      score = 50;
      matchedField = 'tags';
    } else if (categoryMatch) {
      score = 35;
      matchedField = 'category';
    }

    results.push({
      entry,
      matchedOriginal: partialOriginal,
      matchedField,
      score,
    });
  }

  results.sort((a, b) => {
    if (q && b.score !== a.score) {
      return b.score - a.score;
    }

    switch (options.sortMode) {
      case 'stars': {
        const starMap = options.stars ?? {};
        const slugA = parseGithubRepo(a.entry.repoUrl);
        const slugB = parseGithubRepo(b.entry.repoUrl);
        const countA = slugA && typeof starMap[slugA] === 'number' ? starMap[slugA] : -1;
        const countB = slugB && typeof starMap[slugB] === 'number' ? starMap[slugB] : -1;
        if (countB !== countA) {
          return countB - countA;
        }
        return a.entry.name.localeCompare(b.entry.name);
      }
      case 'name':
        return a.entry.name.localeCompare(b.entry.name);
      case 'original':
        return a.entry.originalProgram.localeCompare(b.entry.originalProgram);
      case 'recent':
      default:
        return 0;
    }
  });

  return results;
}
