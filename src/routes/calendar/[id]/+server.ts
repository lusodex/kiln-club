import { error } from '@sveltejs/kit';
import { calendarFile, receipt } from '#lib/server/studio.ts';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = ({ locals, params }) => {
  const item = receipt(locals.visitor, params.id);
  if (!item || item.cancelled) error(404, 'Booking unavailable.');
  return new Response(calendarFile(item), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="kiln-club.ics"'
    }
  });
};
