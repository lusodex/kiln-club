import { json } from '@sveltejs/kit';
import { InputError, ensure } from './db.ts';
export async function chatResponse(fn: () => unknown) {
  try {
    return json(await fn());
  } catch (e) {
    if (e instanceof InputError) return json({ error: e.message }, { status: 400 });
    throw e;
  }
}
export async function payload(request: Request) {
  ensure(request.headers.get('content-type')?.startsWith('application/json'), 'Use a JSON request.');
  const data = await request.json().catch(() => null);
  ensure(data && typeof data === 'object' && !Array.isArray(data), 'Invalid request.');
  return data as Record<string, unknown>;
}
