<script lang="ts">
  import type { CategoryOption } from '../search';
  import Icon from './Icon.svelte';

  interface Props {
    options: CategoryOption[];
    value: string;
  }

  let { options, value = $bindable() }: Props = $props();
</script>

<div
  class="group/cat flex min-h-12 w-full items-stretch rounded-2xl border border-zinc-200 bg-white shadow-xs transition hover:border-zinc-300 focus-within:border-orange-500 focus-within:ring-3 focus-within:ring-orange-500/15 has-[select:open]:border-orange-500 has-[select:open]:ring-3 has-[select:open]:ring-orange-500/15 md:w-auto dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
>
  <label
    for="category-filter"
    class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-l-[15px] border-r border-zinc-200/90 bg-zinc-50/90 px-3.5 text-xs font-medium text-zinc-600 transition-colors select-none group-hover/cat:border-zinc-300/90 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400 dark:group-hover/cat:border-zinc-700"
  >
    <Icon
      name="filter_list"
      class="text-[16px] transition-colors {value !== 'All'
        ? 'text-orange-600 dark:text-orange-400'
        : 'text-zinc-400 dark:text-zinc-500'}"
    />
    <span>Category</span>
  </label>

  <select
    id="category-filter"
    name="category"
    bind:value
    class="category-select min-w-0 flex-1 cursor-pointer rounded-r-[15px] border-0 bg-transparent px-3.5 py-2 text-xs font-semibold text-zinc-800 focus:outline-none md:w-52 md:flex-none lg:w-56 dark:text-zinc-100"
  >
    <button type="button" class="category-select-trigger">
      <selectedcontent class="category-selected-content"></selectedcontent>
    </button>

    {#each options as option (option.value)}
      <option value={option.value} class="category-option">
        <span
          class="material-symbols-rounded category-option-icon"
          data-icon={option.icon}
          aria-hidden="true"
        ></span>
        <span class="category-option-label">{option.label}</span>
        <span class="category-option-count">
          <span class="sr-only">(</span>{option.count}<span class="sr-only">)</span>
        </span>
      </option>
    {/each}
  </select>
</div>
