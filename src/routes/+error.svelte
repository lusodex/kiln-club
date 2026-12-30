<script lang="ts">
  import { page } from '$app/state';
  import Brand from '#lib/Brand.svelte';
</script>

<svelte:head><title>Workshop unavailable · Kiln Club</title></svelte:head>
<main class="centered">
  <Brand />
  <div class="flow panel">
    <h2>{page.status === 403 ? 'Private studio' : 'Page unavailable'}</h2>
    <p>{page.error?.message}</p>
    {#if page.status === 403}<a class="btn" href="/demo">Staff demo</a>{/if}
    <a href="/" class="link">Return to workshops</a>
  </div>
</main>
