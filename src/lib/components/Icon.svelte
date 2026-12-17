<script lang="ts">
  interface Props {
    name: string;
    filled?: boolean;
    class?: string;
  }

  let { name, filled = false, class: className = '' }: Props = $props();
</script>

<span
  class="material-symbols-rounded {filled ? 'filled' : ''} {className}"
  aria-hidden="true"
>
  {name}
</span>
