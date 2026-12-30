import { emptyWedding, dummyWedding, STORAGE_KEY, setStoredWeddingData, setStoredPackage } from '../../../lib/dummy-data.ts';

const ownedWeddingKey = (email: string) => `${STORAGE_KEY}_${encodeURIComponent(email.trim().toLowerCase())}`;

import { packageNames, packagePrices, reservedSlugs, validSlug } from '../schemas/onboarding.ts';
import type { CheckoutSummary, DomainAvailability, OnboardingOrder, OnboardingPatch, OnboardingProgress, PackageId } from '../types/onboarding';

const prefix = 'sakinah_onboarding_v1_';
const emailKey = (email: string): string => {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new Error('Valid email is required');
  return `${prefix}${encodeURIComponent(normalized)}`;
};
const storage = (): Storage | undefined => typeof localStorage === 'undefined' ? undefined : localStorage;
const fresh = (): OnboardingProgress => ({
  step: 'package', packageId: null,
  weddingData: { ...emptyWedding, groom: { ...emptyWedding.groom }, bride: { ...emptyWedding.bride }, akad: { ...emptyWedding.akad }, resepsi: { ...emptyWedding.resepsi } },
  phone: '', domainPending: '', customDomain: '', domainSkipped: false,
  order: null, completed: false, localOnly: true,
});

const isGenuineSavedWedding = (data: unknown): boolean => {
  if (!data || typeof data !== 'object') return false;
  const w = data as Partial<typeof dummyWedding>;
  const hasGroom = Boolean(w.groom?.fullName?.trim());
  const hasBride = Boolean(w.bride?.fullName?.trim());
  const hasSubdomain = Boolean(w.subdomain?.trim());
  if (!hasGroom && !hasBride && !hasSubdomain) return false;
  if (
    w.subdomain === dummyWedding.subdomain &&
    w.groom?.fullName === dummyWedding.groom?.fullName &&
    w.bride?.fullName === dummyWedding.bride?.fullName
  ) {
    return false;
  }
  return true;
};

const getLegacyWeddingProgress = (email: string): OnboardingProgress | null => {
  const store = storage();
  if (!store) return null;
  const loggedInEmail = store.getItem('sakinah_user_email')?.trim().toLowerCase();
  const normalized = email.trim().toLowerCase();
  if (loggedInEmail && loggedInEmail !== normalized) return null;
  // The old global key has no ownership proof; migrate only an email-scoped copy.
  const rawLegacy = store.getItem(ownedWeddingKey(email));
  if (!rawLegacy) return null;
  try {
    const parsed = JSON.parse(rawLegacy);
    if (!isGenuineSavedWedding(parsed)) return null;
    // A browser-stored paid label does not prove that a payment was verified.
    const packageId: PackageId = 'p1';
    const base = fresh();
    const migrated: OnboardingProgress = {
      ...base,
      step: 'domain',
      packageId,
      weddingData: {
        ...base.weddingData,
        ...parsed,
        groom: { ...base.weddingData.groom, ...parsed.groom },
        bride: { ...base.weddingData.bride, ...parsed.bride },
        akad: { ...base.weddingData.akad, ...parsed.akad },
        resepsi: { ...base.weddingData.resepsi, ...parsed.resepsi },
      },
      completed: true,
      localOnly: true,
    };
    store.setItem(emailKey(email), JSON.stringify(migrated));
    return migrated;
  } catch {
    return null;
  }
};

export function getOnboardingProgress(email: string): OnboardingProgress {
  const raw = storage()?.getItem(emailKey(email));
  if (!raw) {
    const legacy = getLegacyWeddingProgress(email);
    if (legacy) return legacy;
    return fresh();
  }
  try {
    const saved = JSON.parse(raw) as Partial<OnboardingProgress>;
    if (!saved || typeof saved !== 'object') return fresh();
    const base = fresh();
    const data = saved.weddingData;
    return {
      ...base, ...saved, localOnly: true,
      weddingData: {
        ...base.weddingData, ...data,
        groom: { ...base.weddingData.groom, ...data?.groom },
        bride: { ...base.weddingData.bride, ...data?.bride },
        akad: { ...base.weddingData.akad, ...data?.akad },
        resepsi: { ...base.weddingData.resepsi, ...data?.resepsi },
      },
    };
  } catch { return fresh(); }
}

