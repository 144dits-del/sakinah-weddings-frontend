import type { PackageId } from '../types/onboarding';

export const packageNames: Record<PackageId, string> = {
  p1: 'Sakinah', p2: 'Mawaddah', p3: 'Warahmah',
};
export const packagePrices: Record<PackageId, number> = {
  p1: 0, p2: 89000, p3: 199000,
};
export const reservedSlugs = new Set([
  'www', 'admin', 'api', 'app', 'dashboard', 'login', 'register',
  'signup', 'onboarding', 'checkout', 'payment', 'preview', 'wizard',
  'support', 'help', 'mail', 'smtp', 'ftp', 'blog', 'assets', 'static',
  'sakinahweb', 'sakinahweb-id',
]);
export const validSlug = (slug: string): boolean =>
  slug.length >= 3 && slug.length <= 63 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
