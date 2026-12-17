import appsRaw from '../data/apps.json';
import type { AppEntry, SearchResult, SortMode } from './types';

export const APPS: AppEntry[] = appsRaw as AppEntry[];

export const CATEGORIES: string[] = [
  'All',
  ...Array.from(new Set(APPS.map((app) => app.category))),
];

export const QUICK_ORIGINAL_LOOKUPS: string[] = [
  'capcut',
  'explorer.exe',
  'photoshop',
  'premiere pro',
  'lightroom',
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
  sortMode: SortMode;
}): SearchResult[] {
  const q = normalize(options.query);

  const filtered = APPS.filter((entry) => {
    if (options.category !== 'All' && entry.category !== options.category) {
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
      case 'name':
        return a.entry.name.localeCompare(b.entry.name);
      case 'original':
        return a.entry.originalProgram.localeCompare(b.entry.originalProgram);
      case 'featured':
      default:
        return 0;
    }
  });

  return results;
}
