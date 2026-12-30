import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { guestChat, guestSend, inbox, staffAct } from '../src/lib/server/chat.ts';
import { newDemo, workshops, join, visitorFor, invite, updateFaq } from '../src/lib/server/studio.ts';
import { run } from '../src/lib/server/db.ts';
import type { Provider } from '../src/lib/server/assistant.ts';

process.env.KILN_DB = ':memory:';
const message = (body = 'Is clay included?') => ({ body, nonce: randomUUID() });
async function start() {
  const owner = newDemo(),
    studio = owner.studio,
    workshop = workshops(owner)[0].id;
  const data = message();
  await guestSend(owner, workshop, data);
  const read = () => inbox(studio);
  const act = (action: string, provider?: Provider, body?: string) => {
    const t = read().active!;
    return staffAct(studio, { action, body, thread: t.id, revision: t.revision }, provider);
  };
  const guest = () => guestChat(owner, workshop);
  return { owner, studio, workshop, read, act, guest, data };
}
test('unrelated and invited guests cannot read the thread, source or draft', async () => {
  const { owner, studio, workshop, act, guest, read, data } = await start();
  const other = visitorFor(join(invite(studio)));
  assert(other);
  const unrelated = newDemo();
  assert.throws(() => guestChat(unrelated, workshop));
  await assert.rejects(() => guestSend(unrelated, workshop, message()));
  await assert.rejects(() => staffAct(unrelated.studio, { thread: read().active!.id, action: 'claim' }));
  await guestSend(owner, workshop, data);
  assert.equal(read().active!.unread, 1);
  assert.equal(guest().messages.length, 1);
  await act('suggest');
  assert.equal(read().active!.source, 'Is clay included?');
  assert.match(read().active!.draft!, /clay and tools/);
  assert(!JSON.stringify(guest()).includes('clay and tools'));
  assert.equal(guestChat(other, workshop).messages.length, 0);
  await act('discard');
  assert.equal(read().active!.draft, null);
  await act('suggest');
  const edited = 'Yes! We have everything ready for you.';
  await act('reply', undefined, edited);
  assert.equal(guest().messages.at(-1)?.body, edited);
  assert.equal(guest().messages.at(-1)?.sender, 'staff');
  assert.equal(guest().messages.at(-1)?.source, undefined);
  assert.equal(read().messages.at(-1)?.source, 'Is clay included?');
  await act('resolve');
  assert.equal(guest().mode, 'resolved');
  await act('reopen');
  assert.equal(guest().mode, 'queue');
});
test('automatic replies use approved text, retries and handoff keep the thread intact', async () => {
  const { owner, studio, workshop, act, guest, read } = await start();
  await act('assign');
  assert.equal(guest().messages.at(-1)?.body, 'Yes, clay and tools are included in the class fee.');
  assert.equal(read().messages.at(-1)?.sender, 'assistant');
  const data = message('What should I wear?');
  await guestSend(owner, workshop, data);
  await guestSend(owner, workshop, data);
  assert.equal(guest().messages.length, 4);
  await guestSend(owner, workshop, message('Is clay included and can I move my booking to Saturday?'));
  assert.equal(guest().mode, 'queue');
  assert.equal(guest().messages.length, 5);
  assert.equal(read().active!.unread, 1);
  await guestSend(owner, workshop, message());
  assert.equal(guest().messages.length, 6);
  await act('claim');
  await act('reply', undefined, 'Let me check for you.');
  assert.equal(guest().mode, 'claimed');
  assert.equal(inbox(studio).messages.length, 7);
});
for (const event of ['claim', 'resolve', 'new question', 'human', 'edit FAQ']) {
  test('pending answer is invalidated by ' + event, async () => {
    const { owner, studio, workshop, act, guest } = await start();
    const deferred = Promise.withResolvers<string>();
    const pending = act('assign', async () => deferred.promise);
    assert(guest().pending);
    if (event === 'human') await guestSend(owner, workshop, { action: 'human', nonce: randomUUID() });
    else if (event === 'edit FAQ') updateFaq(studio, 'materials', 'Clay only.', true);
    else if (event === 'new question') await guestSend(owner, workshop, message('What should I wear?'));
    else await act(event);
    deferred.resolve('materials');
    await pending;
    const replies = guest().messages.filter((m) => m.sender === 'assistant');
    assert.equal(replies.length, event === 'new question' ? 1 : 0);
    assert(!replies.some((m) => m.body.includes('clay')));
    assert(!guest().pending);
  });
}
for (const mode of ['off', 'outage', 'exhausted', 'disabled topic', 'invalid source', 'timeout']) {
  test(mode + ' leaves the message with staff', async () => {
    const { studio, act, guest, read } = await start();
    if (mode === 'off') process.env.KILN_AI = 'off';
    if (mode === 'exhausted') run('UPDATE studios SET budget=0 WHERE id=?', studio);
    if (mode === 'disabled topic') updateFaq(studio, 'materials', 'Clay only', false);
    try {
      await act(
        'assign',
        mode === 'timeout'
          ? () => new Promise(() => {})
          : mode === 'outage'
            ? async () => {
                throw Error('unavailable');
              }
            : mode === 'invalid source'
              ? async () => 'private'
              : undefined
      );
      assert.equal(guest().mode, 'queue');
      assert.equal(guest().messages.length, 1);
      assert.equal(read().active!.unread, 1);
      await act('reply', undefined, 'Hi there!');
      assert.equal(guest().messages.at(-1)?.sender, 'staff');
    } finally {
      delete process.env.KILN_AI;
    }
  });
}

test('staff-only and sensitive requests skip inference, even in a delegated thread', async () => {
  const { owner, workshop, act, guest } = await start();
  let calls = 0;
  const provider: Provider = async (question, entries) => {
    calls++;
    assert.equal(question, 'Is clay included?');
    assert(
      entries.every((entry) => Object.keys(entry).sort().join(',') === 'answer,enabled,question,topic')
    );
    return 'materials';
  };
  await guestSend(owner, workshop, message(), provider);
  assert.equal(calls, 0);
  await act('assign', provider);
  assert.equal(calls, 1);
  await guestSend(owner, workshop, message('Is clay included? Please call 503 555 0100.'), provider);
  assert.equal(calls, 1);
  assert.equal(guest().mode, 'queue');
});

test('retrying the same staff reply cannot duplicate it', async () => {
  const { read, studio, guest } = await start();
  const thread = read().active!;
  const data = { action: 'reply', body: 'We can help!', thread: thread.id, revision: thread.revision };
  await staffAct(studio, data);
  await assert.rejects(() => staffAct(studio, data), /New activity/);
  assert.equal(guest().messages.filter((m) => m.sender === 'staff').length, 1);
});
