import type { WeddingData } from '../../../lib/dummy-data';

export type OnboardingStep = 'package' | 'couple' | 'domain' | 'checkout';
export type PackageId = 'p1' | 'p2' | 'p3';
export type OnboardingOrder = {
  id: string;
  packageId: 'p2' | 'p3';
  amount: number;
  status: 'pending';
  simulated: true;
  localOnly: true;
  createdAt: string;
};
export type OnboardingProgress = {
  step: OnboardingStep;
  packageId: PackageId | null;
  weddingData: WeddingData;
  phone: string;
  domainPending: string;
  customDomain: string;
  domainSkipped: boolean;
  order: OnboardingOrder | null;
  completed: boolean;
  localOnly: true;
};
export type WeddingDraftPatch = Partial<Omit<WeddingData, 'groom' | 'bride' | 'akad' | 'resepsi'>> & {
  groom?: Partial<WeddingData['groom']>;
  bride?: Partial<WeddingData['bride']>;
  akad?: Partial<WeddingData['akad']>;
  resepsi?: Partial<WeddingData['resepsi']>;
};
export type OnboardingPatch = Partial<Omit<OnboardingProgress, 'weddingData' | 'order' | 'localOnly' | 'completed'>> & {
  weddingData?: WeddingDraftPatch;
};
export type DomainAvailability = {
  slug: string;
  locallyAvailable: boolean;
  globallyVerified: false;
  reason: 'invalid' | 'reserved' | 'local-collision' | 'unverified';
};
export type CheckoutSummary = {
  packageId: PackageId | null;
  packageName: string;
  subtotal: number;
  total: number;
  currency: 'IDR';
  simulated: true;
  paymentEnabled: false;
};
