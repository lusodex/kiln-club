<script lang="ts">
  import { enhance } from '$app/forms';
  import { onMount } from 'svelte';
  import { refreshAll } from '$app/navigation';
  import { ChevronLeft, ChevronRight, Plus, Users, Link, Copy, Check } from '@lucide/svelte';
  import { catalog, dateLabel, timeLabel, range, picture, type Kind } from '#lib/classes.ts';
  import Modal from '#lib/Modal.svelte';
  import type { PageProps } from './$types';
  let { data, form }: PageProps = $props();
  let adding = $state(false),
    kind = $state<Kind>('wheel'),
    confirming = $state(''),
    copied = $state(false);
  let selected = $derived(data.classes.find((w) => w.id === data.focus) || data.classes[0]);
  let roster = $derived(data.attendees.filter((a) => a.workshop === selected?.id));
  let invitation = $derived(form?.link);
  const dayFormat = { month: 'short', day: 'numeric' } as const;
  let newDay = $derived(data.days.find((d) => d > data.today) || data.today);
  onMount(() => {
    const refresh = () => {
      if (!document.hidden && !adding && !confirming) refreshAll();
    };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  });
  async function copy() {
    try {
      await navigator.clipboard.writeText(invitation!);
      copied = true;
    } catch {
      document.querySelector<HTMLInputElement>('#invitation')?.select();
    }
  }
</script>

<svelte:head><title>Weekly schedule · Kiln Club</title></svelte:head>
<div class="split heading">
  <h1>Weekly schedule</h1>
  <div class="row">
    <form method="POST" action="?/invite" {@attach (el) => enhance(el).destroy}>
      <button class="btn outline"><Link size={17} />Guest pass</button>
    </form>
    <button class="btn" onclick={() => (adding = true)}><Plus size={18} />Add session</button>
  </div>
</div>
<div class="split dates">
  <h3>
    {dateLabel(data.days[0], dayFormat)} – {dateLabel(data.days[6], { ...dayFormat, year: 'numeric' })}
  </h3>
  <div class="row">
    <a class="btn outline small" href={'/staff?week=' + data.today}>Today</a>
    <a class="circle" aria-label="Previous week" href={'/staff?week=' + data.prev}>
      <ChevronLeft size={18} />
    </a>
    <a class="circle" aria-label="Next week" href={'/staff?week=' + data.next}>
      <ChevronRight size={18} />
    </a>
  </div>
