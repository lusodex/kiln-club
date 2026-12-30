<script lang="ts">
  import type { PageProps } from './$types';
  import { enhance } from '$app/forms';
  let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Approved FAQs · Kiln Club</title></svelte:head>
<section class="flow">
  <h1>Approved FAQs</h1>
  <p class="muted">
    These answers appear on the public site. The local AI can select an approved answer and send it word
    for word. Uncheck a topic to send those questions to staff.
  </p>
  {#each data.entries as entry}
    <form
      method="POST"
      class="panel flow"
      {@attach (el) =>
        enhance(
          el,
          () =>
            async ({ update }) =>
              update({ reset: false })
        ).destroy}
    >
      <input type="hidden" name="topic" value={entry.topic} />
      <label>
        <strong>{entry.question}</strong><textarea
          name="answer"
          rows="3"
          maxlength="400"
          required
          value={entry.answer}></textarea>
      </label>
      <div class="split">
        <label class="row">
          <input type="checkbox" name="enabled" checked={!!entry.enabled} />Approved
        </label>
        <button class="btn small">Save answer</button>
      </div>
      {#if form?.topic === entry.topic}
        {#if form.error}<p class="error">{form.error}</p>{:else}<p role="status" class="notice">
            FAQ updated
          </p>{/if}
      {/if}
    </form>
  {/each}
</section>

<style>
  section {
    max-width: 820px;
    margin-inline: auto;
  }
  strong {
    font-size: 18px;
  }
  label {
    gap: 12px;
  }
</style>
