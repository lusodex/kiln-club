import { randomUUID } from 'node:crypto';
import type { Chat, Inbox, Message, Thread, Mode, Faq } from '../classes.ts';
import { atomic, all, one, run, field, ensure } from './db.ts';
import { faqList, type Visitor } from './studio.ts';
import { classify, permittedQuestion, type Provider } from './assistant.ts';

type Work = {
  thread: string;
  studio: string;
  guest: string;
  revision: number;
  last: number;
  mode: Mode;
  draft: boolean;
  question: string;
  entries: Faq[];
};
type Row = {
  id: string;
  guest: string;
  mode: Mode;
  revision: number;
  draft: string | null;
  source: string | null;
  pending: number | null;
};
const timeout = 4000;
const enabled = () => process.env.KILN_AI !== 'off';

function send(
  id: string,
  sender: Message['sender'],
  text: string,
  nonce: string | null = null,
  source: string | null = null
) {
  run(
    'INSERT INTO messages(thread,sender,body,sent,nonce,source) VALUES(?,?,?,?,?,?)',
    id,
    sender,
    text,
    Date.now(),
    nonce,
    source
  );
}
function change(id: string, mode: Mode, unread: boolean, note: string | null = null) {
  run(
    `UPDATE threads SET revision=revision+1,mode=?,unread=?,note=?,updated=?,pending=NULL,draft=NULL,source=NULL WHERE id=?`,
    mode,
    Number(unread),
    note,
    Date.now(),
    id
  );
}
function handoff(id: string, note: string) {
  change(id, 'queue', true, note);
}
function lastMessage(id: string) {
  return one<Message>(
    'SELECT id,sender,body,sent FROM messages WHERE thread=? ORDER BY id DESC LIMIT 1',
    id
  );
}
function prepare(studio: string, thread: string, draft: boolean): Work | undefined {
  const msg = lastMessage(thread);
  if (!msg || msg.sender !== 'guest') return;
  if (!permittedQuestion(msg.body)) {
    handoff(thread, 'Needs a personal reply');
    return;
  }
  if (!enabled() || !run('UPDATE studios SET budget=budget-1 WHERE id=? AND budget>0', studio).changes) {
    handoff(thread, 'Assistant unavailable');
    return;
  }
  const row = one<Row>('SELECT * FROM threads WHERE id=?', thread)!;
  run(
    'UPDATE threads SET pending=?,note=? WHERE id=?',
    Date.now() + timeout,
    draft ? 'Preparing draft' : 'Checking FAQs',
    thread
  );
  return {
    thread,
    studio,
    guest: row.guest,
    revision: row.revision,
    last: msg.id,
    mode: row.mode,
    draft,
    question: msg.body,
    entries: faqList(studio)
  };
}

// Store the question before inference. A queued request holds no SQLite lock while waiting.
async function finish(job: Work | undefined, provider: Provider) {
  if (!job) return;
  let topic = null,
    reason = 'No matching FAQ';
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    topic = await Promise.race([
      provider(job.question, job.entries),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Timeout')), timeout);
      })
    ]);
  } catch {
    reason = 'Assistant unavailable';
  } finally {
    clearTimeout(timer);
  }
  atomic(() => {
    const row = one<Row>(
      `SELECT t.* FROM threads t JOIN workshops w ON t.workshop=w.id WHERE t.id=? AND w.studio=?`,
      job.thread,
      job.studio
    );
    if (
      !row ||
      row.guest !== job.guest ||
      row.mode !== job.mode ||
      !row.pending ||
      row.revision !== job.revision ||
      lastMessage(job.thread)?.id !== job.last
    )
      return;
    if (row.pending <= Date.now() || !enabled()) return handoff(row.id, 'Assistant unavailable');
    const faq = faqList(job.studio).find((f) => f.topic === topic);
    if (!faq) return handoff(row.id, reason);
    if (job.draft) {
      run(
        'UPDATE threads SET draft=?,source=?,pending=NULL,note=NULL,revision=revision+1 WHERE id=?',
        faq.answer,
        faq.question,
        row.id
      );
    } else {
      send(row.id, 'assistant', faq.answer, null, faq.question);
      change(row.id, 'ai', false);
    }
  });
}

