import type { PackageId } from '../types/onboarding';

export const packageNames: Record<PackageId, string> = {
  p1: 'Sakinah', p2: 'Mawaddah', p3: 'Warahmah',
};
export const packagePrices: Record<PackageId, number> = {
  p1: 0, p2: 89000, p3: 199000,
};
export { reservedSlugs } from '../../../../supabase/functions/_shared/publication.ts';
export const validSlug = (slug: string): boolean =>
  slug.length >= 3 && slug.length <= 63 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
