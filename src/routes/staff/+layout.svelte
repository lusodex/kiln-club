<script lang="ts">
  import { page } from '$app/state';
  import { ExternalLink, LogOut, Settings2 } from '@lucide/svelte';
  import Brand from '#lib/Brand.svelte';
  let { children } = $props();
  const tabs = [
    ['/staff', 'Schedule'],
    ['/staff/inbox', 'Inbox'],
    ['/staff/faqs', 'Approved FAQs']
  ];
</script>

<header>
  <div class="wrap split">
    <div class="row"><Brand /><span class="tag">Staff</span></div>
    <nav class="row">
      {#each tabs as tab}
        <a href={tab[0]} aria-current={page.url.pathname === tab[0] ? 'page' : undefined}>{tab[1]}</a>
      {/each}
    </nav>
    <div class="row">
      <a href="/" class="link guest" target="_blank" rel="noopener">
        Guest view <ExternalLink size={16} />
      </a>
      <a href="/demo" aria-label="Demo settings" class="circle" title="Demo settings">
        <Settings2 size={19} />
      </a>
      <form method="POST" action="/demo?/logout">
        <button class="circle" aria-label="Sign out" title="Sign out"><LogOut size={18} /></button>
      </form>
    </div>
  </div>
</header>
<main class="wrap">
  {@render children()}
</main>

<style>
  header {
    border-bottom: 1px solid var(--line);
  }
  header .split {
    min-height: 86px;
    flex-wrap: wrap;
    padding-block: 16px;
  }
  nav.row {
    gap: 30px;
  }
  nav a {
    font-size: 15px;
    font-weight: 610;
    padding: 8px 0;
    border-bottom: 2px solid transparent;
  }
  nav a[aria-current],
  nav a:hover {
    color: var(--red);
    border-color: var(--red);
  }
  .circle {
    width: 38px;
    height: 38px;
  }
  .guest {
    margin-right: 10px;
    font-size: 14px;
  }
  .tag {
    margin-left: 6px;
  }
  main {
    padding: 38px 0 60px;
  }
  main :global(h1) {
    font-size: clamp(34px, 3.35vw, 48px);
  }
  @media (max-width: 1050px) {
    nav {
      order: 3;
      width: 100%;
    }
    nav.row {
      gap: 22px;
    }
    header .split {
      padding-bottom: 0;
    }
    main {
      padding-top: 24px;
    }
  }
  @media (max-width: 560px) {
    .guest {
      display: none;
    }
    nav.row {
      justify-content: space-between;
      gap: 6px;
    }
    nav a {
      font-size: 14px;
    }
    .tag {
      display: none;
    }
  }
</style>
