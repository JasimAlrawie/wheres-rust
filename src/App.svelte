<script lang="ts">
  import AppCard from './lib/components/AppCard.svelte';
  import AppDetailModal from './lib/components/AppDetailModal.svelte';
  import Icon from './lib/components/Icon.svelte';
  import {
    APPS,
    CATEGORIES,
    QUICK_ORIGINAL_LOOKUPS,
    matchesOriginalProgram,
    searchAndFilterApps,
  } from './lib/search';
  import type { AppEntry, SortMode } from './lib/types';

  let searchQuery = $state('');
  let selectedCategory = $state('All');
  let sortMode = $state<SortMode>('featured');
  let selectedApp = $state<AppEntry | null>(null);
  let darkMode = $state(true);
  let searchInputEl: HTMLInputElement | undefined = $state();

  $effect(() => {
    const savedTheme = localStorage.getItem('wheres-rust-theme');
    if (savedTheme === 'light') {
      darkMode = false;
    } else if (savedTheme === 'dark') {
      darkMode = true;
    } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
      darkMode = false;
    }
  });

  $effect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      root.classList.remove('light');
      document.body.className =
        'bg-zinc-950 text-zinc-100 antialiased selection:bg-orange-500/30 selection:text-orange-200';
      localStorage.setItem('wheres-rust-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      document.body.className =
        'bg-zinc-50 text-zinc-900 antialiased selection:bg-orange-500/20 selection:text-orange-900';
      localStorage.setItem('wheres-rust-theme', 'light');
    }
  });

  const results = $derived(
    searchAndFilterApps({
      query: searchQuery,
      category: selectedCategory,
      sortMode,
    })
  );

  // Lookup across apps.json to show which Rust app matches an original program query
  const originalLookupMatches = $derived.by(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return APPS.filter((app) => matchesOriginalProgram(app, q));
  });

  const primaryLookup = $derived(originalLookupMatches[0] ?? null);

  const hasActiveFilters = $derived(
    searchQuery.trim().length > 0 || selectedCategory !== 'All'
  );

  function resetFilters() {
    searchQuery = '';
    selectedCategory = 'All';
    sortMode = 'featured';
  }

  function handleQuickLookup(term: string) {
    searchQuery = term;
    selectedCategory = 'All';
  }

  function handleGlobalKeydown(event: KeyboardEvent) {
    if (
      event.key === '/' &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA' &&
      !selectedApp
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
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
      <div class="flex items-center gap-3">
        <div
          class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-sm shadow-orange-500/20"
        >
          <Icon name="terminal" class="text-[22px]" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-base font-bold tracking-tight text-zinc-900 sm:text-lg dark:text-zinc-50">
              Where's Rust?
            </h1>
            <span
              class="rounded-full border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 text-[11px] font-semibold text-orange-600 dark:text-orange-400"
            >
              {APPS.length} Apps
            </span>
          </div>
          <p class="text-xs text-zinc-500 dark:text-zinc-400">
            Open-source Rust alternatives &amp; app directory
          </p>
        </div>
      </div>

      <button
        type="button"
        onclick={() => (darkMode = !darkMode)}
        class="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
        title={darkMode ? 'Light mode' : 'Dark mode'}
      >
        <Icon name={darkMode ? 'light_mode' : 'dark_mode'} class="text-[20px]" />
      </button>
    </div>
  </header>

  <main class="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
    <!-- Hero Search & Original Program Lookup -->
    <section
      class="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900/60 dark:shadow-none"
    >
      <div class="flex flex-col gap-4">
        <div class="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="text-sm font-semibold text-zinc-900 sm:text-base dark:text-zinc-100">
              Find open-source Rust apps by original program or name
            </h2>
            <p class="text-xs text-zinc-500 dark:text-zinc-400">
              Search what you already use (like <code class="font-mono text-orange-600 dark:text-orange-400">capcut</code>, <code class="font-mono text-orange-600 dark:text-orange-400">explorer.exe</code>, <code class="font-mono text-orange-600 dark:text-orange-400">photoshop</code>, <code class="font-mono text-orange-600 dark:text-orange-400">lightroom</code>) or browse below.
            </p>
          </div>
          <span class="hidden items-center gap-1 text-xs text-zinc-400 sm:inline-flex">
            Press
            <kbd
              class="rounded-md border border-zinc-300 bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              /
            </kbd>
            to search
          </span>
        </div>

        <!-- Search Input -->
        <div class="relative">
          <Icon
            name="search"
            class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[22px] text-zinc-400"
          />
          <input
            bind:this={searchInputEl}
            bind:value={searchQuery}
            type="search"
            placeholder="Search original program, Rust app, tag, or description..."
            aria-label="Search original program or open-source app"
            class="h-12 w-full rounded-2xl border border-zinc-300 bg-zinc-50 pr-11 pl-11 text-sm text-zinc-900 placeholder-zinc-400 transition focus:border-orange-500 focus:bg-white focus:ring-3 focus:ring-orange-500/15 focus:outline-none sm:text-base dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-500 dark:focus:border-orange-500 dark:focus:bg-zinc-950"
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
          {/if}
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
                <code class="font-mono">apps.json</code>. Try searching for
                <button
                  type="button"
                  onclick={() => handleQuickLookup('photoshop')}
                  class="font-semibold text-orange-600 underline dark:text-orange-400"
                >
                  photoshop
                </button>
                or reset filters.
              </span>
            </div>
          {/if}
        {/if}

        <!-- Quick Original Program Pills -->
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <span class="shrink-0 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Quick lookup:
          </span>
          {#each QUICK_ORIGINAL_LOOKUPS as term}
            <button
              type="button"
              onclick={() => handleQuickLookup(term)}
              class="shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition {searchQuery.trim().toLowerCase() === term
                ? 'border-orange-500 bg-orange-500 text-white dark:text-zinc-950'
                : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800'}"
            >
              {term}
            </button>
          {/each}
        </div>
      </div>
    </section>

    <!-- Category Filters & Sort Bar -->
    <section class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
        <Icon name="filter_list" class="shrink-0 text-[18px] text-zinc-400" />
        {#each CATEGORIES as category}
          <button
            type="button"
            onclick={() => (selectedCategory = category)}
            class="shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition {selectedCategory === category
              ? 'border-zinc-900 bg-zinc-900 text-white dark:border-orange-500 dark:bg-orange-500 dark:text-zinc-950'
              : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:bg-zinc-800'}"
          >
            {category}
          </button>
        {/each}

        {#if hasActiveFilters}
          <button
            type="button"
            onclick={resetFilters}
            class="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Icon name="restart_alt" class="text-[15px]" />
            <span>Reset</span>
          </button>
        {/if}
      </div>

      <div class="flex items-center justify-between gap-3 sm:justify-end">
        <span class="text-xs text-zinc-500 dark:text-zinc-400">
          Showing <strong class="text-zinc-900 dark:text-zinc-100">{results.length}</strong> of {APPS.length}
        </span>

        <div class="flex items-center gap-1.5">
          <Icon name="sort" class="text-[18px] text-zinc-400" />
          <select
            bind:value={sortMode}
            aria-label="Sort apps"
            class="min-h-9 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 focus:border-orange-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="featured">Sort: Featured</option>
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
        {#each results as { entry, matchedOriginal } (entry.id)}
          <AppCard
            app={entry}
            {matchedOriginal}
            onSelect={(app) => (selectedApp = app)}
          />
        {/each}
      </section>
    {:else}
      <section
        class="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-300 bg-white/50 px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/30"
      >
        <div
          class="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800"
        >
          <Icon name="folder_off" class="text-[28px]" />
        </div>
        <h3 class="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
          No matching open-source apps found
        </h3>
        <p class="mt-1 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
          Try clearing your search query or switching category filters.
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

  <footer
    class="border-t border-zinc-200/80 bg-white/50 py-5 text-center text-xs text-zinc-500 dark:border-zinc-800/80 dark:bg-zinc-950 dark:text-zinc-400"
  >
    <div class="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
      <p>
        <strong>Where's Rust?</strong> — Data loaded client-side from
        <code class="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[11px] dark:bg-zinc-800">src/data/apps.json</code>
      </p>
      <p>Built with Svelte 5, Tailwind CSS, Material Symbols &amp; Bun</p>
    </div>
  </footer>
</div>

<AppDetailModal app={selectedApp} onClose={() => (selectedApp = null)} />