export function saveOnboardingProgress(email: string, patch: OnboardingPatch): OnboardingProgress {
  const current = getOnboardingProgress(email);
  if (Object.hasOwn(patch, 'completed') || Object.hasOwn(patch, 'order') || Object.hasOwn(patch, 'localOnly'))
    throw new Error('Completion and orders are service-managed');
  if (current.completed && patch.packageId !== undefined && patch.packageId !== current.packageId)
    throw new Error('Completed draft package cannot be changed');
  if (patch.packageId !== undefined && patch.packageId !== null && !Object.hasOwn(packageNames, patch.packageId)) throw new Error('Invalid package');
  const weddingData = patch.weddingData ? {
    ...current.weddingData, ...patch.weddingData,
    groom: { ...current.weddingData.groom, ...patch.weddingData.groom },
    bride: { ...current.weddingData.bride, ...patch.weddingData.bride },
    akad: { ...current.weddingData.akad, ...patch.weddingData.akad },
    resepsi: { ...current.weddingData.resepsi, ...patch.weddingData.resepsi },
  } : current.weddingData;
  const next: OnboardingProgress = { ...current, ...patch, weddingData, localOnly: true };
  storage()?.setItem(emailKey(email), JSON.stringify(next));
  return next;
}

export function getNextOnboardingPath(email: string): string {
  const progress = getOnboardingProgress(email);
  return progress.completed ? '/dashboard' : `/onboarding/${progress.step}`;
}

export function normalizeDomain(input: string): string {
  return input.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function checkDomainAvailability(slug: string, currentEmail: string): DomainAvailability {
  const normalized = normalizeDomain(slug);
  emailKey(currentEmail);
  if (/[./\\:@]/.test(slug)) return { slug: normalized, locallyAvailable: false, globallyVerified: false, reason: 'invalid' };
  if (!validSlug(normalized)) return { slug: normalized, locallyAvailable: false, globallyVerified: false, reason: 'invalid' };
  if (reservedSlugs.has(normalized)) return { slug: normalized, locallyAvailable: false, globallyVerified: false, reason: 'reserved' };
  const store = storage();
  if (store) for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (!key?.startsWith(prefix) || key === emailKey(currentEmail)) continue;
    try {
      const saved = JSON.parse(store.getItem(key) || 'null') as Partial<OnboardingProgress> | null;
      if (saved && (normalizeDomain(saved.domainPending || '') === normalized || normalizeDomain(saved.weddingData?.subdomain || '') === normalized))
        return { slug: normalized, locallyAvailable: false, globallyVerified: false, reason: 'local-collision' };
    } catch { /* Ignore malformed local drafts. */ }
  }
  return { slug: normalized, locallyAvailable: true, globallyVerified: false, reason: 'unverified' };
}

export function calculateCheckout(progress: OnboardingProgress): CheckoutSummary {
  const id = progress.packageId;
  return { packageId: id, packageName: id ? packageNames[id] : '', subtotal: id ? packagePrices[id] : 0,
    total: id ? packagePrices[id] : 0, currency: 'IDR', simulated: true, paymentEnabled: false };
}

export function activateFreeWedding(email: string): OnboardingProgress {
  const progress = getOnboardingProgress(email);
  if (progress.packageId !== 'p1') throw new Error('Free activation requires the Sakinah package');
  if (progress.completed) return progress;
  if (!progress.weddingData.groom.fullName.trim() || !progress.weddingData.bride.fullName.trim())
    throw new Error('Couple names are required');
  const address = checkDomainAvailability(progress.domainPending, email);
  if (!progress.domainSkipped && !address.locallyAvailable)
    throw new Error('Alamat undangan belum dipilih atau tidak dapat dipakai. Ubah alamat atau lewati.');
  // Completion is written by this service, not accepted through the public patch API.
  const completed: OnboardingProgress = {
    ...progress,
    completed: true,
    step: 'domain',
    localOnly: true,
    domainPending: '',
    // Only a draft address: the server checks that it is free when the invitation is saved there.
    weddingData: { ...progress.weddingData, subdomain: progress.domainSkipped ? '' : address.slug },
  };
  storage()?.setItem(emailKey(email), JSON.stringify(completed));
  setStoredWeddingData(completed.weddingData);
  setStoredPackage('Sakinah');
  return completed;
}

export function createPendingOrder(email: string): OnboardingOrder {
  const progress = getOnboardingProgress(email);
  if (progress.packageId !== 'p2' && progress.packageId !== 'p3') throw new Error('Paid package required');
  if (progress.order?.packageId === progress.packageId) return progress.order;
  const order: OnboardingOrder = {
    id: `local-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`,
    packageId: progress.packageId, amount: packagePrices[progress.packageId],
    status: 'pending', simulated: true, localOnly: true, createdAt: new Date().toISOString(),
  };
  saveOnboardingProgress(email, { step: 'checkout' });
  // Order is service-managed; callers cannot persist an arbitrary payment status via the patch API.
  const next = getOnboardingProgress(email);
  storage()?.setItem(emailKey(email), JSON.stringify({ ...next, order }));
  return order;
}
