export const catalog = {
  wheel: {
    title: 'Wheel Throwing for Beginners',
    type: 'Wheel throwing',
    price: 68,
    teacher: 'Maya Chen',
    description:
      'Get your hands muddy and learn to center, pull and shape your first bowl on the wheel. No experience needed.',
    alt: 'Clay-covered hands shaping a pot on a spinning wheel'
  },
  mugs: {
    title: 'Handbuilt Mugs',
    type: 'Handbuilding',
    price: 55,
    teacher: 'Olivia Park',
    description:
      'Pinch and shape your own morning mug. Try out different handles, add texture and choose a glaze for firing.',
    alt: 'Handmade speckled mugs in cream and olive glazes'
  },
  glaze: {
    title: 'Paint Your Own Plate',
    type: 'Glazing',
    price: 45,
    teacher: 'Leo Cruz',
    description:
      'Sketch a pattern and brush colorful underglaze onto a stoneware plate. We’ll finish it with a clear glaze and fire it for you.',
    alt: 'Painting cobalt blue leaves on a cream ceramic plate'
  },
  vases: {
    title: 'Bud Vases on the Wheel',
    type: 'Wheel throwing',
    price: 72,
    teacher: 'Maya Chen',
    description:
      'Start with a cylinder and learn to shape a narrow neck for a small vase. Best for potters who can already center clay.',
    alt: 'Terracotta bud vases with narrow necks in afternoon light'
  }
} as const;

export type Kind = keyof typeof catalog;
export type Workshop = {
  id: string;
  kind: Kind;
  day: string;
  time: string;
  capacity: number;
  seats: number;
  price: number;
  teacher: string;
  booking: string | null;
};
export type Faq = { topic: string; question: string; answer: string; enabled: number };
export type Message = {
  id: number;
  sender: 'guest' | 'staff' | 'assistant' | 'system';
  body: string;
  sent: number;
  source?: string | null;
};
export type Mode = 'queue' | 'claimed' | 'ai' | 'resolved';
export type Chat = { mode: Mode; messages: Message[]; pending: boolean };
export type Thread = {
  id: string;
  workshop: string;
  name: string;
  mode: Mode;
  kind: Kind;
  day: string;
  time: string;
  preview: string;
  unread: number;
  updated: number;
  note: string | null;
  draft: string | null;
  source: string | null;
  pending: number | null;
  revision: number;
};
export type Inbox = {
  threads: Thread[];
  active: Thread | null;
  messages: Message[];
  available: boolean;
};

export const location = '18 Alder Lane, Portland, OR';
export const zone = 'America/Los_Angeles';
export function dateLabel(
  day: string,
  format: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' }
) {
  return new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { ...format, timeZone: 'UTC' });
}
export function timeLabel(time: string, offset = 0) {
  const hour = (Number(time.slice(0, 2)) + offset) % 24;
  return `${hour % 12 || 12}:${time.slice(3)} ${hour < 12 ? 'AM' : 'PM'}`;
}
export function range(time: string) {
  const start = timeLabel(time),
    end = timeLabel(time, 2);
  return (start.slice(-2) === end.slice(-2) ? start.slice(0, -3) : start) + ' – ' + end;
}
export const seatLabel = (seats: number) =>
  seats ? `${seats} seat${seats === 1 ? '' : 's'} left` : 'Fully booked';
export const picture = (kind: Kind) => '/images/' + kind + '.webp';
export const stampTime = (epoch: number) =>
  new Date(epoch).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const modeLabels = {
  queue: 'Waiting for staff',
  claimed: 'Staff only',
  ai: 'Studio assistant',
  resolved: 'Resolved'
};
