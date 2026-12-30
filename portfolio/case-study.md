# Kiln Club · Workshop booking and guest support

**Independent portfolio project** for a fictional ceramics studio. Designed and built with SvelteKit, TypeScript, SQLite and a local NLP.js classifier.

[Watch the full walkthrough](kiln-club.mp4) · [Try the app locally](../README.md#run-locally) · [Inspect the test report](faq-results.md)

![Friday’s featured workshop and the rest of the studio schedule](cover.png)

## Who gets the last seat?

Imagine two people opening a pottery class on their phones. Both see one spot left. The studio owner needs the booking page and the class list to agree, even when the forms arrive together.

The guest sees the price, instructor, time and availability before entering any details. A reservation takes one form and no account. SQLite checks the seat count and records the reservation in one transaction. The successful guest gets a [calendar download](sample.ics). The other guest sees the full class and a link to other workshops.

In the concurrency test, two independent database connections attempted the last seat. Exactly one reservation succeeded. Refreshing the confirmation kept that booking, and cancelling it put one seat back on the schedule.

[Watch both guests book](booking.mp4) · [Mobile layout](mobile.png) · [Booking confirmation](confirmation.png) · [Weekly staff schedule](schedule.png)

![Two guests see a confirmation and a full workshop after submitting together](final-seat.png)

## When should a person step in?

A guest asks “Is clay included?” The staff member can answer personally, inspect a private draft, or assign the conversation to the assistant. The local model selects a topic. The studio controls the wording of any automatic reply.

![Guest gets a labeled reply while staff see the exact FAQ source](assistant.png)

“Can you move my booking to Saturday?” requires a person. The inbox keeps the transcript and the class together. A person claims the conversation and picks up where the assistant stopped. The original reservation stays in place.

![Staff answer a scheduling request in the same conversation](handoff.png)

[Watch the 22-second handoff](inbox.mp4) · [Read every test message and timing](faq-results.md)

## What the tests showed

On twelve synthetic questions, the assistant used the correct approved answer **6 out of 6** times and escalated **6 out of 6** staff cases. It sent **zero** incorrect automatic messages in this set. Separate tests covered timeouts, private drafts and a staff takeover while a reply was pending.

These are demo measurements. No real studio, customer data, revenue or support savings are represented.

## Listing copy

**Kiln Club · Bookings and AI-assisted chat**

Full-stack developer · Svelte · TypeScript · SQLite · AI integration · Responsive design

I built a ceramics studio demo where guests reserve a workshop on mobile and ask questions in the same visit. Staff manage attendance and choose which questions the assistant may answer. Watch two guests compete for the last seat, then see a staff member take over a rescheduling request with the full conversation intact.

[1000 × 750 cover](cover-1000x750.png) · [1280 × 769 cover](cover-1280x769.png) · [Visual credits](image-prompts.md)