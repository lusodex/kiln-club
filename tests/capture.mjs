// Capture repeatable, real browser states. No database inserts or manual mockups.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { fixture, click, load, text } from './fixture.mjs';
import assert from 'node:assert/strict';
const { origin, browser, close } = await fixture();
const dir = '.cache/frames';
mkdirSync(dir, { recursive: true });
const owner = await browser.newContext({ viewport: { width: 1440, height: 1080 } });
const guest = await owner.newPage(),
  staff = await owner.newPage(),
  other = await browser.newPage();
const screen = async (page, width, height) => page.setViewportSize({ width, height });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const timeline = [];
const frames = async (clip, caption, seconds, left, right, target = null) => {
  await pause(330);
  const number = timeline.length;
  const parts = [];
  for (const [i, node] of [left, right].entries()) {
    const file = dir + '/' + number + '-' + i + '.png';
    const isPage = typeof node.viewportSize === 'function';
    const bounds = isPage ? { x: 0, y: 0, ...node.viewportSize() } : await node.boundingBox();
    await node.screenshot({ path: file, animations: 'disabled' });
    const part = { file, width: bounds.width, height: bounds.height };
    if (target && target[0] === i) {
      const box = await target[1].boundingBox();
      part.pointer = [box.x - bounds.x + box.width * 0.67, box.y - bounds.y + box.height * 0.62];
    }
    parts.push(part);
  }
  timeline.push({ clip, caption, seconds, parts });
  console.log(number, caption);
};
try {
  await load(guest, origin);
  await guest.screenshot({ path: 'portfolio/cover.png' });
  await sharp('portfolio/cover.png').resize(1000, 750).png().toFile('portfolio/cover-1000x750.png');
  await sharp('portfolio/cover.png')
    .resize(1280, 769, { position: 'top' })
    .png()
    .toFile('portfolio/cover-1280x769.png');
  await screen(guest, 390, 844);
  await pause(500);
  await guest.screenshot({ path: 'portfolio/mobile.png' });
  await screen(staff, 1280, 1000);
  await load(staff, origin + '/demo');
  await click(staff, 'Sign in to schedule');
  await text(staff, 'Weekly schedule');
  await staff.waitForLoadState('networkidle');
  await staff.screenshot({ path: 'portfolio/schedule.png' });
  await click(staff, 'Guest pass');
  const pass = await staff.getByLabel('Invitation link').inputValue();
  await staff.keyboard.press('Escape');
  for (const page of [guest, other]) await screen(page, 548, 856);
  await load(other, pass);
  await click(other, 'Enter studio');
  await other.waitForURL(origin + '/');
  await other.waitForLoadState('networkidle');
  const button = (page, name) => page.getByRole('button', { name, exact: true });
  await frames(1, 'Two guests find one seat left in Friday’s wheel class.', 3.2, guest, other, [
    0,
    button(guest, 'Reserve a seat')
  ]);
  await Promise.all([guest, other].map((p) => click(p, 'Reserve a seat')));
  await other.getByLabel('Guest name').fill('Finley Moss');
  await other.getByLabel('Email').fill('finley@example.com');
  await other.getByLabel('Email').blur();
  await frames(1, 'Each guest reserves one place. Payment happens at the studio.', 3.4, guest, other, [
    1,
    button(other, 'Confirm reservation')
  ]);
  await Promise.all([guest, other].map((p) => click(p, 'Confirm reservation')));
  await Promise.all(
    [guest, other].map((p) => p.getByText(/You’re on the list|Someone just booked/).waitFor())
  );
  const winner = guest.url().includes('booking=') ? guest : other;
  const loser = winner === guest ? other : guest;
  await text(winner, 'You’re on the list!');
  await loser.getByRole('alert').scrollIntoViewIfNeeded();
  await frames(
    1,
    'Both submit. One gets the seat and the other sees that it’s full.',
    4.2,
    guest,
    other,
    [loser === guest ? 0 : 1, loser.getByRole('alert')]
  );
  await winner.screenshot({ path: 'portfolio/confirmation.png' });
  await winner.reload({ waitUntil: 'networkidle' });
  await loser.goto(origin, { waitUntil: 'networkidle' });
  const cal = winner.getByRole('link', { name: 'Add to calendar' });
  await frames(
    1,
    'Refreshing keeps the same booking. The guest can save it to a calendar.',
    4.2,
    guest,
    other,
    [winner === guest ? 0 : 1, cal]
  );
  const downloaded = await Promise.all([winner.waitForEvent('download'), cal.click()]).then((r) => r[0]);
  await downloaded.saveAs('portfolio/sample.ics');
  await staff.reload({ waitUntil: 'networkidle' });
  const cancel = button(
    staff,
    'Cancel reservation for ' + (winner === guest ? 'Avery' : 'Finley') + ' Moss'
  );
  await cancel.click();
  await frames(
    1,
    'Staff can release a seat from the weekly roster.',
    2.8,
    staff.locator('dialog'),
    loser,
    [0, button(staff, 'Cancel reservation')]
  );
  await click(staff, 'Cancel reservation');
  await text(staff, 'Reservation cancelled. The seat is available again.');
  await loser.reload({ waitUntil: 'networkidle' });
  await text(loser, '1 seat left');
  await winner.reload({ waitUntil: 'networkidle' });
  await frames(1, 'After cancellation, the seat is available again.', 2.2, guest, other, [
    loser === guest ? 0 : 1,
    button(loser, 'Reserve a seat')
  ]);

  await screen(guest, 520, 830);
  await load(guest, origin);
  await click(guest, 'Reserve a seat');
  await click(guest, 'Confirm reservation');
  await text(guest, 'You’re on the list!');
  await click(guest.locator('header'), 'Message');
  await click(guest, 'Is clay included?');
  await text(guest, 'Queued for staff. Your reply will appear here.');
  await screen(staff, 1100, 965);
  await load(staff, origin + '/staff/inbox');
  const chat = guest.locator('dialog'),
    inbox = staff.locator('.workspace');
  await frames(
    2,
    'New questions go to staff. The guest can ask for a person at any time.',
    3.2,
    chat,
    inbox,
    [1, button(staff, 'Suggest a reply')]
  );
  await click(staff, 'Suggest a reply');
  await text(staff, 'Private draft');
  await frames(2, 'Staff can review an FAQ draft privately, edit it or discard it.', 3.2, chat, inbox, [
    1,
    button(staff, 'Discard')
  ]);
  await click(staff, 'Discard');
  await frames(2, 'Staff choose whether to delegate this conversation to AI.', 2.4, chat, inbox, [
    1,
    button(staff, 'Assign to AI')
  ]);
  await click(staff, 'Assign to AI');
  const answer = 'Yes, clay and tools are included in the class fee.';
  await text(guest, answer);
  await frames(2, 'The assistant sends the approved wording and logs its source.', 3.6, chat, inbox, [
    1,
    staff.locator('.source').first()
  ]);
  const textbox = guest.getByRole('textbox', { name: 'Message', exact: true });
  await textbox.fill('Can you move my booking to Saturday?');
  await frames(2, 'A request to move a booking needs a person.', 2.4, chat, inbox, [
    0,
    button(guest, 'Send message')
  ]);
  await click(guest, 'Send message');
  await text(staff, 'Needs a personal reply');
  await frames(2, 'AI stops. The same thread returns to the staff queue.', 3.2, chat, inbox, [
    1,
    button(staff, 'Claim')
  ]);
  await click(staff, 'Claim');
  const reply = 'I’ll check Saturday for you. Which time works best?';
  await staff.getByLabel('Staff reply').fill(reply);
  await click(staff, 'Send reply');
  await text(guest, reply);
  await frames(
    2,
    'Staff reply with the full history in view. The booking stays unchanged.',
    4,
    chat,
    inbox,
    [1, staff.locator('.controls .tag')]
  );
  assert.equal(timeline.length, 13);
  writeFileSync(dir + '/scenes.json', JSON.stringify(timeline, null, 2));
} finally {
  await close();
}
if (!process.env.CAPTURE_ONLY) await import('./render.mjs');
