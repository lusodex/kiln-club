import { Temporal } from '@js-temporal/polyfill';
import { randomUUID as uuid } from 'node:crypto';
import { catalog, zone, location, type Kind, type Workshop, type Faq } from '../classes.ts';
import { all, atomic, ensure, field, one, run } from './db.ts';

export type Visitor = { id: string; studio: string; owner: number };
export type Attendee = { id: string; name: string; email: string; workshop: string };
const seeds = [
  ['materials', 'Is clay included?', 'Yes, clay and tools are included in the class fee.'],
  [
    'clothing',
    'What should I wear?',
    'Wear clothes you don’t mind getting muddy and closed-toe shoes. We have aprons for you.'
  ],
  ['length', 'How long is a workshop?', 'All workshops last two hours, including time to clean up.'],
  [
    'directions',
    'Where is the studio?',
    `Find us at ${location}. Look for the terracotta door beside the courtyard.`
  ],
  [
    'arrival',
    'When should I arrive?',
    'Please arrive 10 minutes before class so you can settle in and choose an apron.'
  ]
];
const names = [
  'Jamie Lake',
  'Robin Reed',
  'Alex Kim',
  'Sam Bell',
  'Lee Reed',
  'Morgan Green',
  'Eli Silva',
  'Lina Hall',
  'Quinn Ruiz',
  'Noah West'
];
const schedule: [Kind, number, string, number, number][] = [
  ['wheel', 0, '18:00', 8, 1],
  ['mugs', 1, '10:00', 8, 4],
  ['glaze', 2, '14:00', 10, 6],
  ['vases', 5, '17:30', 6, 2],
  ['wheel', 7, '18:00', 8, 5],
  ['glaze', 8, '11:00', 10, 4],
  ['mugs', 9, '15:00', 8, 3],
  ['vases', 12, '17:30', 6, 5],
  ['wheel', 14, '18:00', 8, 8],
  ['mugs', 15, '10:00', 8, 6]
];
export const today = () => Temporal.Now.plainDateISO(zone);
export const weekOf = (date: Temporal.PlainDate) => date.subtract({ days: date.dayOfWeek - 1 });
export const startTime = (day: string, time: string) =>
  Temporal.ZonedDateTime.from(`${day}T${time}[${zone}]`, { disambiguation: 'reject' }).epochMilliseconds;

const maxStudios = 250;
export class DemoCapacityError extends Error {}

