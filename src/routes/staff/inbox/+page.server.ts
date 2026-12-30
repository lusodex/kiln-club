import { inbox } from '#lib/server/chat.ts';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = ({ locals }) => inbox(locals.visitor.studio);
