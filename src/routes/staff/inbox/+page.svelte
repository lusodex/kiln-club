<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Check,
    Inbox as InboxIcon,
    ArrowUpRight,
    Sparkles,
    UserRound,
    RotateCcw,
    Send,
    BookOpen,
    X
  } from '@lucide/svelte';
  import { catalog, dateLabel, timeLabel, modeLabels, picture, type Inbox } from '#lib/classes.ts';
  import { request, issue } from '#lib/request.ts';
  import Transcript from '#lib/Transcript.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  let inbox = $derived<Inbox>(data);
  let thread = $derived(inbox.active);
  let unread = $derived(inbox.threads.filter((t) => t.unread).length);
  let latest = $derived(inbox.messages.at(-1));
  let busy = $state(''),
    offline = $state(false),
    error = $state('');
  let reply = $state('');
  let activeDraft = '';
  let pollId = 0;
  const endpoint = '/staff/messages';
  function accept(next: Inbox) {
    const key = next.active?.id + '|' + (next.active?.draft || '');
    if (key !== activeDraft) {
      reply = next.active?.draft || '';
      activeDraft = key;
    }
    inbox = next;
    offline = false;
  }
  async function refresh(selected?: string) {
    if ((busy || document.hidden) && !selected) return;
    const id = ++pollId;
    try {
      const next = await request<Inbox>(endpoint + '?thread=' + (selected || thread?.id || ''));
      if (id !== pollId) return;
      accept(next);
      if (selected) {
        error = '';
        if (next.active?.unread) await act('read');
      }
    } catch {
      offline = true;
    }
  }
  onMount(() => {
    accept(inbox);
    const timer = setInterval(refresh, 1750);
    return () => clearInterval(timer);
  });
  async function act(action: string) {
    if (!thread || (busy && action !== 'claim')) return;
    const id = ++pollId;
    const details = { thread: thread.id, revision: thread.revision, action, body: reply };
    busy = action;
    error = '';
    try {
      const result = await request<Inbox>(endpoint, details);
      if (id !== pollId) return;
      accept(result);
      if (action === 'reply' || action === 'discard') reply = '';
    } catch (e) {
      error = issue(e);
    } finally {
      if (id === pollId) busy = '';
    }
  }
</script>

