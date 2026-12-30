<script lang="ts">
  import { onMount } from 'svelte';
  import { ArrowUp, ArrowUpRight, UserRound } from '@lucide/svelte';
  import { catalog, dateLabel, picture, type Chat, type Workshop } from './classes.ts';
  import { request, issue } from './request.ts';
  import Modal from './Modal.svelte';
  import Transcript from './Transcript.svelte';
  let {
    workshop,
    item,
    close,
    owner
  }: { workshop: string; owner: boolean; item: Pick<Workshop, 'kind' | 'day'>; close: () => void } =
    $props();
  const url = $derived('/messages/' + workshop);
  let chat = $state<Chat>();
  let busy = $state(''),
    text = $state(''),
    error = $state(''),
    offline = $state(false);
  let seq = 0;
  let retry: { nonce: string; body: string; action: string } | null = null;
  async function refresh() {
    if (busy || document.hidden) return;
    const current = ++seq;
    try {
      const result = await request<Chat>(url);
      if (current === seq) {
        chat = result;
        offline = false;
      }
    } catch {
      offline = true;
    }
  }
  onMount(() => {
    refresh();
    const timer = setInterval(refresh, 1800);
    return () => clearInterval(timer);
  });
  async function send(action = 'send', body = text.trim()) {
    if ((busy && action !== 'human') || (action === 'send' && !body)) return;
    const current = ++seq;
    if (busy) text = '';
    busy = action;
    error = '';
    if (!retry || retry.body !== body || retry.action !== action)
      retry = { nonce: crypto.randomUUID(), body, action };
    try {
      const result = await request<Chat>(url, retry);
      if (current !== seq) return;
      chat = result;
      if (action === 'send') text = '';
      retry = null;
      offline = false;
    } catch (e) {
      if (current === seq) error = issue(e);
    } finally {
      if (current === seq) busy = '';
    }
  }
</script>

<Modal chat title="Message the studio" {close}>
  <section>
    <div class="heading">
      <h3>Message the studio</h3>
      <div class="row">
        <img src={picture(item.kind)} alt="" width="42" height="42" />
        <div><strong>{catalog[item.kind].title}</strong><small>{dateLabel(item.day)}</small></div>
      </div>
    </div>
    {#if chat?.messages.length}
      <Transcript messages={chat.messages} />
    {:else}
      <div class="welcome">
        <img src="/kiln.svg" alt="" width="44" />
        <h3>How can we help?</h3>
        <p class="muted smalltext">Ask about your workshop. This conversation stays in this browser.</p>
        {#each ['Is clay included?', 'What should I wear?'] as question}
          <button class="btn small outline" onclick={() => send('send', question)} disabled={!!busy}>
            {question}
          </button>
        {/each}
      </div>
    {/if}
    <div class="foot">
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <small role="status">
        {#if offline}Reconnecting…{:else if chat?.pending}Checking the studio FAQs…{:else if chat?.mode === 'ai'}The
          AI assistant is answering from our FAQs.{:else if chat?.mode === 'claimed'}A staff member has
          joined.{:else if chat?.mode === 'resolved'}Resolved. Send a message to reopen.{:else if chat?.messages.length}Queued
          for staff. Your reply will appear here.{:else}Portfolio demo · Please use fictional details.{/if}
      </small>
      <form
        onsubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <textarea
          aria-label="Message"
          bind:value={text}
          placeholder="Write a message…"
          rows="2"
          maxlength="800"
          disabled={!!busy}
          onkeydown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
              e.preventDefault();
              send();
            }
          }}></textarea>
        <button class="circle" aria-label="Send message" disabled={!!busy || !text.trim()}>
          <ArrowUp size={20} />
        </button>
      </form>
      <div class="split chat-links">
        <button
          class="link"
          onclick={() => send('human', '')}
          disabled={busy === 'human' || chat?.messages.at(-1)?.sender === 'system'}
        >
          <UserRound size={15} /> Talk to staff
        </button>
        {#if owner}<a href="/demo" class="row muted" target="_blank" rel="noopener">
            Staff demo <ArrowUpRight size={14} />
          </a>{/if}
      </div>
    </div>
  </section>
</Modal>

<style>
  section {
    height: min(650px, 91dvh);
    display: flex;
    flex-direction: column;
  }
  .heading {
    padding: 22px 21px 17px;
    border-bottom: 1px solid var(--line);
  }
  .row {
    margin-top: 16px;
  }
  img {
    border-radius: 9px;
    object-fit: cover;
  }
  strong,
  small {
    display: block;
    font-size: 14px;
  }
  small {
    font-size: 13px;
  }
  .welcome {
    display: flex;
    align-items: flex-start;
    justify-content: center;
    gap: 11px;
    padding: 22px;
    flex: 1;
    overflow: auto;
  }
  .welcome {
    flex-direction: column;
    min-height: 0;
  }
  .foot {
    padding: 14px 18px;
    display: grid;
    gap: 10px;
    border-top: 1px solid var(--line);
  }
  form {
    position: relative;
  }
  textarea {
    display: block;
    resize: none;
    padding-right: 58px;
  }
  .circle {
    background: var(--red);
    color: white;
    width: 36px;
    height: 36px;
    position: absolute;
    bottom: 10px;
    right: 10px;
    border: none;
  }
  .circle:hover:not(:disabled) {
    background: var(--rust);
  }
  .link {
    font-size: 14px;
  }
  .chat-links .row {
    font-size: 13px;
    margin: 0;
    gap: 3px;
  }
  .chat-links a:hover {
    text-decoration: underline;
  }
  @media (max-height: 630px) {
    .welcome {
      display: block;
    }
    .welcome img,
    .welcome h3 {
      display: none;
    }
    .welcome button {
      margin-top: 6px;
    }
  }
</style>