function transcript(thread: string, staff = false) {
  return all<Message>(
    `SELECT id,sender,body,sent${staff ? ',source' : ''} FROM messages WHERE thread=? ORDER BY id`,
    thread
  );
}
function recover() {
  // If the process stopped during a request, a reader can recover it after its deadline.
  run(
    `UPDATE threads SET mode='queue',note='Assistant unavailable',unread=1,revision=revision+1,pending=NULL WHERE pending<=?`,
    Date.now()
  );
}
function ownsWorkshop(v: Visitor, workshop: string) {
  ensure(
    one('SELECT id FROM workshops WHERE studio=? AND id=?', v.studio, workshop),
    'Workshop not found.'
  );
}
export function guestChat(v: Visitor, workshop: string): Chat {
  ownsWorkshop(v, workshop);
  recover();
  const row = one<Row>(
    'SELECT id,mode,pending FROM threads WHERE guest=? AND workshop=?',
    v.id,
    workshop
  );
  return {
    mode: row?.mode || 'queue',
    pending: !!row?.pending && row.mode === 'ai',
    messages: row ? transcript(row.id) : []
  };
}
export async function guestSend(
  v: Visitor,
  workshop: string,
  data: Record<string, unknown>,
  provider: Provider = classify
) {
  const nonce = field(data.nonce, 80);
  const human = data.action === 'human';
  const text = human ? 'I’d like to talk to staff.' : field(data.body);
  const job = atomic(() => {
    ownsWorkshop(v, workshop);
    run(
      'INSERT OR IGNORE INTO threads(id,workshop,guest,updated) VALUES(?,?,?,?)',
      randomUUID(),
      workshop,
      v.id,
      Date.now()
    );
    const row = one<Row>('SELECT * FROM threads WHERE guest=? AND workshop=?', v.id, workshop)!;
    const sender = human ? 'system' : 'guest';
    if (one('SELECT id FROM messages WHERE thread=? AND sender=? AND nonce=?', row.id, sender, nonce))
      return;
    send(row.id, sender, text, nonce);
    if (human) {
      handoff(row.id, 'Guest requested staff');
      return;
    }
    const mode = row.mode === 'resolved' ? 'queue' : row.mode;
    change(row.id, mode, true);
    if (mode === 'ai') return prepare(v.studio, row.id, false);
  });
  await finish(job, provider);
  return guestChat(v, workshop);
}

export function inbox(studio: string, selected?: string | null): Inbox {
  recover();
  const threads = all<Thread>(
    `SELECT t.id,t.workshop,t.mode,t.revision,t.updated,t.unread,t.pending,t.note,t.draft,t.source,
 w.day,w.time,w.kind,coalesce(r.name,'Guest '||upper(substr(t.id,1,4))) name,
 (SELECT body FROM messages WHERE thread=t.id ORDER BY id DESC LIMIT 1) preview
 FROM threads t JOIN workshops w ON w.id=t.workshop
 LEFT JOIN reservations r ON r.guest=t.guest AND r.workshop=w.id AND r.cancelled IS NULL
 WHERE w.studio=? ORDER BY t.mode='resolved',t.updated DESC`,
    studio
  );
  const active = (selected ? threads.find((t) => t.id === selected) : threads[0]) || null;
  const available = enabled() && !!one('SELECT 1 FROM studios WHERE id=? AND budget>0', studio);
  return { threads, active, messages: active ? transcript(active.id, true) : [], available };
}

export async function staffAct(
  studio: string,
  data: Record<string, unknown>,
  provider: Provider = classify
) {
  const id = field(data.thread, 40);
  const job = atomic(() => {
    const row = one<Row>(
      'SELECT t.* FROM threads t JOIN workshops w ON w.id=t.workshop WHERE w.studio=? AND t.id=?',
      studio,
      id
    );
    ensure(row, 'Conversation not found.');
    if (data.action === 'read') {
      run('UPDATE threads SET unread=0 WHERE id=?', id);
      return;
    }
    // Takeover always wins even if inference finished since the last poll.
    if (data.action === 'claim') {
      change(id, 'claimed', false);
      return;
    }
    if (data.action === 'resolve') {
      change(id, 'resolved', false);
      return;
    }
    ensure(
      data.revision === row.revision,
      'New activity in this conversation. Check the latest message and try again.'
    );
    switch (data.action) {
      case 'reopen':
        change(id, 'queue', false);
        return;
      case 'discard':
        change(id, 'claimed', false);
        return;
      case 'reply':
        send(id, 'staff', field(data.body), null, row.source);
        change(id, 'claimed', false);
        return;
      case 'suggest':
      case 'assign': {
        const draft = data.action === 'suggest';
        ensure(row.mode !== 'resolved', 'Reopen this conversation first.');
        if (draft) ensure(lastMessage(id)?.sender === 'guest', 'Choose an unanswered question first.');
        change(id, draft ? 'claimed' : 'ai', false);
        if (!enabled() || !one('SELECT 1 FROM studios WHERE id=? AND budget>0', studio)) {
          handoff(id, 'Assistant unavailable');
          return;
        }
        return prepare(studio, id, draft);
      }
      default:
        ensure(false, 'Unknown action.');
    }
  });
  await finish(job, provider);
  return inbox(studio, id);
}
