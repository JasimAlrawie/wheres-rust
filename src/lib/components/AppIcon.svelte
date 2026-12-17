<script lang="ts">
  import Icon from './Icon.svelte';

  interface Props {
    icon?: string;
    fallbackIcon?: string;
    alt: string;
    imgClass?: string;
    iconClass?: string;
  }

  let {
    icon = '',
    fallbackIcon = 'deployed_code',
    alt,
    imgClass = 'h-full w-full rounded-xl object-cover',
    iconClass = 'text-[22px]',
  }: Props = $props();

  let imageFailed = $state(false);

  const trimmedIcon = $derived(icon.trim());

  const isImageUrl = $derived.by(() => {
    if (!trimmedIcon) return false;
    return (
      trimmedIcon.startsWith('http://') ||
      trimmedIcon.startsWith('https://') ||
      trimmedIcon.startsWith('data:image/') ||
      trimmedIcon.startsWith('/') ||
      /\.(png|jpe?g|svg|webp|gif|ico)(\?.*)?$/i.test(trimmedIcon)
    );
  });

  $effect(() => {
    // Reset failure state whenever icon source changes
    trimmedIcon;
    imageFailed = false;
  });

  const resolvedSymbol = $derived.by(() => {
    if (!isImageUrl && trimmedIcon) {
      return trimmedIcon;
    }
    return fallbackIcon.trim() || 'deployed_code';
  });
</script>

{#if isImageUrl && !imageFailed}
  <img
    src={trimmedIcon}
    {alt}
    class={imgClass}
    loading="lazy"
    onerror={() => (imageFailed = true)}
  />
{:else}
  <Icon name={resolvedSymbol} class={iconClass} />
{/if}
