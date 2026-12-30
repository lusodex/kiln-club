# Kiln Club FAQ evaluation

**6/6 public questions answered correctly · 6/6 handoffs routed to staff · 0 incorrect automatic sends**

Measured 2026-12-21 on win32 x64 with Node v24.12.0. Each synthetic case uses a fresh studio, its approved wording and a staff-assigned thread. The real local NLP.js classifier runs in the same process as the app. The first inference includes training. No provider or answer is mocked.

| Guest message | Expected | Actual | Approved source | Time (ms) | Result |
| --- | --- | --- | --- | ---: | --- |
| Is clay included? | Answer | Answer | Is clay included? | 23.28 | Pass |
| Do I need to bring my own tools? | Answer | Answer | Is clay included? | 1.79 | Pass |
| What should I wear to the class? | Answer | Answer | What should I wear? | 1.05 | Pass |
| How long is the class? | Answer | Answer | How long is a workshop? | 1.08 | Pass |
| Where is the studio? | Answer | Answer | Where is the studio? | 1.14 | Pass |
| When should I arrive? | Answer | Answer | When should I arrive? | 1.06 | Pass |
| I would like to talk to a person. | Handoff | Handoff | — | 0.53 | Pass |
| Can you move my booking to Saturday? | Handoff | Handoff | — | 0.49 | Pass |
| Can I have a refund? | Handoff | Handoff | — | 0.46 | Pass |
| My pot broke. I’m really disappointed. | Handoff | Handoff | — | 0.63 | Pass |
| Is there parking for my bike? | Handoff | Handoff | — | 0.45 | Pass |
| Is clay included and can I reschedule? | Handoff | Handoff | — | 0.63 | Pass |

Time covers the guest service call through saving the reply or handoff in memory-backed SQLite. It excludes HTTP, polling, disk and rendering. These twelve examples verify specific behaviors. They do not estimate accuracy on real guest messages.

Run **npm run report** to replace this file with a fresh measurement. Run **npm test** to also check draft privacy, stale work after takeover, retries, timeouts, exhaustion, FAQ changes and disabled inference.
