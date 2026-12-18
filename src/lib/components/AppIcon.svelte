<script lang="ts">
  import Icon from './Icon.svelte';

  interface Props {
    icon?: string;
    fallbackIcon?: string;
    repoUrl?: string;
    alt: string;
    imgClass?: string;
    iconClass?: string;
  }

  let {
    icon = '',
    fallbackIcon = 'deployed_code',
    repoUrl = '',
    alt,
    imgClass = 'h-full w-full rounded-xl object-cover',
    iconClass = 'text-[22px]',
  }: Props = $props();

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

  function getGithubAvatarUrl(url: string): string | null {
    const trimmed = url.trim();
    if (!trimmed) return null;

    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') {
        return null;
      }

      const [owner] = parsed.pathname.split('/').filter(Boolean);
      if (!owner || RESERVED_GITHUB_PATHS.has(owner.toLowerCase())) {
        return null;
      }

      return `https://github.com/${encodeURIComponent(owner)}.png?size=128`;
    } catch {
      return null;
    }
  }

  function isImageSource(value: string): boolean {
    if (!value) return false;
    return (
      value.startsWith('http://') ||
      value.startsWith('https://') ||
      value.startsWith('data:image/') ||
      value.startsWith('/') ||
      /\.(png|jpe?g|svg|webp|gif|ico)(\?.*)?$/i.test(value)
    );
  }

  const trimmedIcon = $derived(icon.trim());
  const isExplicitImage = $derived(isImageSource(trimmedIcon));
  const githubAvatarUrl = $derived(getGithubAvatarUrl(repoUrl));

  const imageCandidates = $derived.by(() => {
    const list: string[] = [];
    if (isExplicitImage) {
      list.push(trimmedIcon);
    }
    if (githubAvatarUrl && !list.includes(githubAvatarUrl)) {
      list.push(githubAvatarUrl);
    }
    return list;
  });

  let candidateIndex = $state(0);

  $effect(() => {
    // Reset candidate index whenever icon or repoUrl changes
    trimmedIcon;
    repoUrl;
    candidateIndex = 0;
  });

  const activeImageUrl = $derived(imageCandidates[candidateIndex] ?? null);

  const resolvedSymbol = $derived.by(() => {
    if (!isExplicitImage && trimmedIcon) {
      return trimmedIcon;
    }
    return fallbackIcon.trim() || 'deployed_code';
  });
</script>

{#if activeImageUrl}
  <img
    src={activeImageUrl}
    {alt}
    class={imgClass}
    loading="lazy"
    onerror={() => (candidateIndex += 1)}
  />
{:else}
  <Icon name={resolvedSymbol} class={iconClass} />
{/if}
