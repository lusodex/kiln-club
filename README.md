# Kiln Club

A self-directed booking and messaging demo for a fictional ceramics studio in Portland. Guests reserve a workshop on their phone and can ask a question before or after booking. The team runs a weekly calendar and can answer personally, review a suggested reply or delegate routine FAQ questions.

[Watch the 42-second walkthrough](https://lusodex.github.io/kiln-club/portfolio/kiln-club.mp4) · [Read the case study](portfolio/case-study.md) · [See the FAQ results](portfolio/faq-results.md)

> **Demo only.** Use the supplied fictional names and email addresses. Keep real customer information out of the demo.

![Kiln Club showing the last seat in a Friday wheel class and three upcoming workshops](portfolio/cover-1000x750.png)

## Run locally

Use Node.js 24.12 or later with npm. Run the following commands from this folder. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The first visit creates a private demo with a Friday wheel class, nine more sessions, fictional guests and five approved FAQs. Use the filled-in sample name and email. The guest experience takes no online payments and sends no email.

Each SQLite database supports up to 250 active studios. At capacity, requests for a new studio receive HTTP 503 until a studio expires after seven days or an owner resets one. Existing sessions and guest passes still work. To adjust the cap, change `maxStudios` in [studio.ts](src/lib/server/studio.ts).

For the built app, run `npm run build` and then `npm start`. The local server defaults to [127.0.0.1:3000](http://127.0.0.1:3000). Node 24 may print an experimental SQLite warning.

Git ignores local `.env` files. Set any `HOST`, `PORT`, or `ORIGIN` overrides in your shell before `npm start` and match `ORIGIN` to the URL you open in the browser.

## Try both sides

1. **Book the last seat.** Choose **Reserve a seat**, confirm and download the calendar event. Refresh the confirmation. The reservation stays the same. A [Sample calendar file](https://lusodex.github.io/kiln-club/portfolio/sample.ics) is included.
2. **Meet the team.** Open **Message the studio** and ask “Is clay included?” Open **Staff demo** from the chat or footer in a second tab. Choose **Sign in to inbox**. The default is staff only.
3. **Check a draft.** Select **Suggest a reply**. The answer and FAQ source are private until a person sends a reply. Edit and send it, or choose **Discard** to continue the automatic example.
4. **Hand off to staff.** Choose **Assign to AI**. Watch the approved answer appear in guest chat. Ask “Can you move my booking to Saturday?” The same thread returns to the queue with the booking unchanged. Select **Claim**, reply, then resolve or reopen it. Guests can also choose **Talk to staff** directly.
5. **Run the calendar.** Under **Schedule**, open a session to see attendees. Cancel a reservation to release its seat or add another class. Under **Approved FAQs**, edit the wording or uncheck a topic to send those questions to staff.

### Try two guests at once

Start with a fresh studio. On the staff page, use the settings button to open the demo controls in your running app. With the default production settings, the controls are at [127.0.0.1:3000/demo](http://127.0.0.1:3000/demo). **Reset demo** clears this studio and its passes. Refresh other open tabs after a reset.

From **Schedule**, choose **Guest pass**. Open the one-use link in a separate private browser window within 10 minutes. The two guests share seat counts. Each has a separate conversation, and the invited guest has no staff access. Open the last seat in both windows, then submit both forms. Only one guest receives a confirmation. [See the result](portfolio/final-seat.png).

## Verification

```sh
npm run check
npm test
npm run report
npm run build
npm run test:browser
```

- The server tests use Node’s test runner, in-memory SQLite and a temporary on-disk database. Two worker threads race independent SQLite connections for one seat. Other tests cover replay, cancellation, Pacific daylight saving changes, guest isolation, draft visibility, service failures and handoff during inference.
- `npm run report` exercises the local model and the automatic reply path on 12 synthetic messages. It replaces [the measured report](portfolio/faq-results.md).
- The Playwright test runs the built Node handler on a temporary loopback port. It covers a keyboard booking at 360 px, private calendars, direct staff requests, guest passes, chat across tabs, schedule changes, FAQ updates and reset. It uses an installed Edge browser by default. Set `KILN_BROWSER=chrome` to use installed Chrome.
- After a build, `npm run portfolio` uses the same isolated browser fixture to regenerate the screenshots, calendar sample and captioned videos. It uses Sharp and the packaged FFmpeg binary. The pointer and captions are added to captured browser states. See [image sources and generation prompts](portfolio/image-prompts.md).

## Handover

| Change | Where to look |
| --- | --- |
| Workshop names, instructor defaults, whole-dollar prices, studio address and time zone | [classes.ts](src/lib/classes.ts) |
| Initial schedule, fictional attendees, starter FAQ wording and calendar export | [studio.ts](src/lib/server/studio.ts) |
| Photography, fonts and color palette | [Workshop photos in `static/images/`](static/images/), [layout](src/routes/+layout.svelte), [styles](src/style.css) |
| Session checks and SQLite tables | [Request hook](src/hooks.server.ts), [database](src/lib/server/db.ts) |
| FAQ topics, training phrases and approval criteria | [Assistant](src/lib/server/assistant.ts), [inbox service](src/lib/server/chat.ts) |

Seed changes appear in newly created studios. Set `KILN_DB` to a writable database path to replace the default `kiln.sqlite`. The SvelteKit Node adapter needs a persistent filesystem.

### How it works

**Bookings.** A SvelteKit form action takes a SQLite write reservation with `BEGIN IMMEDIATE` before reading capacity. The transaction reuses an active booking for the same guest and workshop. A unique partial index enforces that rule. Only active reservations count toward capacity. The confirmation and UTC calendar download check the guest cookie. The studio schedule uses Pacific time throughout.

**Privacy.** Each new browser receives its own studio for seven days. The owner can exchange a one-time pass for a separate four-hour staff session. Staff and guest cookies are HTTP-only. A guest pass grants access to the shared workshops in one studio. The server checks ownership on messages, bookings and calendar files. The demo represents one staff identity. Replace the demo sign-in with real team accounts and add production retention, monitoring, abuse controls and backups before accepting real data.

**Optional AI.** No API key is required. A local NLP.js neural classifier selects among five approved topics. It receives the current eligible question and public FAQ entries. It has no booking tools. Unknown vocabulary, personal requests, mixed intents and low-confidence matches go to staff. The server uses approved wording for automatic sends. Staff can edit private drafts. Each studio has a 100-inference budget and a four-second deadline per attempt. Set `KILN_AI=off` before starting the server to use staff-only messaging.

**Delivery.** The server saves a guest message before inference. Each retry includes the same message ID. A second transaction checks the thread owner, revision, mode, latest message and current approval before storing a draft or answer. A takeover, a newer message, a closure or an FAQ edit invalidates stale work. The open chat and inbox poll about every two seconds. A failed inference leaves staff able to reply.
