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
  class="group relative flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5 dark:bg-zinc-900/80 dark:shadow-none {matchedOriginal
    ? 'border-orange-500/60 ring-1 ring-orange-500/30 dark:border-orange-500/50'
    : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700'}"
>
  <div>
    <!-- Card Header -->
    <div class="flex items-start justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-orange-500/25 bg-orange-500/10 text-orange-600 dark:text-orange-400"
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
          <h2 class="truncate text-base font-semibold tracking-tight text-zinc-900 sm:text-lg dark:text-zinc-50">
            {app.name}
          </h2>
          <p class="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
            {app.category}
          </p>
        </div>
      </div>

      <div class="flex shrink-0 flex-col items-end gap-1.5">
        <span
          class="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-800/70 dark:text-zinc-300"
          title="Open Source License"
        >
          <Icon name="gavel" class="text-[13px]" />
          <span>{app.license}</span>
        </span>

        {#if stars !== null}
          <span
            class="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-700 dark:text-amber-300"
            title="{stars.toLocaleString()} GitHub stars"
            aria-label="{stars.toLocaleString()} GitHub stars"
          >
            <Icon name="star" filled class="text-[13px] text-amber-500" />
            <span>{formatStarCount(stars)}</span>
          </span>
        {/if}
      </div>
    </div>

    <!-- Original Program Mapping Strip -->
    <div
      class="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs {matchedOriginal
        ? 'border-orange-500/35 bg-orange-500/10 text-orange-900 dark:text-orange-100'
        : 'border-zinc-200/80 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300'}"
    >
      <div class="flex min-w-0 items-center gap-1.5">
        <Icon name="swap_horiz" class="shrink-0 text-[16px] text-orange-500" />
        <span class="text-zinc-500 dark:text-zinc-400">Alternative to:</span>
        <span class="truncate font-semibold text-zinc-900 dark:text-zinc-100">
          {app.originalProgram}
        </span>
      </div>
    </div>

    <!-- Description -->
    <p class="mt-3 line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
      {app.description}
    </p>

    <!-- Tags -->
    <div class="mt-3.5 flex flex-wrap items-center gap-1.5">
      {#each app.tags.slice(0, 3) as tag}
        <span
          class="rounded-lg bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-400"
        >
          #{tag}
        </span>
      {/each}
    </div>

    <!-- Supported Platforms -->
    <div class="mt-2.5 flex flex-wrap items-center gap-1.5" aria-label="Supported platforms">
      <Icon name="devices" class="mr-0.5 shrink-0 text-[15px] text-zinc-400" />
      {#each app.platforms as platform}
        <span
          class="inline-flex items-center rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300"
        >
          {platform}
        </span>
      {/each}
    </div>
  </div>

  <!-- Card Footer Actions -->
  <div class="mt-4 flex items-center gap-2 border-t border-zinc-100 pt-3.5 dark:border-zinc-800/80">
    <a
      href={app.repoUrl}
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 active:scale-[0.99] dark:bg-orange-500 dark:text-zinc-950 dark:hover:bg-orange-400"
    >
      <Icon name="code" class="text-[16px]" />
      <span>Repository</span>
      <Icon name="open_in_new" class="text-[15px]" />
    </a>

    <button
      type="button"
      onclick={() => onSelect(app)}
      class="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 active:scale-[0.99] dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
    >
      <Icon name="info" class="text-[16px]" />
      <span>Details</span>
    </button>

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
        class="fav-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition active:scale-[0.95] {isFavorite
          ? 'border-rose-500/40 bg-rose-500/12 text-rose-600 hover:bg-rose-500/20 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-400'
          : 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-500 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-400 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/15 dark:hover:text-rose-400'}"
      >
        <Icon name="favorite" filled={isFavorite} class="fav-icon text-[18px]" />
      </button>
    {/if}
  </div>
</article>
