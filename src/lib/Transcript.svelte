<script lang="ts">
  import { tick } from 'svelte';
  import { Sparkles, BookOpen } from '@lucide/svelte';
  import { type Message, stampTime } from './classes.ts';
  let { messages, staff = false }: { messages: Message[]; staff?: boolean } = $props();
  let viewport: HTMLDivElement;
  let lastId = $derived(messages.at(-1)?.id);
  $effect(() => {
    if (lastId)
      tick().then(() => {
        if (viewport) viewport.scrollTop = viewport.scrollHeight;
      });
  });
</script>

<div class="stream" bind:this={viewport} aria-live="polite">
  {#each messages as msg (msg.id)}
    {#if msg.sender === 'system'}<small class="system">Guest requested a staff member</small>
    {:else}
      <div
        class={[
          'bubble',
          { own: msg.sender === (staff ? 'staff' : 'guest'), ai: msg.sender === 'assistant' }
        ]}
      >
        <small>
          {#if msg.sender === 'assistant'}<Sparkles size={14} /> Studio assistant · AI{:else if msg.sender === (staff ? 'staff' : 'guest')}You{:else if msg.sender === 'staff'}Kiln
            Club staff{:else}Guest{/if} · {stampTime(msg.sent)}
        </small>
        <p>{msg.body}</p>
        {#if staff && msg.source}<small class="source">
            <BookOpen size={14} /> FAQ · {msg.source}
          </small>{/if}
      </div>
    {/if}
  {/each}
</div>

<style>
  .stream {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    gap: 16px;
    padding: 20px;
    flex: 1;
    min-height: 0;
  }
  .bubble {
    max-width: 88%;
    align-self: flex-start;
    display: grid;
    gap: 5px;
  }
  .bubble.own {
    align-self: flex-end;
    justify-items: end;
  }
  .bubble p {
    background: var(--soft);
    border-radius: 14px 14px 14px 3px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    padding: 10px 14px;
    font-size: 15px;
  }
  .bubble.own p {
    background: var(--ink);
    color: var(--paper);
    border-radius: 14px 14px 3px 14px;
  }
  .bubble.ai p {
    background: #f8eccb;
  }
  small {
    font-size: 12px;
    font-weight: 540;
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .source {
    color: var(--green);
  }
  .system {
    justify-content: center;
  }
</style>
