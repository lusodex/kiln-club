import { inbox, staffAct } from '#lib/server/chat.ts';
import { chatResponse, payload } from '#lib/server/http.ts';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = ({ url, locals }) =>
  chatResponse(() => inbox(locals.visitor.studio, url.searchParams.get('thread')));
export const POST: RequestHandler = ({ locals, request }) =>
  chatResponse(async () => staffAct(locals.visitor.studio, await payload(request)));
