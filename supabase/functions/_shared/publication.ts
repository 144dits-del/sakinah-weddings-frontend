// Shared by the sakinah-invitations function and the web app: what may become public.
export const reservedSlugs = new Set([
  'www', 'admin', 'api', 'app', 'dashboard', 'login', 'register',
  'signup', 'onboarding', 'checkout', 'payment', 'preview', 'wizard',
  'support', 'help', 'mail', 'smtp', 'ftp', 'blog', 'assets', 'static',
  'sakinahweb', 'sakinahweb-id',
  'billing', 'checkin', 'marketplace', 'invite', 'kepada', 'wedding',
]);

type Person = { fullName: string; nickname: string; father: string; mother: string };
type Event = { date: string; start: string; end: string; venue: string; maps: string };
export type PublicWedding = {
  subdomain: string;
  timezone: string;
  mainEvent?: 'akad' | 'resepsi';
  groom: Person;
  bride: Person;
  akad: Event;
  resepsi: Event;
};

const object = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const text = (value: unknown, max = 500): string => typeof value === 'string' ? value.slice(0, max) : '';
const person = (value: unknown): Person => {
  const v = object(value);
  return { fullName: text(v.fullName), nickname: text(v.nickname), father: text(v.father), mother: text(v.mother) };
};
const event = (value: unknown): Event => {
  const v = object(value);
  return { date: text(v.date), start: text(v.start), end: text(v.end), venue: text(v.venue), maps: text(v.maps, 2000) };
};

/** Copy only the fields guests may read. Null when a name is missing. */
export function publicWedding(value: unknown, slug: string): PublicWedding | null {
  const v = object(value);
  const groom = person(v.groom);
  const bride = person(v.bride);
  if (!groom.fullName.trim() || !bride.fullName.trim()) return null;
  return {
    subdomain: slug,
    timezone: text(v.timezone, 100),
    ...(v.mainEvent === 'akad' || v.mainEvent === 'resepsi' ? { mainEvent: v.mainEvent } : {}),
    groom,
    bride,
    akad: event(v.akad),
    resepsi: event(v.resepsi),
  };
}