export function newDemo(): Visitor {
  return atomic(() => {
    const now = Date.now();
    run('DELETE FROM studios WHERE expires<=?', now);
    const count = one<{ total: number }>('SELECT COUNT(*) AS total FROM studios')!;
    if (count.total >= maxStudios) throw new DemoCapacityError();

    const studio = uuid(),
      id = uuid();
    const current = today();
    const friday = current.add({ days: (5 - current.dayOfWeek + 7) % 7 || 7 });
    run('INSERT INTO studios (id,expires) VALUES(?,?)', studio, now + 7 * 86400000);
    run('INSERT INTO guests (id,studio,owner) VALUES(?,?,1)', id, studio);
    for (const row of seeds)
      run('INSERT INTO faqs(studio,topic,question,answer) VALUES(?,?,?,?)', studio, ...row);
    for (const [kind, offset, time, capacity, seats] of schedule) {
      const day = friday.add({ days: offset }).toString();
      const workshop = addWorkshop(studio, { kind, day, time, capacity, ...catalog[kind] });
      for (let i = 0; i < capacity - seats; i++) {
        const name = names[(offset + i) % names.length];
        run(
          'INSERT INTO reservations(id,workshop,name,email,created) VALUES(?,?,?,?,?)',
          uuid(),
          workshop,
          name,
          name.split(' ')[0].toLowerCase() + '@example.com',
          Date.now()
        );
      }
    }
    return { id, studio, owner: 1 };
  });
}
export function visitorFor(token?: string) {
  return (
    token &&
    one<Visitor>(
      'SELECT g.id,g.studio,g.owner FROM guests g JOIN studios s ON g.studio=s.id WHERE g.id=? AND s.expires>?',
      token,
      Date.now()
    )
  );
}
export function staffTicket(v: Visitor) {
  ensure(v.owner, 'Staff access is only available to the demo owner.');
  const ticket = uuid();
  run('UPDATE guests SET ticket=?,until=? WHERE id=?', ticket, Date.now() + 600000, v.id);
  return ticket;
}
export function login(v: Visitor, ticket: string) {
  return atomic(() => {
    ensure(
      v.owner &&
        run(
          'UPDATE guests SET ticket=NULL WHERE id=? AND ticket=? AND until>?',
          v.id,
          ticket,
          Date.now()
        ).changes,
      'This pass expired. Refresh the page and try again.'
    );
    const token = uuid();
    run('INSERT INTO logins VALUES(?,?,?)', token, v.id, Date.now() + 4 * 3600000);
    return token;
  });
}
export function authenticated(v: Visitor, token?: string) {
  return !!(
    token &&
    v.owner &&
    one('SELECT 1 FROM logins WHERE id=? AND guest=? AND expires>?', token, v.id, Date.now())
  );
}
export function invite(studio: string) {
  const ticket = uuid();
  run('UPDATE studios SET invitation=?,until=? WHERE id=?', ticket, Date.now() + 600000, studio);
  return ticket;
}
export function join(ticket: string) {
  return atomic(() => {
    const match = one<{ id: string }>(
      'SELECT id FROM studios WHERE invitation=? AND until>? AND expires>?',
      ticket,
      Date.now(),
      Date.now()
    );
    ensure(match, 'This guest pass expired or was already used.');
    const id = uuid();
    run('UPDATE studios SET invitation=NULL WHERE id=?', match.id);
    run('INSERT INTO guests (id,studio) VALUES(?,?)', id, match.id);
    return id;
  });
}

export function addWorkshop(studio: string, data: Record<string, unknown>) {
  const { kind, day, time, price, capacity } = data;
  const teacher = field(data.teacher, 48);
  ensure(typeof kind === 'string' && Object.hasOwn(catalog, kind), 'Choose a workshop.');
  ensure(
    typeof day === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(day) &&
      typeof time === 'string' &&
      /^(0[6-9]|1\d|2[01]):[0-5]\d$/.test(time),
    'Choose a start time between 6 AM and 10 PM.'
  );
  ensure(
    Number.isInteger(Number(price)) &&
      Number(price) > 0 &&
      Number(price) <= 999 &&
      Number.isInteger(Number(capacity)) &&
      Number(capacity) > 0 &&
      Number(capacity) <= 32,
    'Use 1–32 seats and a whole dollar price between $1 and $999.'
  );
  let starts = 0;
  try {
    starts = startTime(day, time);
  } catch {
    ensure(false, 'Enter a valid date.');
  }
  ensure(
    starts > Date.now() && day <= today().add({ years: 1 }).toString(),
    'Pick a future date within one year.'
  );
  const id = uuid();
  ensure(
    run(
      'INSERT OR IGNORE INTO workshops VALUES(?,?,?,?,?,?,?,?,?)',
      id,
      studio,
      kind,
      day,
      time,
      starts,
      Number(capacity),
      Number(price),
      teacher
    ).changes,
    'A session already starts at this time.'
  );
  return id;
}

export function workshops(v: Visitor, week?: string[]) {
  const filter = week ? 'w.day BETWEEN ? AND ?' : 'w.starts>?';
  return all<Workshop>(
    `SELECT w.id,w.kind,w.day,w.time,w.price,w.capacity,w.teacher,
 w.capacity-count(r.id) seats, max(CASE WHEN r.guest=? THEN r.id END) booking
 FROM workshops w LEFT JOIN reservations r ON w.id=r.workshop AND r.cancelled IS NULL
 WHERE w.studio=? AND ${filter} GROUP BY w.id ORDER BY w.starts`,
    v.id,
    v.studio,
    ...(week || [Date.now()])
  );
}

