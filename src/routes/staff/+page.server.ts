import { Temporal } from '@js-temporal/polyfill';
import { fail, redirect } from '@sveltejs/kit';
import { addWorkshop, attendees, cancel, invite, today, weekOf, workshops } from '#lib/server/studio.ts';
import { InputError, field } from '#lib/server/db.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
  const v = locals.visitor;
  const current = today();
  const chosen = url.searchParams.get('week');
  const next = workshops(v)[0];
  let start = weekOf(current);
  try {
    start = weekOf(Temporal.PlainDate.from(chosen || next?.day || current));
  } catch {
    /* use this week */
  }
  const days = Array.from({ length: 7 }, (_, i) => start.add({ days: i }).toString());
  const span = [days[0], days[6]];
  return {
    days,
    prev: start.subtract({ days: 7 }).toString(),
    next: start.add({ days: 7 }).toString(),
    today: current.toString(),
    classes: workshops(v, span),
    attendees: attendees(v.studio, span),
    focus: url.searchParams.get('id')
  };
};
export const actions = {
  add: async ({ locals, request }) => {
    const data = Object.fromEntries(await request.formData());
    try {
      const id = addWorkshop(locals.visitor.studio, data);
      redirect(303, `/staff?week=${data.day}&id=${id}`);
    } catch (e) {
      if (e instanceof InputError) return fail(400, { error: e.message, adding: true });
      throw e;
    }
  },
  cancel: async ({ locals, request }) => {
    try {
      cancel(locals.visitor.studio, field((await request.formData()).get('id'), 40));
      return { cancelled: true };
    } catch (e) {
      if (e instanceof InputError) return fail(400, { error: e.message });
      throw e;
    }
  },
  invite: ({ locals, url }) => ({ link: url.origin + '/demo?pass=' + invite(locals.visitor.studio) })
} satisfies Actions;
