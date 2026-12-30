<script lang="ts">
  import { enhance } from '$app/forms';
  import { ArrowRight, MessagesSquare } from '@lucide/svelte';
  import { catalog, seatLabel, picture, type Workshop } from './classes.ts';
  import Details from './Details.svelte';
  import Modal from './Modal.svelte';
  let {
    item,
    close,
    message,
    error
  }: { item: Workshop; close: () => void; message: () => void; error?: string } = $props();
  let reserving = $state(false);
  const detail = $derived(catalog[item.kind]);
</script>

<Modal title="Reserve a seat" {close}>
  <div class="flow">
    <div class="eyebrow">Workshop details</div>
    <div class="row">
      <img width="85" height="77" src={picture(item.kind)} alt="" />
      <div>
        <h3>{detail.title}</h3>
        <small>{seatLabel(item.seats)}</small>
      </div>
    </div>
    <p class="muted smalltext">{detail.description}</p>
    <Details {item} />
    {#if item.booking}
      <a class="btn" href={'/?booking=' + item.booking}>View your booking <ArrowRight size={18} /></a>
    {:else if item.seats}
      <form
        method="POST"
        action="/?/book"
        class="flow rule"
        {@attach (element) =>
          enhance(element, () => {
            reserving = true;
            return async ({ update }) => {
              reserving = false;
              await update({ reset: false });
            };
          }).destroy}
      >
        <input type="hidden" name="workshop" value={item.id} />
        <small>Demo details are filled in. Please use a fictional name and an @example.com email.</small>
        <label>
          Guest name<input name="name" required maxlength="64" autocomplete="off" value="Avery Moss" />
        </label>
        <label>
          Email<input
            type="email"
            name="email"
            autocomplete="off"
            maxlength="100"
            value="avery@example.com"
            required
          />
        </label>
        <div class="split"><strong>1 seat · ${item.price}</strong><small>Pay at the studio</small></div>
        {#if error}<p role="alert" class="error">{error}</p>{/if}
        <button class="btn large" disabled={reserving}>
          {reserving ? 'Reserving…' : 'Confirm reservation'}
          <ArrowRight size={20} />
        </button>
      </form>
    {:else}
      {#if error}<p role="alert" class="error">{error}</p>{:else}<p class="notice">
          This workshop is full. Message us about another date.
        </p>{/if}
      <a href="/#upcoming" class="btn" onclick={close}>See other workshops <ArrowRight size={18} /></a>
    {/if}
    <button class="link" onclick={message}><MessagesSquare size={18} />Message the studio</button>
  </div>
</Modal>

<style>
  img {
    border-radius: 13px;
    object-fit: cover;
  }
  .row {
    gap: 16px;
  }
  .link {
    justify-self: center;
  }
  h3 {
    margin-bottom: 5px;
  }
  form {
    gap: 14px;
  }
  .flow {
    gap: 15px;
  }
</style>