</div>
<section class="calendar" aria-label="Weekly calendar">
  {#each data.days as day}
    <div class="day">
      <div class={['day-name', { today: day === data.today }]}>
        {dateLabel(day, { weekday: 'short' })}<strong>{Number(day.slice(-2))}</strong>
      </div>
      <div class="sessions">
        {#each data.classes.filter((w) => w.day === day) as w}
          <a
            class={['session', { active: w.id === selected?.id }]}
            href={'/staff?week=' + day + '&id=' + w.id}
            data-sveltekit-noscroll
          >
            <small>{timeLabel(w.time)}</small>
            <strong>{catalog[w.kind].title}</strong>
            <span class="row"><Users size={14} />{w.capacity - w.seats}/{w.capacity}</span>
          </a>
        {:else}<span class="empty">—</span>{/each}
      </div>
    </div>
  {/each}
</section>
<small>All times are Pacific · Each session lasts two hours.</small>
{#if selected}
  <section class="panel roster">
    <div class="split info">
      <div class="row">
        <img width="82" height="75" src={picture(selected.kind)} alt="" />
        <div>
          <h3>{catalog[selected.kind].title}</h3>
          <p class="muted smalltext">
            {dateLabel(selected.day)} · {range(selected.time)} · {selected.teacher}
          </p>
        </div>
      </div>
      <span class="tag">{roster.length} of {selected.capacity} booked</span>
    </div>
    {#if form?.cancelled}<p class="notice" role="status">
        Reservation cancelled. The seat is available again.
      </p>{/if}
    {#if form?.error && !form.adding}<p role="alert" class="error">{form.error}</p>{/if}
    {#each roster as a}
      <div class="split person">
        <div><strong>{a.name}</strong><small>{a.email}</small></div>
        <button
          class="link"
          aria-label={'Cancel reservation for ' + a.name}
          onclick={() => (confirming = a.id)}
        >
          Cancel
        </button>
      </div>
      {#if confirming === a.id}
        <Modal title="Cancel reservation" close={() => (confirming = '')}>
          <form
            class="flow"
            method="POST"
            action="?/cancel"
            {@attach (el) =>
              enhance(el, () => async ({ update }) => {
                confirming = '';
                await update();
              }).destroy}
          >
            <h2>Release this seat?</h2>
            <p>
              Cancel {a.name}’s reservation for {catalog[selected.kind].title} on {dateLabel(
                selected.day
              )}. Another guest can book it immediately.
            </p>
            <input type="hidden" name="id" value={a.id} />
            <button class="btn">Cancel reservation</button>
            <button type="button" onclick={() => (confirming = '')}>Keep booking</button>
          </form>
        </Modal>
      {/if}
    {:else}<p class="muted">No reservations yet.</p>{/each}
  </section>
{:else}<p class="panel roster">No sessions this week. Add a workshop or choose another week.</p>{/if}
{#if adding}
  <Modal title="Add session" close={() => (adding = false)}>
    <form
      method="POST"
      action="?/add"
      class="flow"
      {@attach (el) =>
        enhance(el, () => async ({ result, update }) => {
          if (result.type === 'redirect') adding = false;
          await update({ reset: false });
        }).destroy}
    >
      <h2>Add session</h2>
      <label>
        Workshop<select name="kind" bind:value={kind}>
          {#each Object.entries(catalog) as [key, item]}<option value={key}>{item.title}</option>{/each}
        </select>
      </label>
      <label>
        Instructor<input name="teacher" required maxlength="48" value={catalog[kind].teacher} />
      </label>
      <div class="two">
        <label>Date<input required name="day" type="date" min={data.today} value={newDay} /></label>
        <label>
          Start time (PT)<input name="time" required type="time" min="06:00" max="21:59" value="14:00" />
        </label>
        <label>
          Price ($)<input
            type="number"
            name="price"
            min="1"
            max="999"
            required
            value={catalog[kind].price}
          />
        </label>
        <label>Seats<input type="number" name="capacity" min="1" max="32" required value="8" /></label>
      </div>
      <small>Two-hour class · Pay in person</small>
      {#if form?.adding}<p role="alert" class="error">{form.error}</p>{/if}
      <button class="btn">Save session</button>
    </form>
  </Modal>
{/if}
{#if invitation}
  <Modal
    title="Guest pass"
    close={() => {
      invitation = undefined;
      copied = false;
    }}
  >
    <div class="flow">
      <h2>One-time guest pass</h2>
      <p>
        Open this link in a private window. You can try to book the last seat as two guests in the same
        studio.
      </p>
      <small>This pass expires after 10 minutes or one use. The second guest has no staff access.</small>
      <input
        id="invitation"
        aria-label="Invitation link"
        readonly
        value={invitation}
        onfocus={(e) => e.currentTarget.select()}
      />
      <button class="btn" onclick={copy}>
        {#if copied}<Check size={18} />Copied{:else}<Copy size={18} />Copy link{/if}
      </button>
    </div>
  </Modal>
{/if}

<style>
  .heading,
  .dates,
  .info {
    flex-wrap: wrap;
  }
  .dates {
    margin: 34px 0 17px;
  }
  .dates h3 {
    font-size: 24px;
  }
  .calendar {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    border-radius: 17px;
    overflow: hidden;
    border: 1px solid var(--line);
    margin-bottom: 9px;
    background: #fffdf8;
  }
  .day {
    border-right: 1px solid var(--line);
  }
  .day:last-child {
    border: none;
  }
  .day-name {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: var(--muted);
    font-size: 14px;
    border-bottom: 1px solid var(--line);
    padding: 11px 0;
  }
  .day-name strong {
    font-size: 18px;
    color: var(--ink);
  }
  .today,
  .today strong {
    background: var(--soft);
    color: var(--red);
  }
  .sessions {
    display: grid;
    gap: 6px;
    padding: 7px;
    min-height: 136px;
    align-content: start;
  }
  .empty {
    text-align: center;
    color: var(--line);
    padding-top: 40px;
  }
  .session {
    display: grid;
    gap: 6px;
    background: #f3eadb;
    padding: 11px;
    border-radius: 10px;
    font-size: 14px;
    line-height: 1.3;
  }
  .session:hover {
    background: #eadcc8;
  }
  .session small,
  .session span {
    font-size: 13px;
    gap: 5px;
    font-weight: 540;
    color: inherit;
  }
  .session.active {
    color: white;
    background: var(--red);
  }
  .roster {
    margin-top: 28px;
  }
  .info {
    margin-bottom: 22px;
  }
  .info img {
    border-radius: 12px;
    object-fit: cover;
  }
  .info .row {
    gap: 16px;
  }
  .person {
    border-top: 1px solid var(--line);
    padding: 14px 0;
  }
  .person:last-child {
    padding-bottom: 0;
  }
  .person small {
    margin-left: 18px;
    overflow-wrap: anywhere;
  }
  .person strong {
    overflow-wrap: anywhere;
  }
  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  @media (max-width: 960px) {
    .calendar {
      grid-template-columns: 1fr;
    }
    .day {
      display: grid;
      grid-template-columns: 76px auto;
      border-bottom: 1px solid var(--line);
      border-right: 0;
    }
    .day-name {
      border: none;
    }
    .sessions {
      min-height: 0;
      padding: 4px;
    }
    .empty {
      padding: 6px;
    }
    .session {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .session small,
    .session span {
      white-space: nowrap;
    }
    .person small {
      display: block;
      margin: 3px 0 0;
    }
  }
  @media (max-width: 600px) {
    .heading .btn {
      padding: 10px 12px;
    }
    .session {
      display: grid;
      grid-template-columns: 1fr auto;
    }
    .session strong {
      grid-column: span 2;
      grid-row: 1;
    }
    .dates {
      margin-top: 22px;
    }
    .dates h3 {
      font-size: 21px;
    }
    .two {
      grid-template-columns: 1fr;
    }
  }
</style>
