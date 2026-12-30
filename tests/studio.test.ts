import { test, after } from 'node:test';
import { Worker } from 'node:worker_threads';
import { strict as assert } from 'node:assert';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as path } from 'node:path';
import { once } from 'node:events';
import {
  newDemo,
  invite,
  join,
  visitorFor,
  workshops,
  cancel,
  reserve,
  receipt,
  calendarFile,
  login,
  staffTicket,
  authenticated,
  startTime,
  addWorkshop,
  type Visitor
} from '../src/lib/server/studio.ts';
import { one, closeDatabase } from '../src/lib/server/db.ts';
const tmp = mkdtempSync(path(tmpdir(), 'kiln-'));
process.env.KILN_DB = path(tmp, 'studio.sqlite');
after(() => {
  closeDatabase();
  rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
});

const guest = { name: 'Alex Clay', email: 'alex@example.com' };
function second(owner: Visitor) {
  const v = visitorFor(join(invite(owner.studio)));
  assert(v);
  return v;
}

test('two separate SQLite connections attempt the Friday seat together', async () => {
  const a = newDemo(),
    b = second(a),
    w = workshops(a)[0];
  assert.equal(w.seats, 1);
  assert.equal(new Date(w.day + 'T12:00:00Z').getUTCDay(), 5);
  const form = { ...guest, workshop: w.id };
  const gate = new SharedArrayBuffer(4);
  const workers = [a, b].map(
    (visitor) =>
      new Worker(new URL('./race-worker.ts', import.meta.url), { workerData: { visitor, form, gate } })
  );
  const done = workers.map((w) => once(w, 'exit'));
  await Promise.all(workers.map((w) => once(w, 'message')));
  const results = workers.map((w) => once(w, 'message').then(([r]) => r));
  Atomics.store(new Int32Array(gate), 0, 1);
  Atomics.notify(new Int32Array(gate), 0);
  const attempts = await Promise.all(results);
  await Promise.all(done);
  assert.equal(attempts.filter((r) => r.booking).length, 1);
  assert.match(attempts.find((r) => r.error).error, /last seat/);
  const first = attempts[0].booking ? a : b,
    other = first === a ? b : a;
  const id = reserve(first, form);
  assert.equal(id, workshops(first)[0].booking);
  assert.equal(workshops(other)[0].seats, 0);
  assert.equal(receipt(other, id), undefined);
  assert.throws(() => reserve(other, form), /last seat/);
  assert.equal(
    one<{ n: number }>('SELECT count(*) n FROM reservations WHERE workshop=?', w.id)?.n,
    w.capacity
  );
  assert.throws(() => cancel(newDemo().studio, id));
  cancel(a.studio, id);
  assert.equal(workshops(other)[0].seats, 1);
  assert.throws(() => cancel(a.studio, id));
  assert(receipt(first, id)?.cancelled);
  assert(reserve(other, form));
});
test('passes are single-use, scoped and do not elevate a second guest', () => {
  const a = newDemo(),
    b = second(a),
    t = staffTicket(a);
  assert.throws(() => staffTicket(b));
  assert.throws(() => login(b, t));
  const session = login(a, t);
  assert.throws(() => login(a, t));
  assert.equal(authenticated(b, session), false);
  assert.equal(authenticated(a, session), true);
  const invitation = invite(a.studio);
  join(invitation);
  assert.throws(() => join(invitation));
  assert.throws(() => reserve(newDemo(), { ...guest, workshop: workshops(a)[1].id }));
});
test('calendar uses UTC for the right Pacific date in winter and summer', () => {
  assert.equal(new Date(startTime('2027-03-13', '18:00')).toISOString(), '2027-03-14T02:00:00.000Z');
  assert.equal(new Date(startTime('2027-03-14', '18:00')).toISOString(), '2027-03-15T01:00:00.000Z');
  const a = newDemo(),
    w = workshops(a)[0];
  const id = reserve(a, { ...guest, workshop: w.id });
  const item = receipt(a, id)!;
  const ics = calendarFile(item);
  assert(
    ics.includes(
      'DTSTART:' + new Date(startTime(w.day, w.time)).toISOString().replace(/[:-]|\.\d{3}/g, '')
    )
  );
  assert(
    ics.includes('DTEND:' + new Date(item.starts + 7200000).toISOString().replace(/[:-]|\.\d{3}/g, ''))
  );
  assert(ics.endsWith('END:VCALENDAR\r\n'));
  assert(!ics.includes(guest.email));
});
test('studio validates session fields and rejects real contact data', () => {
  const a = newDemo(),
    w = workshops(a)[0];
  const entry = { ...w, kind: 'mugs', time: '12:00' };
  assert.throws(() => addWorkshop(a.studio, { ...entry, capacity: -1 }));
  assert.throws(() => addWorkshop(a.studio, { ...entry, day: '2027-02-29' }));
  const workshop = addWorkshop(a.studio, entry);
  assert.throws(() => addWorkshop(a.studio, entry));
  assert.throws(() => reserve(a, { ...guest, email: 'a@live.test', workshop }));
  assert.equal(workshops(a)[0].id, workshop);
});