export function reserve(v: Visitor, form: Record<string, unknown>) {
  const name = field(form.name, 64),
    email = field(form.email, 100).toLowerCase(),
    workshop = field(form.workshop, 40);
  ensure(
    /^[^\s@]+@example\.(com|org|net)$/.test(email),
    'Use a fictional address ending in @example.com for this demo.'
  );
  return atomic(() => {
    const w = one<{ capacity: number }>(
      'SELECT capacity FROM workshops WHERE id=? AND studio=? AND starts>?',
      workshop,
      v.studio,
      Date.now()
    );
    ensure(w, 'This workshop is no longer available.');
    const existing = one<{ id: string }>(
      'SELECT id FROM reservations WHERE workshop=? AND guest=? AND cancelled IS NULL',
      workshop,
      v.id
    );
    if (existing) return existing.id;
    const taken = one<{ n: number }>(
      'SELECT count(*) n FROM reservations WHERE workshop=? AND cancelled IS NULL',
      workshop
    )!;
    ensure(taken.n < w.capacity, 'Someone just booked the last seat. Please choose another workshop.');
    const id = uuid();
    run(
      'INSERT INTO reservations(id,workshop,guest,name,email,created) VALUES(?,?,?,?,?,?)',
      id,
      workshop,
      v.id,
      name,
      email,
      Date.now()
    );
    return id;
  });
}

export function receipt(v: Visitor, id: string) {
  return one<
    Attendee &
      Pick<Workshop, 'kind' | 'teacher' | 'price' | 'time' | 'day'> & {
        created: number;
        starts: number;
        cancelled: number | null;
      }
  >(
    `SELECT r.id,r.name,r.email,r.workshop,r.created,r.cancelled,w.kind,w.starts,w.teacher,w.price,w.time,w.day
 FROM reservations r JOIN workshops w ON w.id=r.workshop WHERE r.id=? AND r.guest=? AND w.studio=?`,
    id,
    v.id,
    v.studio
  );
}
export function attendees(studio: string, week: string[]) {
  return all<Attendee>(
    `SELECT r.id,r.name,r.email,r.workshop FROM reservations r JOIN workshops w ON w.id=r.workshop
 WHERE w.studio=? AND w.day BETWEEN ? AND ? AND r.cancelled IS NULL ORDER BY r.created`,
    studio,
    ...week
  );
}
export function cancel(studio: string, id: string) {
  ensure(
    run(
      `UPDATE reservations SET cancelled=? WHERE id=? AND cancelled IS NULL AND workshop IN
 (SELECT id FROM workshops WHERE studio=?)`,
      Date.now(),
      id,
      studio
    ).changes,
    'This seat is already available.'
  );
}
export function faqList(studio: string, staff = false) {
  return all<Faq>(
    'SELECT topic,question,answer,enabled FROM faqs WHERE studio=?' +
      (staff ? '' : ' AND enabled=1') +
      ' ORDER BY rowid',
    studio
  );
}
export function updateFaq(studio: string, topic: string, answer: string, enabled: boolean) {
  atomic(() => {
    ensure(
      run(
        'UPDATE faqs SET answer=?,enabled=? WHERE studio=? AND topic=?',
        field(answer, 400),
        Number(enabled),
        studio,
        topic
      ).changes,
      'Unknown topic.'
    );
    // Never leave a superseded approval in a draft or an in-flight answer.
    run(
      `UPDATE threads SET pending=NULL,mode='queue',source=NULL,draft=NULL,revision=revision+1,unread=1,note='FAQs updated'
   WHERE workshop IN (SELECT id FROM workshops WHERE studio=?) AND (pending IS NOT NULL OR draft IS NOT NULL)`,
      studio
    );
  });
}
export function calendarFile(item: NonNullable<ReturnType<typeof receipt>>) {
  const date = (ms: number) =>
    new Date(ms)
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d+Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kiln Club//Workshops//EN',
    'BEGIN:VEVENT',
    'UID:' + item.id + '@kiln.example',
    'DTSTAMP:' + date(item.created),
    'DTSTART:' + date(item.starts),
    'DTEND:' + date(item.starts + 7200000),
    'SUMMARY:Kiln Club - ' + catalog[item.kind].title,
    'LOCATION:' + location.replaceAll(',', '\\,'),
    'END:VEVENT',
    'END:VCALENDAR',
    ''
  ].join('\r\n');
}
