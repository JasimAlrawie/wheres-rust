export interface AppEntry {
  id: string;
  name: string;
  repoUrl: string;
  homepageUrl?: string;
  description: string;
  originalProgram: string;
  originalAliases: string[];
  originalLanguage: string;
  rustNote: string;
  category: string;
  tags: string[];
  license: string;
  platforms: string[];
  installCommand?: string;
  icon?: string;
  fallbackIcon?: string;
  highlights: string[];
}

export type SortMode = 'recent' | 'name' | 'original' | 'stars';

export interface SearchResult {
  entry: AppEntry;
  matchedOriginal: boolean;
  matchedField: 'original' | 'name' | 'tags' | 'description' | 'category';
  score: number;
}
