<script lang="ts">
  import type { AppEntry } from '../types';
  import AppIcon from './AppIcon.svelte';
  import Icon from './Icon.svelte';

  interface Props {
    app: AppEntry | null;
    isFavorite?: boolean;
    onClose: () => void;
    onToggleFavorite?: (id: string) => void;
  }

  let { app, isFavorite = false, onClose, onToggleFavorite }: Props = $props();
  let dialogEl: HTMLDialogElement | undefined = $state();
  let copied = $state(false);
  let favPop = $state(false);
  let pressedOutside = false;

  function handleFavoriteClick() {
    if (!app || !onToggleFavorite) return;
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

  $effect(() => {
    const dialog = dialogEl;
    if (!dialog) return;

    if (app) {
      copied = false;
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  });

  function handleDialogClose() {
    if (dialogEl) {
      dialogEl.returnValue = '';
    }
    if (app) {
      onClose();
    }
  }

  function isOutsideDialog(event: PointerEvent, dialog: HTMLDialogElement): boolean {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }

  // Fallback light-dismiss for browsers without native dialog closedby="any" (e.g. Safari)
  function handlePointerDown(event: PointerEvent) {
    if (!dialogEl || 'closedBy' in HTMLDialogElement.prototype) return;
    pressedOutside = isOutsideDialog(event, dialogEl);
  }

  function handlePointerUp(event: PointerEvent) {
    if (!dialogEl || 'closedBy' in HTMLDialogElement.prototype) return;
    if (pressedOutside && isOutsideDialog(event, dialogEl)) {
      dialogEl.close();
    }
    pressedOutside = false;
  }

  async function copyInstallCommand(command: string) {
    try {
      await navigator.clipboard.writeText(command);
      copied = true;
      setTimeout(() => {
        copied = false;
      }, 1800);
    } catch {
      copied = false;
    }
  }
</script>

<dialog
  bind:this={dialogEl}
  aria-labelledby="modal-app-title"
  onclose={handleDialogClose}
  onpointerdown={handlePointerDown}
  onpointerup={handlePointerUp}
  {...({ closedby: 'any' } as Record<string, unknown>)}
  class="m-auto w-full max-w-2xl overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-5 text-zinc-900 shadow-2xl max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:max-h-[90dvh] max-sm:max-w-none max-sm:rounded-t-3xl max-sm:rounded-b-none sm:max-h-[88dvh] sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
>
  {#if app}
    <!-- Mobile drag handle -->
    <div class="mx-auto mb-4 h-1.5 w-12 rounded-full bg-zinc-300 sm:hidden dark:bg-zinc-700"></div>

    <!-- Header -->
    <div class="flex items-start justify-between gap-4">
      <div class="flex items-center gap-3.5">
        <div
          class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-orange-500/25 bg-orange-500/12 text-orange-600 dark:text-orange-400"
        >
          <AppIcon
            icon={app.icon}
            fallbackIcon={app.fallbackIcon}
            repoUrl={app.repoUrl}
            alt="{app.name} icon"
            imgClass="h-full w-full object-cover"
            iconClass="text-[26px]"
          />
        </div>
        <div>
          <h1
            id="modal-app-title"
            class="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
          >
            {app.name}
          </h1>
          <p class="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {app.category} • {app.license}
          </p>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-2">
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
            class="fav-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition active:scale-[0.95] {isFavorite
              ? 'border-rose-500/40 bg-rose-500/12 text-rose-600 hover:bg-rose-500/20 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-400'
              : 'border-zinc-200 text-zinc-500 hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-500 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/15 dark:hover:text-rose-400'}"
          >
            <Icon name="favorite" filled={isFavorite} class="fav-icon text-[20px]" />
          </button>
        {/if}

        <form method="dialog">
          <button
            type="submit"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label="Close"
          >
            <Icon name="close" class="text-[20px]" />
          </button>
        </form>
      </div>
    </div>

    <!-- Original Program Comparison Box -->
    <div
      class="mt-5 rounded-2xl border border-orange-500/25 bg-orange-500/8 p-4 text-zinc-900 dark:text-zinc-100"
    >
      <div class="flex items-start gap-3">
        <Icon name="swap_horiz" class="mt-0.5 shrink-0 text-[22px] text-orange-500" />
        <div class="min-w-0 flex-1">
          <p class="text-sm font-semibold">
            Alternative to <span class="text-orange-600 dark:text-orange-400">{app.originalProgram}</span>
          </p>
          <p class="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            {app.rustNote}
          </p>
          {#if app.originalAliases.length > 0}
            <p class="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
              Related searches: {app.originalAliases.join(', ')}
            </p>
          {/if}
        </div>
      </div>
    </div>

    <!-- Description -->
    <div class="mt-5">
      <h2 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        About
      </h2>
      <p class="mt-1.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
        {app.description}
      </p>
    </div>

    <!-- Highlights -->
    {#if app.highlights.length > 0}
      <div class="mt-5">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Key Highlights
        </h2>
        <ul class="mt-2 space-y-2">
          {#each app.highlights as item}
            <li class="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300">
              <Icon
                name="arrow_right"
                class="mt-0.5 shrink-0 text-[18px] text-orange-500"
              />
              <span>{item}</span>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    <!-- Install Command -->
    {#if app.installCommand}
      <div class="mt-5">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Run / Build Command
        </h2>
        <div
          class="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-950 px-3.5 py-2.5 text-zinc-100 dark:border-zinc-800"
        >
          <code class="overflow-x-auto font-mono text-xs whitespace-nowrap">
            {app.installCommand}
          </code>
          <button
            type="button"
            onclick={() => copyInstallCommand(app.installCommand!)}
            class="inline-flex shrink-0 items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
          >
            <Icon name={copied ? 'check' : 'content_copy'} class="text-[15px]" />
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    {/if}

    <!-- Platforms & Tags -->
    <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <h2 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Platforms
        </h2>
        <div class="mt-1.5 flex flex-wrap gap-1.5">
          {#each app.platforms as platform}
            <span
              class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/70 dark:text-zinc-300"
            >
              <Icon name="devices" class="text-[14px]" />
              {platform}
            </span>
          {/each}
        </div>
      </div>

      <div>
        <h2 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Tags
        </h2>
        <div class="mt-1.5 flex flex-wrap gap-1.5">
          {#each app.tags as tag}
            <span
              class="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
            >
              #{tag}
            </span>
          {/each}
        </div>
      </div>
    </div>

    <!-- Footer Links -->
    <div class="mt-6 flex flex-col gap-2.5 border-t border-zinc-100 pt-4 sm:flex-row dark:border-zinc-800">
      <a
        href={app.repoUrl}
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-orange-500 dark:text-zinc-950 dark:hover:bg-orange-400"
      >
        <Icon name="code" class="text-[18px]" />
        <span>Open Repository</span>
        <Icon name="open_in_new" class="text-[17px]" />
      </a>

      {#if app.homepageUrl}
        <a
          href={app.homepageUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
        >
          <Icon name="language" class="text-[18px]" />
          <span>Project Website</span>
          <Icon name="open_in_new" class="text-[17px]" />
        </a>
      {/if}
    </div>
  {/if}
</dialog>
