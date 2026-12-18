const CACHE_KEY = 'gh-stars:v1';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours for exact GitHub counts
const FALLBACK_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour for shields.io fallback counts

interface CachedStarEntry {
  count: number;
  ts: number;
  approx?: boolean;
}

type StarCache = Record<string, CachedStarEntry>;

const RESERVED_GITHUB_PATHS = new Set([
  'apps',
  'explore',
  'features',
  'marketplace',
  'orgs',
  'settings',
  'sponsors',
  'topics',
]);

let rateLimited = false;

export function parseGithubRepo(repoUrl: string): string | null {
  const trimmed = repoUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') {
      return null;
    }

    const [owner, rawRepo] = parsed.pathname.split('/').filter(Boolean);
    if (!owner || !rawRepo || RESERVED_GITHUB_PATHS.has(owner.toLowerCase())) {
      return null;
    }

    const repo = rawRepo.replace(/\.git$/i, '');
    if (!repo) return null;

    return `${owner}/${repo}`;
  } catch {
    return null;
  }
}

export function formatStarCount(count: number): string {
  if (count < 1000) {
    return String(count);
  }
  if (count < 100_000) {
    const value = count / 1000;
    return `${value.toFixed(1).replace(/\.0$/, '')}k`;
  }
  if (count < 1_000_000) {
    return `${Math.round(count / 1000)}k`;
  }
  const value = count / 1_000_000;
  return `${value.toFixed(1).replace(/\.0$/, '')}M`;
}

function readCache(): StarCache {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as StarCache) : {};
  } catch {
    return {};
  }
}

function writeCache(cache: StarCache): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function getInitialStars(repoUrls: string[]): Record<string, number> {
  const cache = readCache();
  const result: Record<string, number> = {};

  for (const url of repoUrls) {
    const slug = parseGithubRepo(url);
    if (!slug) continue;
    const entry = cache[slug];
    if (entry && typeof entry.count === 'number') {
      result[slug] = entry.count;
    }
  }

  return result;
}

function parseApproximateStars(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase().replace(/,/g, '');
  const match = cleaned.match(/^(\d+(?:\.\d+)?)([km]?)$/);
  if (!match) return null;

  const num = Number.parseFloat(match[1]);
  if (!Number.isFinite(num)) return null;

  const suffix = match[2];
  if (suffix === 'k') return Math.round(num * 1000);
  if (suffix === 'm') return Math.round(num * 1_000_000);
  return Math.round(num);
}

async function fetchFromShields(
  slug: string,
  signal?: AbortSignal,
): Promise<number | null> {
  try {
    const res = await fetch(`https://img.shields.io/github/stars/${slug}.json`, {
      signal,
    });
    if (!res.ok) return null;

    const data = (await res.json()) as { value?: unknown; message?: unknown };
    const text = typeof data.value === 'string'
      ? data.value
      : typeof data.message === 'string'
        ? data.message
        : '';

    return parseApproximateStars(text);
  } catch {
    return null;
  }
}

export async function fetchMissingStars(
  repoUrls: string[],
  onUpdate: (slug: string, count: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  const cache = readCache();
  const now = Date.now();
  const slugsToFetch: string[] = [];
  const seen = new Set<string>();

  for (const url of repoUrls) {
    const slug = parseGithubRepo(url);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);

    const entry = cache[slug];
    const ttl = entry?.approx ? FALLBACK_CACHE_TTL_MS : CACHE_TTL_MS;
    if (entry && typeof entry.count === 'number' && now - entry.ts < ttl) {
      continue;
    }
    slugsToFetch.push(slug);
  }

  if (slugsToFetch.length === 0) return;

  const concurrency = 4;
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < slugsToFetch.length) {
      if (signal?.aborted) return;
      const slug = slugsToFetch[nextIndex++];
      if (!slug) return;

      let count: number | null = null;
      let approx = false;

      if (!rateLimited) {
        try {
          const res = await fetch(`https://api.github.com/repos/${slug}`, {
            headers: { Accept: 'application/vnd.github+json' },
            signal,
          });

          if (res.status === 403 || res.status === 429) {
            rateLimited = true;
          } else if (res.ok) {
            const data = (await res.json()) as { stargazers_count?: unknown };
            if (typeof data.stargazers_count === 'number') {
              count = data.stargazers_count;
            }
          }
        } catch {
          if (signal?.aborted) return;
        }
      }

      if (count === null && !signal?.aborted) {
        count = await fetchFromShields(slug, signal);
        approx = count !== null;
      }

      if (count !== null && !signal?.aborted) {
        cache[slug] = { count, ts: Date.now(), ...(approx ? { approx: true } : {}) };
        writeCache(cache);
        onUpdate(slug, count);
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, slugsToFetch.length) }, () => worker()),
  );
}
