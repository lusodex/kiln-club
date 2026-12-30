import { error } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { authenticated, newDemo, visitorFor } from '#lib/server/studio.ts';

export const handle: Handle = async ({ event, resolve }) => {
  const { cookies, locals, url, request } = event;
  if (!event.route.id) return resolve(event);
  if (request.method === 'POST' && request.headers.get('origin') !== url.origin)
    error(403, 'Please use the studio website.');
  const guest = visitorFor(cookies.get('kiln_guest'));
  locals.visitor = guest || newDemo();
  if (!guest)
    cookies.set('kiln_guest', locals.visitor.id, {
      path: '/',
      secure: url.protocol === 'https:',
      maxAge: 604800,
      sameSite: 'lax',
      httpOnly: true
    });
  locals.staff = authenticated(locals.visitor, cookies.get('kiln_staff'));
  if (event.route.id.startsWith('/staff') && !locals.staff)
    error(403, 'Sign in through the staff demo first.');
  const response = await resolve(event);
  response.headers.set('cache-control', 'private, no-store');
  response.headers.set('referrer-policy', 'same-origin');
  response.headers.set('x-frame-options', 'DENY');
  return response;
};
