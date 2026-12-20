<script lang="ts">
  import { formatStarCount } from '../stars';
  import type { AppEntry } from '../types';
  import AppIcon from './AppIcon.svelte';
  import Icon from './Icon.svelte';

  interface Props {
    app: AppEntry;
    stars?: number | null;
    isFavorite?: boolean;
    matchedOriginal?: boolean;
    onSelect: (app: AppEntry) => void;
    onToggleFavorite?: (id: string) => void;
  }

  let {
    app,
    stars = null,
    isFavorite = false,
    matchedOriginal = false,
    onSelect,
    onToggleFavorite,
  }: Props = $props();

  let favPop = $state(false);

  function handleFavoriteClick() {
    if (!onToggleFavorite) return;
    if (!isFavorite) {
      favPop = false;
      requestAnimationFrame(() => {
        favPop = true;
      });
    } else {
      favPop = false;
    }
    onToggleFavorite(app.id);
  }
</script>

<article
  class="group relative flex h-full flex-col rounded-2xl border bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-zinc-900/5 dark:bg-zinc-900/70 dark:hover:bg-zinc-900 dark:hover:shadow-black/30 {matchedOriginal
    ? 'border-orange-500/55 ring-1 ring-orange-500/25 dark:border-orange-500/50'
    : 'border-zinc-200/80 hover:border-zinc-300 dark:border-zinc-800/90 dark:hover:border-zinc-700'}"
>
  <!-- Header: Icon, Title/Category, Stars & Favorite -->
  <header class="flex items-start justify-between gap-3">
    <div class="flex min-w-0 items-center gap-3.5">
      <div
        class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-zinc-100 text-orange-600 ring-1 ring-inset ring-black/5 dark:bg-zinc-800/80 dark:text-orange-400 dark:ring-white/10"
      >
        <AppIcon
          icon={app.icon}
          fallbackIcon={app.fallbackIcon}
          repoUrl={app.repoUrl}
          alt="{app.name} icon"
          imgClass="h-full w-full object-cover"
          iconClass="text-[22px]"
        />
      </div>

      <div class="min-w-0">
        <h2 class="truncate text-[16px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {app.name}
        </h2>
        <p class="mt-0.5 truncate text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {app.category}
        </p>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-1">
      {#if stars !== null}
        <span
          class="inline-flex items-center gap-1 px-1.5 py-1 text-xs font-semibold tabular-nums text-zinc-600 dark:text-zinc-300"
          title="{stars.toLocaleString()} GitHub stars"
          aria-label="{stars.toLocaleString()} GitHub stars"
        >
          <Icon name="star" filled class="text-[14px] text-amber-500" />
          <span>{formatStarCount(stars)}</span>
        </span>
      {/if}

      {#if onToggleFavorite}
        <button
          type="button"
          data-pop={favPop ? 'true' : undefined}
          onclick={handleFavoriteClick}
          onanimationend={(e) => {
            if (e.animationName === 'fav-heart-pop') favPop = false;
          }}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? `Remove ${app.name} from favorites` : `Add ${app.name} to favorites`}
          title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          class="fav-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition active:scale-[0.94] {isFavorite
            ? 'bg-rose-500/12 text-rose-600 hover:bg-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400'
            : 'text-zinc-400 hover:bg-zinc-100 hover:text-rose-500 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400'}"
        >
          <Icon name="favorite" filled={isFavorite} class="fav-icon text-[18px]" />
        </button>
      {/if}
    </div>
  </header>

  <!-- Original Program Mapping (clean inline line, no nested box) -->
  <div
    class="mt-3.5 flex min-w-0 items-center gap-1.5 text-xs {matchedOriginal
      ? 'text-orange-700 dark:text-orange-300'
      : 'text-zinc-500 dark:text-zinc-400'}"
  >
    <Icon
      name="swap_horiz"
      class="shrink-0 text-[15px] {matchedOriginal ? 'text-orange-500' : 'text-orange-500/80'}"
    />
    <span class="shrink-0">Alternative to</span>
    <span
      class="truncate font-semibold {matchedOriginal
        ? 'text-orange-800 dark:text-orange-200'
        : 'text-zinc-800 dark:text-zinc-100'}"
    >
      {app.originalProgram}
    </span>
  </div>

  <!-- Description -->
  <p class="mt-2.5 line-clamp-3 text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-300">
    {app.description}
  </p>

  <!-- Quiet Metadata: Tags, Platforms & License -->
  <div class="mt-auto pt-4">
    {#if app.tags.length > 0}
      <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
        {#each app.tags.slice(0, 3) as tag}
          <span>#{tag}</span>
        {/each}
      </div>
    {/if}

    <div class="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
      <div class="flex min-w-0 items-center gap-1.5" aria-label="Supported platforms">
        <Icon name="devices" class="shrink-0 text-[14px] text-zinc-400 dark:text-zinc-500" />
        <span class="truncate">{app.platforms.join(' · ')}</span>
      </div>

      <span
        class="inline-flex shrink-0 items-center gap-1 font-medium text-zinc-500 dark:text-zinc-400"
        title="Open Source License"
      >
        <Icon name="gavel" class="text-[13px] text-zinc-400 dark:text-zinc-500" />
        <span>{app.license}</span>
      </span>
    </div>
  </div>

  <!-- Footer Actions -->
  <footer class="mt-3.5 flex items-center gap-2 border-t border-zinc-100 pt-3.5 dark:border-zinc-800/80">
    <a
      href={app.repoUrl}
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 text-xs font-semibold text-white transition hover:bg-zinc-800 active:scale-[0.99] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
    >
      <span>Repository</span>
      <Icon name="open_in_new" class="text-[14px]" />
    </a>

    <button
      type="button"
      onclick={() => onSelect(app)}
      class="inline-flex h-9 items-center justify-center gap-1 rounded-xl px-3.5 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 active:scale-[0.99] dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
    >
      <span>Details</span>
      <Icon name="chevron_right" class="text-[16px]" />
    </button>
  </footer>
</article>
