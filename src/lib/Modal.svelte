<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { X } from '@lucide/svelte';
  let {
    title,
    close,
    children,
    chat = false
  }: { title: string; close: () => void; children: Snippet; chat?: boolean } = $props();
  let dialog: HTMLDialogElement;
  onMount(() => {
    dialog.showModal();
    return () => dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  aria-label={title}
  class={{ chat }}
  oncancel={close}
  onclick={(e) => {
    if (e.target === dialog) close();
  }}
>
  <div class="surface">
    <button type="button" class="circle close" aria-label="Close" onclick={close}>
      <X size={19} />
    </button>
    {@render children()}
  </div>
</dialog>

<style>
  dialog {
    position: fixed;
    background: var(--paper);
    color: var(--ink);
    border: 0;
    border-radius: 23px;
    padding: 0;
    max-width: min(510px, calc(100vw - 28px));
    width: 100%;
    max-height: 92dvh;
    box-shadow: 0 18px 72px #30190825;
    overscroll-behavior: contain;
  }
  dialog[open] {
    animation: appear 0.2s ease-out;
  }
  dialog::backdrop {
    background: #20150c73;
    backdrop-filter: blur(3px);
  }
  .surface {
    padding: 34px;
    position: relative;
  }
  .close {
    position: absolute;
    top: 16px;
    right: 16px;
    width: 36px;
    height: 36px;
    background: var(--paper);
    z-index: 1;
  }
  .chat {
    margin: auto 24px 24px auto;
    width: 425px;
  }
  .chat .surface {
    padding: 0;
  }
  .chat::backdrop {
    background: #2718082e;
    backdrop-filter: none;
  }
  @keyframes appear {
    from {
      opacity: 0;
      transform: translateY(9px);
    }
  }
  @media (max-width: 600px) {
    .surface {
      padding: 25px 20px;
    }
    .chat {
      margin: auto auto 14px;
    }
  }
</style>