<svelte:head><title>Inbox · Kiln Club</title></svelte:head>
<div class="row title">
  <h1>Shared inbox</h1>
  {#if unread}<span class="tag low">{unread} unread</span>{/if}
</div>
{#if offline}<p class="error" role="status">
    Connection interrupted. Retrying… <a class="link" href="/demo">Sign in again</a>
  </p>{/if}
{#if thread}
  <div class="workspace">
    <aside>
      <span class="eyebrow">Conversations</span>
      {#each inbox.threads as t (t.id)}
        <button
          class={['preview', { active: t.id === thread.id }]}
          disabled={!!busy}
          onclick={() => refresh(t.id)}
        >
          <div class="split">
            <strong>{t.name}</strong>{#if t.unread}<span class="dot" aria-label="Unread"></span>{/if}
          </div>
          <p>{t.preview}</p>
          <small>{modeLabels[t.mode]}</small>
        </button>
      {/each}
    </aside>
    <div class="thread">
      <div class="head">
        <div class="split">
          <h3>{thread.name}</h3>
          {#if thread.mode === 'resolved'}
            <button class="link" disabled={!!busy} onclick={() => act('reopen')}>
              <RotateCcw size={15} />Reopen
            </button>
          {:else}
            <button class="link" disabled={!!busy} onclick={() => act('resolve')}>
              <Check size={17} />Resolve
            </button>
          {/if}
        </div>
        <div class="row info">
          <img width="50" height="46" src={picture(thread.kind)} alt="" />
          <div>
            <strong>{catalog[thread.kind].title}</strong>
            <small>{dateLabel(thread.day)} · {timeLabel(thread.time)} PT</small>
          </div>
        </div>
      </div>
      <div class="controls">
        <div class="row">
          <span class={['tag', { low: thread.mode === 'queue' }]}>{modeLabels[thread.mode]}</span>
          {#if thread.note}<small>{thread.note}</small>{/if}
        </div>
        {#if thread.mode !== 'resolved'}
          <div class="row tools">
            {#if thread.mode !== 'claimed' || thread.pending || busy === 'suggest' || busy === 'assign'}
              <button class="btn small dark" onclick={() => act('claim')}>
                <UserRound size={16} />{thread.mode === 'ai' || thread.pending || busy
                  ? 'Take over'
                  : 'Claim'}
              </button>
            {/if}
            {#if inbox.available}
              {#if latest?.sender === 'guest' && !thread.draft && thread.mode !== 'ai'}
                <button class="btn small outline" disabled={!!busy} onclick={() => act('suggest')}>
                  <Sparkles size={15} />{busy === 'suggest' ? 'Checking…' : 'Suggest a reply'}
                </button>
              {/if}
              {#if thread.mode !== 'ai'}
                <button
                  class="btn small outline"
                  disabled={!!busy || !!thread.draft}
                  onclick={() => act('assign')}
                >
                  <Sparkles size={15} />{busy === 'assign' ? 'Checking…' : 'Assign to AI'}
                </button>
              {/if}
            {:else}<small>AI unavailable · Reply as staff</small>{/if}
          </div>
        {/if}
      </div>
      <div class="history"><Transcript staff messages={inbox.messages} /></div>
      {#if error}<p role="alert" class="error">{error}</p>{/if}
      {#if thread.mode !== 'resolved'}
        <form
          onsubmit={(e) => {
            e.preventDefault();
            if (reply.trim()) act('reply');
          }}
        >
          {#if thread.draft}
            <div class="split draft">
              <div>
                <strong>Private draft</strong><small class="row">
                  <BookOpen size={14} /> FAQ · {thread.source}
                </small>
              </div>
              <button type="button" class="link" disabled={!!busy} onclick={() => act('discard')}>
                <X size={16} />Discard
              </button>
            </div>
          {/if}
          <textarea
            aria-label="Staff reply"
            placeholder="Reply as staff…"
            bind:value={reply}
            rows="2"
            maxlength="800"
            required></textarea>
          <div class="split">
            <small>
              {thread.mode === 'ai'
                ? 'Sending takes over from AI.'
                : 'Replies appear in the guest’s chat.'}
            </small>
            <button class="btn small" disabled={!!busy || !reply.trim()}>
              <Send size={16} />Send reply
            </button>
          </div>
        </form>
      {:else}
        <p class="notice">Resolved · A new guest message reopens this conversation for staff.</p>
      {/if}
    </div>
  </div>
{:else}
  <div class="panel empty">
    <InboxIcon size={38} />
    <h2>No conversations yet</h2>
    <p class="muted">
      Open the guest view, choose <strong>Message the studio</strong> and ask “Is clay included?” Your question
      will appear here.
    </p>
    <a href="/" class="btn" target="_blank" rel="noopener">Open guest view <ArrowUpRight size={18} /></a>
  </div>
{/if}

<style>
  .title {
    margin-bottom: 24px;
    gap: 16px;
  }
  .empty {
    padding: 64px 20px;
    display: grid;
    justify-items: center;
    gap: 20px;
    text-align: center;
  }
  .empty p {
    max-width: 420px;
  }
  .workspace {
    display: grid;
    grid-template-columns: minmax(245px, 30%) 1fr;
    border: 1px solid var(--line);
    border-radius: 20px;
    overflow: hidden;
    background: #fffdf8;
    height: clamp(605px, calc(100dvh - 245px), 840px);
  }
  aside {
    background: #f6f0e6;
    padding: 18px 14px;
    border-right: 1px solid var(--line);
    overflow-y: auto;
  }
  .eyebrow {
    margin: 5px 10px 18px;
  }
  .preview {
    display: grid;
    text-align: left;
    padding: 16px;
    border-radius: 13px;
    width: 100%;
    gap: 5px;
    min-width: 0;
    border: 1px solid transparent;
    grid-template-columns: minmax(0, 1fr);
  }
  .preview:hover {
    background: #eee6db;
  }
  .preview.active {
    background: var(--paper);
    border-color: #cabda9;
  }
  .preview strong,
  .preview p {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .preview p {
    font-size: 14px;
    color: var(--muted);
  }
  .dot {
    display: block;
    background: var(--red);
    width: 9px;
    height: 9px;
    border-radius: 50%;
    flex: none;
  }
  .preview small {
    font-size: 12px;
    color: var(--rust);
    font-weight: 650;
  }
  .thread {
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
  }
  .head,
  .controls,
  form {
    padding: 18px 24px;
    border-bottom: 1px solid var(--line);
  }
  .head h3 {
    overflow-wrap: anywhere;
  }
  .info {
    margin-top: 12px;
    font-size: 14px;
  }
  .info img {
    border-radius: 8px;
    object-fit: cover;
  }
  .info small {
    display: block;
    font-size: 13px;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    justify-content: space-between;
    padding-block: 13px;
  }
  .controls small {
    font-size: 13px;
  }
  .controls .row {
    flex-wrap: wrap;
    gap: 7px;
  }
  .history {
    display: flex;
    flex: 1;
    min-height: 125px;
    overflow: auto;
    flex-direction: column;
  }
  form {
    border-top: 1px solid var(--line);
    border-bottom: none;
    display: grid;
    gap: 10px;
  }
  .draft {
    background: #f8eccb;
    border-radius: 10px;
    padding: 10px 14px;
    font-size: 14px;
  }
  .draft small {
    font-size: 13px;
  }
  form .btn {
    white-space: nowrap;
  }
  @media (max-width: 930px) {
    .workspace {
      grid-template-columns: 30% 1fr;
      height: auto;
    }
    .thread {
      min-height: 610px;
    }
    .head,
    .controls,
    form {
      padding: 15px;
    }
    .history {
      flex: auto;
      height: 270px;
    }
  }
  @media (max-width: 720px) {
    .workspace {
      display: block;
    }
    aside {
      display: flex;
      gap: 8px;
      padding: 10px;
      overflow: auto;
    }
    .eyebrow {
      display: none;
    }
    .preview {
      flex: none;
      width: 195px;
      padding: 9px;
      gap: 1px;
      font-size: 14px;
    }
    .info {
      margin-top: 8px;
    }
    .tools .btn {
      font-size: 12px;
      padding: 7px 10px;
    }
    .controls .row {
      gap: 5px;
    }
    form small {
      font-size: 12px;
    }
    .draft {
      gap: 5px;
    }
    .thread {
      min-height: 0;
    }
  }
</style>
