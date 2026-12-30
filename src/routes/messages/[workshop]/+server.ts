import { guestChat, guestSend } from '#lib/server/chat.ts';
import { chatResponse, payload } from '#lib/server/http.ts';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = ({ params, locals }) =>
  chatResponse(() => guestChat(locals.visitor, params.workshop));
export const POST: RequestHandler = ({ params, locals, request }) =>
  chatResponse(async () => guestSend(locals.visitor, params.workshop, await payload(request)));
