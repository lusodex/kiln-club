import { fail } from '@sveltejs/kit';
import { InputError } from '#lib/server/db.ts';
import { faqList, updateFaq } from '#lib/server/studio.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = ({ locals }) => ({ entries: faqList(locals.visitor.studio, true) });
export const actions = {
  default: async ({ locals, request }) => {
    const data = await request.formData();
    const topic = String(data.get('topic'));
    try {
      updateFaq(locals.visitor.studio, topic, String(data.get('answer') || ''), data.has('enabled'));
      return { topic };
    } catch (e) {
      if (e instanceof InputError) return fail(400, { error: e.message, topic });
      throw e;
    }
  }
} satisfies Actions;
