<script lang="ts">
  import {
    ArrowRight,
    ArrowUpRight,
    CalendarCheck,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Download,
    MapPin,
    Menu,
    MessageCircle,
    Plus,
    X
  } from '@lucide/svelte';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import {
    catalog,
    dateLabel,
    range,
    picture,
    seatLabel,
    location,
    type Workshop
  } from '#lib/classes.ts';
  import Brand from '#lib/Brand.svelte';
  import Seal from '#lib/Seal.svelte';
  import Booking from '#lib/Booking.svelte';
  import Details from '#lib/Details.svelte';
  import GuestChat from '#lib/GuestChat.svelte';
  import Modal from '#lib/Modal.svelte';

  let { data, form }: PageProps = $props();
  let menu = $state(false),
    showBookings = $state(false),
    filter = $state('All types'),
    offset = $state(0);
  let classes = $derived(form?.classes ?? data.classes);
  let selected = $derived<Workshop | null>(classes.find((w) => w.id === form?.workshop) ?? null);
  let chat = $state('');
  let width = $state(1200);
  let active = $derived(page.url.hash || '#workshops');
  let confirmation = $derived(data.confirmation);
  let featured = $derived(classes[0]);
  let booked = $derived(classes.filter((w) => w.booking));
  let upcoming = $derived(
    classes.slice(1).filter((w) => filter === 'All types' || catalog[w.kind].type === filter)
  );
  let count = $derived(width <= 620 ? 1 : width <= 940 ? 2 : 3);
  let last = $derived(Math.max(0, upcoming.length - count));
  let index = $derived(Math.min(last, offset));
  let topic = $derived(chat || confirmation?.workshop || featured?.id);
  let context = $derived(classes.find((w) => w.id === topic) || confirmation);
  function message(id = confirmation?.workshop || featured?.id) {
    selected = null;
    showBookings = false;
    menu = false;
    chat = id;
  }
  function open(w: Workshop) {
    selected = w;
  }
  function move(step: number) {
    offset = index + step < 0 ? last : index + step > last ? 0 : index + step;
  }
  const links = [
    ['Workshops', '#workshops'],
    ['Our studio', '#studio'],
    ['FAQs', '#faqs']
  ];
  $effect(() => {
    if (confirmation) {
      selected = null;
      showBookings = false;
    }
  });
</script>

<svelte:window
  bind:innerWidth={width}
  onkeydown={(e) => {
    if (e.key === 'Escape') menu = false;
  }}
/>
<svelte:head>
  <title>{confirmation ? 'Your booking' : 'Pottery workshops'} · Kiln Club</title>
  <meta
    name="description"
    content="Book a hands-on pottery workshop in Portland, from beginner wheel throwing to handbuilt mugs and glazing. Meet the artists at Kiln Club."
  />
