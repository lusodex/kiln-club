import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, click, text, load } from './fixture.mjs';
import { readFileSync } from 'node:fs';

test(
  'mobile booking, private staff access, two guests and a live handoff',
  { timeout: 150000 },
  async (t) => {
    const { origin, browser, close } = await fixture();
    const errors = [];
    const context = await browser.newContext({ viewport: { width: 360, height: 780 } });
    const guest = await context.newPage(),
      staff = await context.newPage();
    const other = await browser.newPage();
    for (const p of [guest, staff, other]) {
      p.setDefaultTimeout(15000);
      p.on('pageerror', (error) => errors.push(error.message));
    }
    const fits = async (page) =>
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        page.url() + ' exceeds the viewport'
      );
    try {
      await load(guest, origin);
      await fits(guest);
      await guest.getByLabel('Filter workshops by type').selectOption('Glazing');
      await text(guest, 'Paint Your Own Plate');
      await click(guest, 'Next workshops');
      await guest.locator('.card').first().click();
      await text(guest, 'Workshop details');
      await guest.keyboard.press('Escape');
      await click(guest.locator('header'), 'Message');
      await click(guest, 'Is clay included?');
      await text(guest, 'Queued for staff. Your reply will appear here.');
      await guest.reload({ waitUntil: 'networkidle' });
      await click(guest.locator('header'), 'Message');
      await text(guest, 'Is clay included?');
      await guest.keyboard.press('Escape');
      t.diagnostic('Workshop filter, keyboard dismiss and pre-booking chat survived refresh.');
      assert.equal((await context.request.get(origin + '/staff')).status(), 403);
      assert.equal((await context.request.get(origin + '/staff/messages')).status(), 403);
      await staff.setViewportSize({ width: 1280, height: 940 });
      await load(staff, origin + '/demo');
      await click(staff, 'Sign in to schedule');
      await text(staff, 'Weekly schedule');
      await staff.waitForLoadState('networkidle');
      await click(staff, 'Guest pass');
      const invite = await staff.getByLabel('Invitation link').inputValue();
      await staff.keyboard.press('Escape');
      await load(other, invite);
      await click(other, 'Enter studio');
      await other.waitForURL(origin + '/');
      await other.waitForLoadState('networkidle');
      await click(other.locator('header'), 'Message the studio');
      await text(other, 'How can we help?');
      await other.keyboard.press('Escape');
      assert.equal((await other.request.get(origin + '/staff')).status(), 403);
      assert.equal((await other.request.get(origin + '/staff/messages')).status(), 403);
      assert.equal(
        (
          await other.request.post(origin + '/staff?/cancel', {
            form: { id: 'fake' },
            headers: { origin }
          })
        ).status(),
        403
      );
      t.diagnostic('Direct staff URLs, data and actions refused guest access.');
      await click(other, 'Reserve a seat');
      await guest.getByRole('button', { name: 'Reserve a seat' }).focus();
      await guest.keyboard.press('Enter');
      await text(guest, 'Workshop details');
      await fits(guest);
      await guest.getByLabel('Email').fill('visitor@invalid.test');
      await click(guest, 'Confirm reservation');
      await guest.getByRole('alert').waitFor();
      await guest.getByLabel('Email').fill('demo@example.com');
      await guest.getByLabel('Email').press('Enter');
      await text(guest, 'You’re on the list!');
      await fits(guest);
      await click(other, 'Confirm reservation');
      await other.getByText(/Someone just booked/).waitFor();
      assert.equal(await other.getByRole('button', { name: 'Confirm reservation' }).count(), 0);
      await text(other, 'Fully booked');
      const booked = guest.url();
      await guest.reload({ waitUntil: 'networkidle' });
      await text(guest, 'You’re on the list!');
      const cal = guest.getByRole('link', { name: 'Add to calendar' });
      const file = await Promise.all([guest.waitForEvent('download'), cal.click()]).then((r) => r[0]);
      assert.match(
        readFileSync(await file.path(), 'utf8'),
        /BEGIN:VCALENDAR[\s\S]+DTSTART:\d{8}T\d{6}Z/
      );
      assert.equal((await other.request.get(booked)).status(), 404);
      assert.equal((await other.request.get(origin + (await cal.getAttribute('href')))).status(), 404);
      t.diagnostic(
        'Reserved by keyboard at 360px, handled the full class and downloaded a private calendar.'
      );
      await click(guest.locator('header'), 'Message');
      await text(guest, 'Is clay included?');
      await load(staff, origin + '/staff/inbox');
      await click(staff, 'Suggest a reply');
      await text(staff, 'Private draft');
      await staff.reload({ waitUntil: 'networkidle' });
      await text(staff, 'Private draft');
      await guest.waitForTimeout(2000);
      const answer = 'Yes, clay and tools are included in the class fee.';
      assert.equal(await guest.getByText(answer).count(), 0);
      await click(staff, 'Discard');
      await click(staff, 'Assign to AI');
      await text(guest, answer);
      await guest
        .getByRole('textbox', { name: 'Message', exact: true })
        .fill('Can you move my booking to Saturday?');
      await click(guest, 'Send message');
      await text(staff, 'Needs a personal reply');
      await click(staff, 'Claim');
      await staff.getByLabel('Staff reply').fill('I’ll check Saturday for you.');
      await click(staff, 'Send reply');
      await text(guest, 'I’ll check Saturday for you.');
      await click(staff, 'Resolve');
      await text(guest, 'Resolved. Send a message to reopen.');
      await click(staff, 'Reopen');
      await text(guest, 'Queued for staff. Your reply will appear here.');
      await staff.setViewportSize({ width: 360, height: 800 });
      await fits(staff);
      t.diagnostic('Private draft, automatic answer, human takeover and reopen worked across tabs.');
      await load(staff, origin + '/staff');
      await fits(staff);
      await click(staff, 'Cancel reservation for Avery Moss');
      await click(staff, 'Cancel reservation');
      await text(staff, 'Reservation cancelled. The seat is available again.');
      await guest.reload({ waitUntil: 'networkidle' });
      await text(guest, 'Seat released');
      await other.reload({ waitUntil: 'networkidle' });
      await text(other, '1 seat left');
      await click(staff, 'Add session');
      await staff.getByLabel('Instructor').fill('Clay Martin');
      await staff.getByLabel('Start time (PT)').fill('15:30');
      await click(staff, 'Save session');
      await staff.getByText(/Clay Martin/).waitFor();
      await load(staff, origin + '/staff/faqs');
      await staff.locator('textarea').first().fill('All clay and tools are included.');
      await staff.getByText('Save answer').first().click();
      await text(staff, 'FAQ updated');
      await load(staff, origin + '/demo');
      await click(staff, 'Reset demo');
      await click(staff, 'Reset this studio');
      await text(staff, '1 seat left');
      assert.equal((await context.request.get(origin + '/staff/messages')).status(), 403);
      assert.deepEqual(errors, []);
    } catch (error) {
      for (const p of [guest, staff, other])
        console.log(p.url(), (await p.locator('body').innerText()).slice(-940));
      throw error;
    } finally {
      await close();
    }
  }
);
