<script lang="ts">
  import AppCard from './lib/components/AppCard.svelte';
  import AppDetailModal from './lib/components/AppDetailModal.svelte';
  import CategorySelect from './lib/components/CategorySelect.svelte';
  import FavoritesMenu from './lib/components/FavoritesMenu.svelte';
  import Icon from './lib/components/Icon.svelte';
  import { FAVORITES_STORAGE_KEY, loadFavorites, saveFavorites } from './lib/favorites';
  import {
    APPS,
    CATEGORY_OPTIONS,
    PLATFORMS,
    matchesOriginalProgram,
    searchAndFilterApps,
  } from './lib/search';
  import { fetchMissingStars, getInitialStars, parseGithubRepo } from './lib/stars';
  import type { AppEntry, SortMode } from './lib/types';

  const PAGE_SIZE = 30;

  interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  }

  let searchQuery = $state('');
  let selectedCategory = $state('All');
  let selectedPlatform = $state('All');
  let sortMode = $state<SortMode>('recent');
  let selectedApp = $state<AppEntry | null>(null);
  let favoritesMenuOpen = $state(false);
  let onlyFavorites = $state(false);
  let favoriteIds = $state<string[]>([]);
  let currentPage = $state(1);
  let storedScheme = $state<'light' | 'dark' | null>(null);
  let systemDark = $state(true);
  let isOffline = $state(false);
  let installPrompt = $state<BeforeInstallPromptEvent | null>(null);
  let repoStars = $state<Record<string, number>>({});
  let searchInputEl: HTMLInputElement | undefined = $state();

  const favoriteSet = $derived(new Set(favoriteIds));
  const favoriteApps = $derived(APPS.filter((app) => favoriteSet.has(app.id)));

  function toggleFavorite(id: string) {
    const next = favoriteSet.has(id)
      ? favoriteIds.filter((favId) => favId !== id)
      : [id, ...favoriteIds];
    favoriteIds = next;
    saveFavorites(next);
  }

  function clearFavorites() {
    favoriteIds = [];
    saveFavorites([]);
    onlyFavorites = false;
  }

  function getAppStars(repoUrl: string): number | null {
    const slug = parseGithubRepo(repoUrl);
    if (!slug) return null;
    const value = repoStars[slug];
    return typeof value === 'number' ? value : null;
  }

  const darkMode = $derived(storedScheme ? storedScheme === 'dark' : systemDark);

  function readStoredScheme(): 'light' | 'dark' | null {
    try {
      const value = localStorage.getItem('color-scheme');
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  function applyColorScheme(override: 'light' | 'dark' | null, isDark: boolean) {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (meta) {
      meta.content = override ?? 'light dark';
    }
    document.documentElement.classList.toggle('dark', isDark);
  }

  function toggleColorScheme() {
    const nextScheme: 'light' | 'dark' = darkMode ? 'light' : 'dark';
    const systemScheme: 'light' | 'dark' = systemDark ? 'dark' : 'light';

    if (nextScheme === systemScheme) {
      storedScheme = null;
      try {
        localStorage.removeItem('color-scheme');
      } catch {
        // Ignore storage restrictions
      }
    } else {
      storedScheme = nextScheme;
      try {
        localStorage.setItem('color-scheme', nextScheme);
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  $effect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    systemDark = media.matches;
    storedScheme = readStoredScheme();

    const handleMediaChange = (event: MediaQueryListEvent) => {
      systemDark = event.matches;
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'color-scheme') {
        storedScheme = readStoredScheme();
      }
    };

    media.addEventListener('change', handleMediaChange);
    window.addEventListener('storage', handleStorage);

    return () => {
      media.removeEventListener('change', handleMediaChange);
      window.removeEventListener('storage', handleStorage);
    };
  });

  $effect(() => {
    applyColorScheme(storedScheme, darkMode);
  });

  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      installPrompt = null;
    }
  }

  $effect(() => {
    isOffline = !navigator.onLine;

    const handleOnline = () => {
      isOffline = false;
    };
    const handleOffline = () => {
      isOffline = true;
    };
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      installPrompt = event as BeforeInstallPromptEvent;
    };
    const handleAppInstalled = () => {
      installPrompt = null;
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  });

  $effect(() => {
    const repoUrls = APPS.map((app) => app.repoUrl);
    repoStars = getInitialStars(repoUrls);

    const controller = new AbortController();
    fetchMissingStars(
      repoUrls,
      (slug, count) => {
        repoStars = { ...repoStars, [slug]: count };
      },
      controller.signal,
    );

    return () => {
      controller.abort();
    };
  });

  $effect(() => {
    favoriteIds = loadFavorites();

    const handleFavoritesStorage = (event: StorageEvent) => {
      if (event.key === FAVORITES_STORAGE_KEY) {
        favoriteIds = loadFavorites();
      }
    };

    window.addEventListener('storage', handleFavoritesStorage);
    return () => {
      window.removeEventListener('storage', handleFavoritesStorage);
    };
  });

  const filteredResults = $derived(
    searchAndFilterApps({
      query: searchQuery,
      category: selectedCategory,
      platform: selectedPlatform,
      sortMode,
      stars: repoStars,
    })
  );

  const results = $derived(
    onlyFavorites
      ? filteredResults.filter(({ entry }) => favoriteSet.has(entry.id))
      : filteredResults
  );

  const totalPages = $derived(Math.max(1, Math.ceil(results.length / PAGE_SIZE)));
  const safePage = $derived(Math.min(Math.max(1, currentPage), totalPages));
  const pageStart = $derived((safePage - 1) * PAGE_SIZE);
  const pageEnd = $derived(Math.min(pageStart + PAGE_SIZE, results.length));
  const paginatedResults = $derived(results.slice(pageStart, pageEnd));

  $effect(() => {
    void searchQuery;
    void selectedCategory;
    void selectedPlatform;
    void onlyFavorites;
    void sortMode;
    currentPage = 1;
  });

  function goToPage(page: number) {
    const next = Math.min(Math.max(1, page), totalPages);
    if (next === safePage) return;
    currentPage = next;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const pageNumbers = $derived.by(() => {
    const pages: Array<number | 'ellipsis'> = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }

    pages.push(1);
    if (safePage > 3) pages.push('ellipsis');

    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);

    if (safePage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  });

  // Lookup across apps.json to show which Rust app matches an original program query
  const originalLookupMatches = $derived.by(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return APPS.filter((app) => matchesOriginalProgram(app, q));
  });

  const primaryLookup = $derived(originalLookupMatches[0] ?? null);

  const hasActiveFilters = $derived(
    searchQuery.trim().length > 0 ||
      selectedCategory !== 'All' ||
      selectedPlatform !== 'All' ||
      onlyFavorites
  );

  function resetFilters() {
    searchQuery = '';
    selectedCategory = 'All';
    selectedPlatform = 'All';
    onlyFavorites = false;
    sortMode = 'recent';
    currentPage = 1;
  }

  function handleGlobalKeydown(event: KeyboardEvent) {
    if (
      event.key === '/' &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA' &&
      !selectedApp &&
      !favoritesMenuOpen
    ) {
      event.preventDefault();
      searchInputEl?.focus();
    }
  }
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<div class="min-h-screen flex flex-col">
  <!-- Top Navbar -->
  <header
    class="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85"
  >
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
      <div class="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
        <img
          src={`${import.meta.env.BASE_URL}favicon.svg`}
          alt="Where's Rust logo"
          class="h-9 w-9 shrink-0 rounded-xl shadow-sm sm:h-10 sm:w-10"
        />
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 sm:gap-2">
            <h1 class="truncate text-base font-bold tracking-tight text-zinc-900 sm:text-lg dark:text-zinc-50">
              Where's Rust
            </h1>
            <span
              class="shrink-0 whitespace-nowrap rounded-full border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 text-[11px] font-semibold text-orange-600 dark:text-orange-400"
            >
              {APPS.length} Apps
            </span>
          </div>
          <p class="hidden truncate text-xs text-zinc-500 sm:block dark:text-zinc-400">
            Open-source Rust alternatives &amp; app directory
          </p>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {#if installPrompt}
          <button
            type="button"
            onclick={installApp}
            class="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 text-xs font-semibold text-white transition hover:bg-zinc-800 sm:h-10 sm:w-auto sm:px-3 dark:bg-orange-500 dark:text-zinc-950 dark:hover:bg-orange-400"
            aria-label="Install Where's Rust app"
            title="Install app"
          >
            <Icon name="install_desktop" class="text-[18px]" />
            <span class="hidden sm:inline">Install</span>
          </button>
        {/if}

        <button
          type="button"
          onclick={() => (favoritesMenuOpen = true)}
          class="relative inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition sm:h-10 sm:w-auto sm:px-3 {favoriteIds.length > 0
            ? 'border-rose-500/35 bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25'
            : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-rose-500/35 hover:bg-rose-500/10 hover:text-rose-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-rose-500/35 dark:hover:bg-rose-500/15 dark:hover:text-rose-300'}"
          aria-label="Open favorites menu ({favoriteIds.length} saved)"
          title="Favorites"
        >
          <Icon name="favorite" filled={favoriteIds.length > 0} class="text-[18px] text-rose-500" />
          <span class="hidden sm:inline">Favorites</span>
          {#if favoriteIds.length > 0}
            <span
              class="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white max-sm:absolute max-sm:-top-1 max-sm:-right-1"
            >
              {favoriteIds.length}
            </span>
          {/if}
        </button>

        <a
          href="https://github.com/JasimAlrawie/wheres-rust"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-700 transition hover:border-orange-500/40 hover:bg-orange-500/10 hover:text-orange-700 sm:h-10 sm:w-auto sm:px-3 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-orange-500/40 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
          aria-label="Star Where's Rust on GitHub"
          title="Star on GitHub"
        >
          <Icon name="star" filled class="text-[18px] text-amber-500" />
          <span class="hidden sm:inline">Star on GitHub</span>
        </a>

        <button
          type="button"
          onclick={toggleColorScheme}
          class="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 transition hover:bg-zinc-100 sm:h-10 sm:w-10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          title={darkMode ? 'Light mode' : 'Dark mode'}
        >
          <Icon name={darkMode ? 'light_mode' : 'dark_mode'} class="text-[20px]" />
        </button>
      </div>
    </div>
  </header>

  <main class="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
    {#if isOffline}
      <div
        role="status"
        aria-live="polite"
        class="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/12 px-4 py-3 text-xs text-amber-900 sm:text-sm dark:text-amber-100"
      >
        <div class="flex items-center gap-2.5">
          <Icon name="wifi_off" class="shrink-0 text-[20px] text-amber-600 dark:text-amber-400" />
          <span class="font-semibold">You are offline right now</span>
        </div>
        <span class="hidden text-xs opacity-80 sm:inline">
          Cached app directory available
        </span>
      </div>
    {/if}

    <!-- Hero Search & Original Program Lookup -->
    <section aria-label="Search open-source Rust apps" class="flex flex-col gap-3">
      <!-- Search Input (Left) + Category Dropdown (Right) -->
      <div class="flex flex-col gap-3 md:flex-row md:items-center">
        <search class="relative block min-w-0 flex-1">
          <Icon
            name="search"
            class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[22px] text-zinc-400"
          />
          <input
            bind:this={searchInputEl}
            bind:value={searchQuery}
            type="search"
            placeholder="Search original program, Rust app, tag, or description..."
            aria-label="Search original program or open-source app"
            class="h-12 w-full rounded-2xl border border-zinc-200 bg-white pr-11 pl-12 text-sm text-zinc-900 placeholder-zinc-400 shadow-xs transition hover:border-zinc-300 focus:border-orange-500 focus:ring-3 focus:ring-orange-500/15 focus:outline-none sm:text-base dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500 dark:hover:border-zinc-700 dark:focus:border-orange-500"
          />
          {#if searchQuery}
            <button
              type="button"
              onclick={() => (searchQuery = '')}
              class="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              aria-label="Clear search"
            >
              <Icon name="close" class="text-[18px]" />
            </button>
          {:else}
            <kbd
              aria-hidden="true"
              class="pointer-events-none absolute top-1/2 right-3.5 hidden -translate-y-1/2 rounded-md border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-400 sm:inline-block dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-500"
            >
              /
            </kbd>
          {/if}
        </search>

        <div class="shrink-0">
          <CategorySelect options={CATEGORY_OPTIONS} bind:value={selectedCategory} />
        </div>
      </div>

      <!-- Instant Original Program Lookup Banner -->
      {#if searchQuery.trim().length > 0}
        {#if primaryLookup}
          <div
            class="flex flex-col justify-between gap-3 rounded-2xl border border-orange-500/30 bg-orange-500/10 p-3.5 sm:flex-row sm:items-center sm:p-4"
          >
            <div class="flex items-start gap-3">
              <Icon
                name="check_circle"
                filled
                class="mt-0.5 shrink-0 text-[22px] text-orange-600 dark:text-orange-400"
              />
              <div class="text-xs sm:text-sm">
                <p class="font-semibold text-zinc-900 dark:text-zinc-100">
                  <span>{primaryLookup.originalProgram}</span>
                  <span class="mx-1.5 text-zinc-400">→</span>
                  <span class="text-orange-700 dark:text-orange-300">
                    Rust alternative: {primaryLookup.name}
                  </span>
                </p>
                <p class="mt-0.5 text-xs text-zinc-600 dark:text-zinc-300">
                  {primaryLookup.rustNote}
                  {#if originalLookupMatches.length > 1}
                    <span class="ml-1 font-medium">
                      (+{originalLookupMatches.length - 1} more matching program)
                    </span>
                  {/if}
                </p>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onclick={() => (selectedApp = primaryLookup)}
                class="inline-flex min-h-9 items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <Icon name="info" class="text-[16px]" />
                <span>Details</span>
              </button>
              <a
                href={primaryLookup.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-9 items-center gap-1 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-orange-500 dark:text-zinc-950 dark:hover:bg-orange-400"
              >
                <span>Repo</span>
                <Icon name="open_in_new" class="text-[15px]" />
              </a>
            </div>
          </div>
        {:else if results.length === 0}
          <div
            class="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs text-zinc-600 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300"
          >
            <Icon name="search_off" class="shrink-0 text-[20px] text-zinc-400" />
            <span>
              No Rust version or app matching <strong>"{searchQuery.trim()}"</strong> was found in
              <code class="font-mono">apps.json</code>.
            </span>
          </div>
        {/if}
      {/if}
    </section>

    <!-- OS Chips & Sort Bar -->
    <section class="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <!-- OS Filter Chips -->
      <div class="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
        <Icon name="devices" class="mr-0.5 shrink-0 text-[18px] text-zinc-400" />
        {#each PLATFORMS as platform}
          <button
            type="button"
            onclick={() => (selectedPlatform = platform)}
            class="inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-xs font-medium transition {selectedPlatform === platform
              ? 'border-orange-500/60 bg-orange-500/15 text-orange-700 dark:text-orange-300'
              : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:bg-zinc-800'}"
          >
            {platform === 'All' ? 'All OS' : platform}
          </button>
        {/each}

        <div class="mx-1 h-4 w-px shrink-0 bg-zinc-200 dark:bg-zinc-800" aria-hidden="true"></div>

        <button
          type="button"
          onclick={() => (onlyFavorites = !onlyFavorites)}
          aria-pressed={onlyFavorites}
          class="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-medium transition {onlyFavorites
            ? 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300'
            : 'border-zinc-200 bg-white text-zinc-600 hover:border-rose-500/35 hover:bg-rose-500/10 hover:text-rose-600 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:border-rose-500/35 dark:hover:bg-rose-500/15 dark:hover:text-rose-300'}"
        >
          <Icon name="favorite" filled={onlyFavorites} class="text-[14px] text-rose-500" />
          <span>Favorites</span>
          {#if favoriteIds.length > 0}
            <span class="tabular-nums opacity-80">({favoriteIds.length})</span>
          {/if}
        </button>

        {#if hasActiveFilters}
          <button
            type="button"
            onclick={resetFilters}
            class="ml-auto inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-zinc-300 px-3 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 lg:ml-1 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Icon name="restart_alt" class="text-[15px]" />
            <span>Reset</span>
          </button>
        {/if}
      </div>

      <div class="flex shrink-0 items-center justify-between gap-3 lg:justify-end">
        <span class="text-xs text-zinc-500 dark:text-zinc-400">
          {#if totalPages > 1}
            Showing <strong class="text-zinc-900 dark:text-zinc-100">{pageStart + 1}–{pageEnd}</strong> of {results.length}
          {:else}
            Showing <strong class="text-zinc-900 dark:text-zinc-100">{results.length}</strong> of {APPS.length}
          {/if}
        </span>

        <div class="flex items-center gap-1.5">
          <Icon name="sort" class="text-[18px] text-zinc-400" />
          <select
            bind:value={sortMode}
            aria-label="Sort apps"
            class="min-h-9 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 focus:border-orange-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="recent">Sort: Recently Added</option>
            <option value="stars">Sort: Most Stars</option>
            <option value="name">Sort: App Name (A–Z)</option>
            <option value="original">Sort: Original Program (A–Z)</option>
          </select>
        </div>
      </div>
    </section>

    <!-- Cards Gallery Grid -->
    {#if results.length > 0}
      <section
        aria-label="Open-source apps gallery"
        class="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 sm:gap-5"
      >
        {#each paginatedResults as { entry, matchedOriginal } (entry.id)}
          <AppCard
            app={entry}
            stars={getAppStars(entry.repoUrl)}
            isFavorite={favoriteSet.has(entry.id)}
            {matchedOriginal}
            onSelect={(app) => (selectedApp = app)}
            onToggleFavorite={toggleFavorite}
          />
        {/each}
      </section>

      {#if totalPages > 1}
        <nav
          aria-label="Pagination"
          class="mt-8 flex flex-wrap items-center justify-center gap-1.5"
        >
          <button
            type="button"
            disabled={safePage === 1}
            onclick={() => goToPage(safePage - 1)}
            class="inline-flex h-10 items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            aria-label="Previous page"
          >
            <Icon name="chevron_left" class="text-[18px]" />
            <span class="hidden sm:inline">Previous</span>
          </button>

          {#each pageNumbers as item, idx (item === 'ellipsis' ? `ellipsis-${idx}` : item)}
            {#if item === 'ellipsis'}
              <span class="px-1.5 text-xs text-zinc-400" aria-hidden="true">…</span>
            {:else}
              <button
                type="button"
                onclick={() => goToPage(item)}
                aria-current={item === safePage ? 'page' : undefined}
                aria-label="Page {item}"
                class="inline-flex h-10 min-w-10 items-center justify-center rounded-xl border px-3 text-xs font-semibold tabular-nums transition {item === safePage
                  ? 'border-orange-500/60 bg-orange-500 text-zinc-950 shadow-xs'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'}"
              >
                {item}
              </button>
            {/if}
          {/each}

          <button
            type="button"
            disabled={safePage === totalPages}
            onclick={() => goToPage(safePage + 1)}
            class="inline-flex h-10 items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            aria-label="Next page"
          >
            <span class="hidden sm:inline">Next</span>
            <Icon name="chevron_right" class="text-[18px]" />
          </button>
        </nav>
      {/if}
    {:else}
      <section
        class="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-300 bg-white/50 px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/30"
      >
        <div
          class="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800"
        >
          <Icon name={onlyFavorites && favoriteIds.length === 0 ? 'favorite' : 'folder_off'} class="text-[28px]" />
        </div>
        <h3 class="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
          {onlyFavorites && favoriteIds.length === 0
            ? 'No favorites saved yet'
            : 'No matching open-source apps found'}
        </h3>
        <p class="mt-1 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
          {onlyFavorites && favoriteIds.length === 0
            ? 'Tap the heart icon on any app card to build your favorites list.'
            : 'Try clearing your search query or switching category, OS, and favorites filters.'}
        </p>
        <button
          type="button"
          onclick={resetFilters}
          class="mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-orange-500 dark:text-zinc-950 dark:hover:bg-orange-400"
        >
          <Icon name="restart_alt" class="text-[17px]" />
          <span>Reset all filters</span>
        </button>
      </section>
    {/if}
  </main>
</div>

<FavoritesMenu
  open={favoritesMenuOpen}
  apps={favoriteApps}
  onClose={() => (favoritesMenuOpen = false)}
  onSelectApp={(app) => {
    favoritesMenuOpen = false;
    selectedApp = app;
  }}
  onRemove={toggleFavorite}
  onClearAll={clearFavorites}
  onFilterFavorites={() => {
    onlyFavorites = true;
    favoritesMenuOpen = false;
    currentPage = 1;
  }}
/>

<AppDetailModal
  app={selectedApp}
  isFavorite={selectedApp ? favoriteSet.has(selectedApp.id) : false}
  onClose={() => (selectedApp = null)}
  onToggleFavorite={toggleFavorite}
/>