</svelte:head>
{#snippet messageButton(outline = true)}
  <button
    class={['btn contact', { outline }]}
    disabled={!confirmation && !featured}
    onclick={() => message()}
  >
    <MessageCircle size={19} /><span>Message<span class="hide-small">&nbsp;the studio</span></span>
  </button>
{/snippet}
<header>
  <div class="wrap bar split">
    <Brand />
    <nav class={{ open: menu }}>
      {#each links as link}
        <a
          class={{ active: !confirmation && active === link[1] }}
          href={'/' + link[1]}
          onclick={() => (menu = false)}
        >
          {link[0]}
        </a>
      {/each}
      {#if booked.length}
        <button
          onclick={() => {
            menu = false;
            showBookings = true;
          }}
        >
          My bookings ({booked.length})
        </button>
      {/if}
    </nav>
    <div class="row actions">
      {@render messageButton()}
      <button
        class="toggle circle"
        aria-label="Menu"
        aria-expanded={menu}
        onclick={() => (menu = !menu)}
      >
        {#if menu}<X />{:else}<Menu size={20} />{/if}
      </button>
    </div>
  </div>
</header>
<main class="wrap">
  {#if confirmation}
    <section class="confirmed">
      <img src={picture(confirmation.kind)} alt={catalog[confirmation.kind].alt} />
      <div class="flow">
        <div class="eyebrow">
          <Check size={19} />{confirmation.cancelled ? 'Reservation cancelled' : 'Booking confirmed'}
        </div>
        <h1>{confirmation.cancelled ? 'Seat released' : 'You’re on the list!'}</h1>
        <div>
          <h3>{catalog[confirmation.kind].title}</h3>
          <p class="muted">
            {confirmation.name} · 1 seat · ${confirmation.price}{confirmation.cancelled
              ? ''
              : ' due at the studio'}
          </p>
        </div>
        <Details item={confirmation} />
        <div class="line"><MapPin size={20} />{location}</div>
        {#if !confirmation.cancelled}
          <a class="btn" data-sveltekit-reload download href={'/calendar/' + confirmation.id}>
            <Download size={18} />Add to calendar
          </a>
        {/if}
        {@render messageButton()}
        <a class="link" href="/">Back to workshops <ArrowRight size={17} /></a>
      </div>
    </section>
  {:else if featured}
    <section class="hero" id="workshops">
      <div class="hero-art">
        <img
          class="hero-image"
          fetchpriority="high"
          src={picture(featured.kind)}
          alt={catalog[featured.kind].alt}
        />
        <Seal />
      </div>
      <div class="detail">
        <div class="eyebrow">
          <svg
            aria-hidden="true"
            width="25"
            height="25"
            viewBox="0 0 28 28"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
          >
            {#each Array(12) as _, i}<path d="M14 2v7.5" transform={'rotate(' + i * 30 + ' 14 14)'} />
            {/each}
          </svg>
          Next workshop
        </div>
        <h1>
          {#if featured.kind === 'wheel'}Wheel Throwing<br /><em>for Beginners</em>{:else}{catalog[
              featured.kind
            ].title}{/if}
        </h1>
        <Details item={featured} />
        <div class="price split rule">
          <div class="row">
            <strong class="serif">${featured.price}</strong><span class="muted">/ person</span>
          </div>
          {#if featured.booking}<span class="tag"><CalendarCheck size={16} />Reserved</span>
          {:else}<span class={['availability', { low: featured.seats <= 2 }]}>
              {seatLabel(featured.seats)}
            </span>{/if}
        </div>
        {#if featured.booking}
          <a class="btn large full" href={'/?booking=' + featured.booking}>
            View your booking <ArrowRight size={22} />
          </a>
        {:else if featured.seats}
          <button class="btn large full" onclick={() => open(featured)}>
            Reserve a seat <ArrowRight size={22} />
          </button>
        {:else}
          <a class="btn large full" href="#upcoming">See other workshops <ArrowRight size={22} /></a>
        {/if}
      </div>
    </section>
    <section class="list" id="upcoming">
      <div class="split section-head">
        <h2>Upcoming workshops</h2>
        <div class="row controls">
          <div class="filter">
            <select
              aria-label="Filter workshops by type"
              bind:value={filter}
              onchange={() => (offset = 0)}
            >
              {#each ['All types', 'Handbuilding', 'Glazing', 'Wheel throwing'] as type}<option>
                  {type}
                </option>{/each}
            </select>
            <ChevronDown size={16} />
          </div>
          <button
            class="circle"
            aria-label="Previous workshops"
            disabled={!last}
            onclick={() => move(-1)}
          >
            <ChevronLeft size={20} />
          </button>
          <button class="circle" aria-label="Next workshops" disabled={!last} onclick={() => move(1)}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div class="cards" aria-live="polite">
        {#each upcoming.slice(index, index + count) as item (item.id)}
          <button class="card" onclick={() => open(item)}>
            <div class="photo">
              <img src={picture(item.kind)} alt={catalog[item.kind].alt} />
              <div class="date">
                <span>{dateLabel(item.day, { month: 'short' })}</span>{item.day.slice(-2)}
              </div>
            </div>
            <div class="split">
              <small>{dateLabel(item.day, { weekday: 'long' })} · {range(item.time)} PT</small><strong>
                ${item.price}
              </strong>
            </div>
            <div class="split name">
              <h3>{catalog[item.kind].title}</h3>
              <ArrowUpRight size={22} />
            </div>
            <small>
              {item.booking ? 'Your seat is reserved' : seatLabel(item.seats)} · With {item.teacher}
            </small>
          </button>
        {:else}
          <p class="muted">
            No more dates in this category. <button class="link" onclick={() => (filter = 'All types')}>
              View all types
            </button>
          </p>
        {/each}
      </div>
    </section>
    <section class="studio" id="studio">
      <div class="flow">
        <div class="eyebrow"><MapPin size={18} />Portland, Oregon</div>
        <h2>Our studio</h2>
        <p>
          We’re a small ceramics studio tucked into a courtyard on Alder Lane. Pull up a stool, meet your
          neighbors and take a couple of hours to make something with your hands.
        </p>
        <p>We’ll fire your work for you. Come back in three weeks to pick up your finished piece.</p>
        <strong>{location}</strong>
        <button class="link" onclick={() => message()}>
          Message the studio <ArrowRight size={18} />
        </button>
      </div>
      <img
        src="/images/studio.webp"
        alt="Pottery wheels and a sunlit worktable at Kiln Club"
        loading="lazy"
      />
    </section>
    <section id="faqs" class="faqs">
      <h2>Frequently asked<br /> questions</h2>
      <div>
        {#each data.faqs as faq}
          <details>
            <summary>{faq.question}<Plus size={20} /></summary>
            <p>{faq.answer}</p>
          </details>
        {/each}
        <details>
          <summary>How do I pay?<Plus size={20} /></summary>
          <p>Reserve a seat online, then pay in person when you arrive at the studio.</p>
        </details>
      </div>
    </section>
  {:else}
    <section class="flow panel">
      <h1>No upcoming workshops</h1>
      <a href="/demo">Reset the demo schedule</a>
    </section>
  {/if}
</main>
<footer class="wrap split">
  <Brand />
  <small>Fictional ceramics studio · Portfolio demo</small>
  {#if data.owner}<a href="/demo" target="_blank" rel="noopener" class="link">
      Staff demo <ArrowUpRight size={16} />
    </a>{/if}
</footer>

{#if selected}
  <Booking
    item={selected}
    close={() => (selected = null)}
    message={() => message(selected?.id)}
    error={form?.workshop === selected.id ? form.error : undefined}
  />
{/if}
{#if chat && context}
  <GuestChat owner={data.owner} workshop={chat} item={context} close={() => (chat = '')} />
{/if}
{#if showBookings}
  <Modal title="My bookings" close={() => (showBookings = false)}>
    <div class="flow">
      <h2>My bookings</h2>
      {#each booked as b}
        <a class="split rule" href={'/?booking=' + b.booking} onclick={() => (showBookings = false)}>
          <div>
            <strong>{catalog[b.kind].title}</strong>
            <p>{dateLabel(b.day)} · {range(b.time)}</p>
          </div>
          <ArrowRight size={20} />
        </a>
      {/each}
    </div>
  </Modal>
{/if}

<style>
  header {
    border-bottom: 1px solid var(--line);
    position: relative;
    z-index: 3;
  }
  .bar {
    min-height: 91px;
  }
  nav {
    display: flex;
    align-items: center;
    gap: clamp(26px, 3.1vw, 54px);
    font-size: 15px;
    font-weight: 570;
  }
  nav a,
  nav button {
    padding: 9px 0;
    position: relative;
  }
  nav a:hover,
  nav button:hover,
  nav .active {
    color: var(--red);
  }
  nav .active:after {
    content: '';
    position: absolute;
    bottom: 1px;
    left: 0;
    width: 100%;
    height: 4px;
    border-top: 2.5px solid var(--red);
    border-radius: 50%;
    transform: rotate(-2deg);
  }
  .contact {
    border-color: #a39685;
    gap: 9px;
  }
  .toggle {
    display: none;
  }
  .hero,
  .confirmed {
    display: grid;
    grid-template-columns: 54% 1fr;
    gap: 6%;
    margin-block: clamp(34px, 3.25vw, 53px) clamp(60px, 5.3vw, 86px);
    align-items: center;
  }
  .hero-art {
    position: relative;
    align-self: stretch;
    min-height: clamp(435px, 35.8vw, 542px);
  }
  .hero-image,
  .confirmed img {
    object-fit: cover;
    width: 100%;
    height: 100%;
    border-radius: 22px;
  }
  .hero-image {
    position: absolute;
    inset: 0;
  }
  .hero-art :global(.stamp) {
    position: absolute;
    bottom: 6.5%;
    right: -5.6%;
    width: 20%;
    color: #572f1f;
    transform: rotate(11deg);
  }
  .detail {
    margin-right: 4%;
  }
  .detail .eyebrow {
    gap: 10px;
  }
  h1 {
    font-size: clamp(44px, 4.55vw, 67px);
    line-height: 1.025;
    letter-spacing: -0.044em;
    margin: 18px 0 26px;
  }
  h1 em {
    font-weight: 440;
    letter-spacing: -0.055em;
  }
  .price {
    margin-top: 24px;
    margin-bottom: 19px;
    padding-top: 17px;
  }
  .price .row {
    gap: 8px;
  }
  .price strong {
    font-size: 33px;
    font-weight: 550;
  }
  .price .muted {
    font-size: 15px;
  }
  .availability {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--green);
    font-size: 14px;
    font-weight: 650;
  }
  .availability:before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
  }
  .availability.low {
    color: var(--red);
  }
  .section-head {
    margin-bottom: 25px;
  }
  .filter {
    position: relative;
    margin-right: 9px;
  }
  .filter :global(svg) {
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
  }
  .filter select {
    display: block;
    appearance: none;
    border-radius: 25px;
    font-weight: 560;
    font-size: 14px;
    background: none;
    border: 1px solid var(--line);
    padding: 10px 40px 10px 18px;
    field-sizing: content;
    width: auto;
  }
  .filter select:hover {
    background: var(--soft);
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(18px, 2vw, 30px);
  }
  .card {
    text-align: left;
    align-self: start;
  }
  .photo {
    position: relative;
    aspect-ratio: 1.52;
    overflow: hidden;
    border-radius: 18px;
    margin-bottom: 16px;
  }
  .photo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.5s;
  }
  .card:hover img {
    transform: scale(1.04);
  }
  .card:hover h3 {
    color: var(--red);
  }
  .date {
    position: absolute;
    top: 16px;
    left: 16px;
    background: var(--paper);
    padding: 9px;
    width: 56px;
    text-align: center;
    border-radius: 12px;
    line-height: 1;
    font-size: 23px;
    font-weight: 630;
  }
  .date span {
    display: block;
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin-bottom: 4px;
    color: var(--red);
    font-weight: 750;
  }
  .card .name {
    margin: 5px 0 7px;
  }
  .card strong {
    font-weight: 660;
  }
  .studio,
  .faqs {
    display: grid;
    grid-template-columns: 1fr 1.12fr;
    align-items: center;
    gap: 8%;
    border-top: 1px solid var(--line);
    margin-top: 76px;
    padding-top: 72px;
  }
  .studio img {
    object-fit: cover;
    width: 100%;
    border-radius: 20px;
    min-height: 330px;
  }
  .studio p,
  .faqs p {
    color: var(--muted);
    line-height: 1.7;
  }
  .faqs {
    align-items: start;
  }
  details {
    border-bottom: 1px solid var(--line);
  }
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-weight: 580;
    padding: 20px 0;
    font-size: 18px;
  }
  details:first-child summary {
    padding-top: 5px;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  details[open] :global(svg) {
    transform: rotate(45deg);
  }
  details p {
    margin-bottom: 20px;
  }
  footer {
    border-top: 1px solid var(--line);
    padding: 35px 0;
    margin-top: 80px;
    flex-wrap: wrap;
  }
  .confirmed {
    grid-template-columns: 1fr 1fr;
    max-width: 1060px;
    margin-inline: auto;
  }
  .confirmed h1 {
    margin: 0 0 5px;
  }
  .confirmed .link {
    justify-self: center;
  }
  @media (max-width: 1100px) {
    .detail {
      margin-right: 0;
    }
    .hero {
      grid-template-columns: 52% 1fr;
    }
    .bar {
      min-height: 80px;
    }
    .hero-art {
      min-height: 401px;
    }
    h1 {
      margin: 15px 0 20px;
    }
    .price {
      margin: 20px 0 16px;
    }
  }
  @media (max-width: 940px) {
    .cards {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .hero {
      gap: 5%;
      grid-template-columns: 49% 1fr;
    }
    .hero-art :global(.stamp) {
      width: 27%;
    }
    .toggle {
      display: flex;
    }
    nav {
      display: none;
    }
    nav.open {
      display: grid;
      gap: 8px;
      justify-items: start;
      position: absolute;
      background: var(--paper);
      left: 0;
      top: 100%;
      padding: 10px 5% 25px;
      border-bottom: 1px solid var(--line);
      width: 100%;
      box-shadow: 0 10px 15px #30271f09;
    }
    .confirmed {
      grid-template-columns: 40% 1fr;
    }
  }
  @media (max-width: 760px) {
    .bar {
      min-height: 73px;
      gap: 4px;
    }
    .hero,
    .confirmed,
    .studio,
    .faqs {
      grid-template-columns: 1fr;
      gap: 28px;
    }
    .hero,
    .confirmed {
      margin: 22px auto 46px;
      max-width: 550px;
    }
    .confirmed img {
      height: 185px;
    }
    .hero-art {
      min-height: 0;
      aspect-ratio: 1.68;
    }
    .hero-image {
      border-radius: 17px;
      object-position: 50% 53%;
    }
    .hero-art :global(.stamp) {
      width: 24%;
      max-width: 107px;
      right: 3%;
      bottom: -13%;
    }
    h1 {
      font-size: clamp(40px, 10.8vw, 51px);
      margin: 12px 0 19px;
    }
    .detail .eyebrow :global(svg) {
      width: 21px;
      height: 21px;
    }
    .studio,
    .faqs {
      margin-top: 44px;
      padding-top: 44px;
    }
    .studio img {
      min-height: 0;
    }
    .faqs br {
      display: none;
    }
    footer {
      margin-top: 45px;
      padding: 25px 0;
    }
    footer small {
      order: 3;
      width: 100%;
    }
    .section-head {
      flex-wrap: wrap;
    }
  }
  @media (max-width: 620px) {
    .cards {
      grid-template-columns: 1fr;
    }
    header .hide-small {
      display: none;
    }
    .actions {
      gap: 7px;
    }
    header .contact {
      min-height: 38px;
      padding: 8px 12px;
      gap: 6px;
      font-size: 13px;
    }
    .price {
      margin: 18px 0 15px;
      padding-top: 15px;
    }
    .price strong {
      font-size: 29px;
    }
    .section-head {
      margin-bottom: 16px;
    }
    .controls {
      width: 100%;
    }
    .filter {
      margin-right: auto;
    }
    .filter select {
      padding-block: 8px;
    }
    .card .photo {
      border-radius: 14px;
    }
    .hero {
      gap: 22px;
    }
  }
</style>
