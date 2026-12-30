import { fail, redirect } from '@sveltejs/kit';
import { InputError, run } from '#lib/server/db.ts';
import { login, staffTicket, join } from '#lib/server/studio.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = ({ locals, url }) => {
  const pass = url.searchParams.get('pass');
  return {
    pass,
    signed: locals.staff,
    owner: !!locals.visitor?.owner,
    ticket: !pass && locals.visitor?.owner && !locals.staff ? staffTicket(locals.visitor) : null
  };
};
export const actions = {
  login: async ({ locals, cookies, url, request }) => {
    if (!locals.visitor) return fail(403, { error: 'Open the staff demo to sign in.' });
    try {
      const data = await request.formData();
      const token = login(locals.visitor, String(data.get('ticket')));
      cookies.set('kiln_staff', token, {
        path: '/',
        httpOnly: true,
        sameSite: 'strict',
        secure: url.protocol === 'https:',
        maxAge: 14400
      });
      redirect(303, data.get('view') === 'inbox' ? '/staff/inbox' : '/staff');
    } catch (e) {
      if (e instanceof InputError) return fail(403, { error: e.message });
      throw e;
    }
  },
  logout: ({ cookies }) => {
    run('DELETE FROM logins WHERE id=?', cookies.get('kiln_staff') || '');
    cookies.delete('kiln_staff', { path: '/' });
    redirect(303, '/');
  },
  join: async ({ request, cookies, url }) => {
    try {
      const id = join(String((await request.formData()).get('pass')));
      cookies.delete('kiln_staff', { path: '/' });
      cookies.set('kiln_guest', id, {
        path: '/',
        secure: url.protocol === 'https:',
        maxAge: 604800,
        httpOnly: true,
        sameSite: 'lax'
      });
      redirect(303, '/');
    } catch (e) {
      if (e instanceof InputError) return fail(400, { error: e.message });
      throw e;
    }
  },
  reset: ({ locals, cookies }) => {
    if (!locals.visitor?.owner) return fail(403, { error: 'Only the demo owner can reset this studio.' });
    run('DELETE FROM studios WHERE id=?', locals.visitor.studio);
    cookies.delete('kiln_guest', { path: '/' });
    cookies.delete('kiln_staff', { path: '/' });
    redirect(303, '/');
  }
} satisfies Actions;
