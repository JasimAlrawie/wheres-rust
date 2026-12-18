<script lang="ts">
  import type { AppEntry } from '../types';
  import AppIcon from './AppIcon.svelte';
  import Icon from './Icon.svelte';

  interface Props {
    open: boolean;
    apps: AppEntry[];
    onClose: () => void;
    onSelectApp: (app: AppEntry) => void;
    onRemove: (id: string) => void;
    onClearAll: () => void;
    onFilterFavorites: () => void;
  }

  let {
    open,
    apps,
    onClose,
    onSelectApp,
    onRemove,
    onClearAll,
    onFilterFavorites,
  }: Props = $props();

  let dialogEl: HTMLDialogElement | undefined = $state();
  let pressedOutside = false;

  $effect(() => {
    const dialog = dialogEl;
    if (!dialog) return;

    if (open) {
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
    if (open) {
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
</script>

<dialog
  bind:this={dialogEl}
  aria-labelledby="favorites-dialog-title"
  onclose={handleDialogClose}
  onpointerdown={handlePointerDown}
  onpointerup={handlePointerUp}
  {...({ closedby: 'any' } as Record<string, unknown>)}
  class="m-auto w-full max-w-lg overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-5 text-zinc-900 shadow-2xl max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:max-h-[85dvh] max-sm:max-w-none max-sm:rounded-t-3xl max-sm:rounded-b-none sm:max-h-[85dvh] sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
>
  <!-- Mobile drag handle -->
  <div class="mx-auto mb-4 h-1.5 w-12 rounded-full bg-zinc-300 sm:hidden dark:bg-zinc-700"></div>

  <!-- Header -->
  <div class="flex items-center justify-between gap-3">
    <div class="flex items-center gap-2.5">
      <div
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/12 text-rose-600 dark:text-rose-400"
      >
        <Icon name="favorite" filled class="text-[20px]" />
      </div>
      <div>
        <h2
          id="favorites-dialog-title"
          class="text-base font-bold tracking-tight text-zinc-900 sm:text-lg dark:text-zinc-50"
        >
          Favorites
        </h2>
        <p class="text-xs text-zinc-500 dark:text-zinc-400">
          {apps.length === 0
            ? 'No saved apps yet'
            : `${apps.length} saved ${apps.length === 1 ? 'app' : 'apps'} in this browser`}
        </p>
      </div>
    </div>

    <form method="dialog">
      <button
        type="submit"
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        aria-label="Close favorites"
      >
        <Icon name="close" class="text-[20px]" />
      </button>
    </form>
  </div>

  <!-- Favorites List -->
  {#if apps.length > 0}
    <ul class="mt-4 max-h-[50dvh] space-y-2 overflow-y-auto pr-0.5">
      {#each apps as app (app.id)}
        <li
          class="flex items-center gap-3 rounded-2xl border border-zinc-200/80 bg-zinc-50 p-2.5 transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700"
        >
          <button
            type="button"
            onclick={() => onSelectApp(app)}
            class="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-orange-500/25 bg-orange-500/10 text-orange-600 dark:text-orange-400"
            >
              <AppIcon
                icon={app.icon}
                fallbackIcon={app.fallbackIcon}
                repoUrl={app.repoUrl}
                alt="{app.name} icon"
                imgClass="h-full w-full object-cover"
                iconClass="text-[20px]"
              />
            </div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {app.name}
              </p>
              <p class="truncate text-xs text-zinc-500 dark:text-zinc-400">
                {app.category} · Alt to {app.originalProgram}
              </p>
            </div>
          </button>

          <a
            href={app.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            aria-label="Open {app.name} repository"
            title="Open repository"
          >
            <Icon name="open_in_new" class="text-[16px]" />
          </a>

          <button
            type="button"
            onclick={() => onRemove(app.id)}
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-400"
            aria-label="Remove {app.name} from favorites"
            title="Remove from favorites"
          >
            <Icon name="delete" class="text-[17px]" />
          </button>
        </li>
      {/each}
    </ul>

    <div class="mt-5 flex flex-col gap-2 border-t border-zinc-100 pt-4 sm:flex-row dark:border-zinc-800">
      <button
        type="button"
        onclick={onFilterFavorites}
        class="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-orange-500 dark:text-zinc-950 dark:hover:bg-orange-400"
      >
        <Icon name="filter_list" class="text-[17px]" />
        <span>Show only favorites</span>
      </button>

      <button
        type="button"
        onclick={onClearAll}
        class="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
      >
        <Icon name="delete_sweep" class="text-[17px]" />
        <span>Clear all</span>
      </button>
    </div>
  {:else}
    <div class="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 px-4 py-10 text-center dark:border-zinc-800">
      <Icon name="favorite" class="text-[32px] text-zinc-300 dark:text-zinc-700" />
      <p class="mt-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Your favorites list is empty
      </p>
      <p class="mt-1 max-w-xs text-xs text-zinc-500 dark:text-zinc-400">
        Tap the heart icon on any app card to save it here for quick access.
      </p>
    </div>
  {/if}
</dialog>
