import { error, fail, redirect } from '@sveltejs/kit';
import { faqList, receipt, reserve, workshops } from '#lib/server/studio.ts';
import { InputError } from '#lib/server/db.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = ({ locals, url }) => {
  const v = locals.visitor;
  const id = url.searchParams.get('booking');
  const confirmation = id ? receipt(v, id) : null;
  if (id && !confirmation) error(404, 'We couldn’t find this booking in your browser.');
  return { classes: workshops(v), faqs: faqList(v.studio), confirmation, owner: !!v.owner };
};
export const actions = {
  book: async ({ request, locals }) => {
    const form = Object.fromEntries(await request.formData());
    try {
      const id = reserve(locals.visitor, form);
      redirect(303, '/?booking=' + id);
    } catch (e) {
      if (e instanceof InputError)
        return fail(400, {
          error: e.message,
          workshop: String(form.workshop),
          classes: workshops(locals.visitor)
        });
      throw e;
    }
  }
} satisfies Actions;
