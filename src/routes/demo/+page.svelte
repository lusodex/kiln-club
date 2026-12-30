<script lang="ts">
  import { ArrowRight, CalendarDays, Inbox, KeyRound, RotateCcw } from '@lucide/svelte';
  import Brand from '#lib/Brand.svelte';
  import type { PageProps } from './$types';
  let { data, form }: PageProps = $props();
  let reset = $state(false);
</script>

<svelte:head><title>Private demo · Kiln Club</title></svelte:head>
<main class="centered">
  <Brand />
  <section class="flow panel">
    {#if data.pass}
      <span class="eyebrow"><KeyRound size={18} />One-time pass</span>
      <h1>Join as a guest</h1>
      <p>
        Try booking the same class as another guest. Their studio team can see what you send and book.
        Use fictional details.
      </p>
      <small>
        This will switch this browser to the invited studio. Open the link in a separate browser profile
        if you want to keep your first guest session.
      </small>
      <form method="POST" action="?/join">
        <input type="hidden" name="pass" value={data.pass} />
        <button class="btn full">Enter studio <ArrowRight size={18} /></button>
      </form>
    {:else if data.owner}
      <span class="eyebrow"><KeyRound size={18} />Private workspace</span>
      <h1>Staff demo</h1>
      <p>
        Run your own copy of Kiln Club. You’ll see sample reservations and messages from this browser or
        guests you invite.
      </p>
      <p class="muted smalltext">
        Keep the guest tab open. Ask “Is clay included?” there, then choose <strong>Assign to AI</strong> in
        the inbox. Ask to move to Saturday to see the handoff.
      </p>
      {#if data.signed}
        <a class="btn" href="/staff"><CalendarDays size={18} />Weekly schedule</a>
        <a class="btn outline" href="/staff/inbox"><Inbox size={18} />Shared inbox</a>
      {:else}
        <form method="POST" class="flow" action="?/login">
          <input type="hidden" name="ticket" value={data.ticket} />
          <button class="btn" name="view" value="calendar">
            <CalendarDays size={18} />Sign in to schedule
          </button>
          <button class="btn outline" name="view" value="inbox">
            <Inbox size={18} />Sign in to inbox
          </button>
        </form>
        <small>One-time staff pass · Valid for 10 minutes in this browser</small>
      {/if}
      <div class="rule">
        {#if reset}
          <form method="POST" action="?/reset" class="flow">
            <p>
              Delete all bookings, messages, staff access and FAQ edits in this demo? Invited guests will
              lose access.
            </p>
            <button class="btn">Reset this studio</button>
            <button type="button" onclick={() => (reset = false)}>Keep my demo</button>
          </form>
        {:else}
          <button class="link" onclick={() => (reset = true)}><RotateCcw size={16} />Reset demo</button>
        {/if}
      </div>
    {:else}
      <h1>Guest access</h1>
      <p>Only the owner of this demo can sign in to the studio.</p>
    {/if}
    {#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
  </section>
  <a class="link" href="/">Return to workshops <ArrowRight size={17} /></a>
</main>
