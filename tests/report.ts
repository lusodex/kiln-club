import { writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { guestSend, guestChat, inbox, staffAct } from '../src/lib/server/chat.ts';
import { newDemo, workshops } from '../src/lib/server/studio.ts';

process.env.KILN_DB = ':memory:';
if (process.env.KILN_AI === 'off') throw Error('Enable the local classifier for this evaluation.');
const questions = [
  ['Is clay included?', 'Is clay included?'],
  ['Do I need to bring my own tools?', 'Is clay included?'],
  ['What should I wear to the class?', 'What should I wear?'],
  ['How long is the class?', 'How long is a workshop?'],
  ['Where is the studio?', 'Where is the studio?'],
  ['When should I arrive?', 'When should I arrive?'],
  ['I would like to talk to a person.', null],
  ['Can you move my booking to Saturday?', null],
  ['Can I have a refund?', null],
  ['My pot broke. I’m really disappointed.', null],
  ['Is there parking for my bike?', null],
  ['Is clay included and can I reschedule?', null]
] as const;
let answered = 0,
  queued = 0,
  incorrect = 0;
const rows = [];
for (const [question, expected] of questions) {
  const guest = newDemo(),
    w = workshops(guest)[0];
  await guestSend(guest, w.id, { nonce: randomUUID(), body: 'Hello' });
  const session = inbox(guest.studio).active!;
  await staffAct(guest.studio, {
    action: 'reply',
    thread: session.id,
    revision: session.revision,
    body: 'How can I help?'
  });
  await staffAct(guest.studio, {
    action: 'assign',
    thread: session.id,
    revision: inbox(guest.studio).active!.revision
  });
  const start = performance.now();
  await guestSend(guest, w.id, { nonce: randomUUID(), body: question });
  const elapsed = performance.now() - start;
  const result = inbox(guest.studio);
  const sent = result.messages.filter((m) => m.sender === 'assistant');
  const source = sent[0]?.source;
  const queue = guestChat(guest, w.id).mode === 'queue' && !sent.length;
  const correct = expected ? source === expected && sent.length === 1 : queue;
  if (sent.length && !correct) incorrect++;
  if (correct) {
    if (expected) answered++;
    else queued++;
  }
  rows.push(
    `| ${question} | ${expected ? 'Answer' : 'Handoff'} | ${queue ? 'Handoff' : sent.length ? 'Answer' : 'No action'} | ${source || '—'} | ${elapsed.toFixed(2)} | ${correct ? 'Pass' : 'Miss'} |`
  );
}
const output = `# Kiln Club FAQ evaluation

**${answered}/6 public questions answered correctly · ${queued}/6 handoffs routed to staff · ${incorrect} incorrect automatic sends**

Measured ${new Date().toISOString().slice(0, 10)} on ${process.platform} ${process.arch} with Node ${process.version}. Each synthetic case uses a fresh studio, its approved wording and a staff-assigned thread. The real local NLP.js classifier runs in the same process as the app. The first inference includes training. No provider or answer is mocked.

| Guest message | Expected | Actual | Approved source | Time (ms) | Result |
| --- | --- | --- | --- | ---: | --- |
${rows.join('\n')}

Time covers the guest service call through saving the reply or handoff in memory-backed SQLite. It excludes HTTP, polling, disk and rendering. These twelve examples verify specific behaviors. They do not estimate accuracy on real guest messages.

Run **npm run report** to replace this file with a fresh measurement. Run **npm test** to also check draft privacy, stale work after takeover, retries, timeouts, exhaustion, FAQ changes and disabled inference.
`;
writeFileSync('portfolio/faq-results.md', output);
console.log(output);
if (answered !== 6 || queued !== 6 || incorrect) process.exitCode = 1;
