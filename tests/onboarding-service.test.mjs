import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import { dummyWedding, STORAGE_KEY } from '../src/lib/dummy-data.ts';
// Legacy storage is only attributed to the currently logged-in local identity.
import {
  getOnboardingProgress, saveOnboardingProgress, getNextOnboardingPath,
  activateFreeWedding, createPendingOrder, checkDomainAvailability,
  normalizeDomain, calculateCheckout,
} from '../src/features/onboarding/services/onboardingService.ts';

const items = new Map();
globalThis.localStorage = {
  getItem: (key) => items.get(key) ?? null,
  setItem: (key, value) => items.set(key, String(value)),
  removeItem: (key) => items.delete(key),
  key: (index) => [...items.keys()][index] ?? null,
  get length() { return items.size; },
  clear: () => items.clear(),
};
beforeEach(() => items.clear());

test('a new email has a private blank draft and starts at package', () => {
  const progress = getOnboardingProgress(' Ada@Example.com ');
  assert.equal(progress.step, 'package');
  assert.equal(progress.packageId, null);
  assert.equal(progress.weddingData.groom.fullName, '');
  assert.equal(progress.weddingData.subdomain, '');
  assert.equal(getNextOnboardingPath('ada@example.com'), '/onboarding/package');
});

test('patches merge wedding fields and stay isolated per normalized email', () => {
  saveOnboardingProgress(' ADA@example.com ', { step: 'couple', packageId: 'p1', phone: '08123', weddingData: { groom: { fullName: 'Ada' } } });
  const progress = saveOnboardingProgress('ada@example.com', { weddingData: { bride: { fullName: 'Budi' } } });
  assert.equal(progress.weddingData.groom.fullName, 'Ada');
  assert.equal(progress.weddingData.bride.fullName, 'Budi');
  assert.equal(progress.phone, '08123');
  assert.equal(getOnboardingProgress('other@example.com').weddingData.groom.fullName, '');
  assert.equal(getNextOnboardingPath('ada@example.com'), '/onboarding/couple');
});

test('normalizes slug and never asserts global availability', () => {
  assert.equal(normalizeDomain('  Ádi & Rara  '), 'adi-rara');
  assert.deepEqual(checkDomainAvailability('admin', 'a@example.com'), { slug: 'admin', locallyAvailable: false, globallyVerified: false, reason: 'reserved' });
  assert.equal(checkDomainAvailability('ab', 'a@example.com').reason, 'invalid');
  const result = checkDomainAvailability('adi-rara', 'a@example.com');
  assert.equal(result.locallyAvailable, true);
  assert.equal(result.globallyVerified, false);
  assert.equal(result.reason, 'unverified');
});

test('another account draft causes local collision; own slug does not', () => {
  saveOnboardingProgress('a@example.com', { domainPending: 'adi-rara' });
  assert.equal(checkDomainAvailability('adi-rara', 'b@example.com').reason, 'local-collision');
  assert.equal(checkDomainAvailability('adi-rara', 'a@example.com').reason, 'unverified');
});

test('free activation rejects missing names and an unusable or undecided address', () => {
  saveOnboardingProgress('a@example.com', { packageId: 'p1', domainPending: 'admin' });
  assert.throws(() => activateFreeWedding('a@example.com'), /names/);
  saveOnboardingProgress('a@example.com', { weddingData: { groom: { fullName: 'Ada' }, bride: { fullName: 'Rara' } } });
  assert.throws(() => activateFreeWedding('a@example.com'), /Alamat/);
  saveOnboardingProgress('a@example.com', { domainPending: '' });
  assert.throws(() => activateFreeWedding('a@example.com'), /Alamat/);
  saveOnboardingProgress('b@example.com', { domainPending: 'adi-rara' });
  saveOnboardingProgress('a@example.com', { domainPending: 'adi-rara' });
  assert.throws(() => activateFreeWedding('a@example.com'), /Alamat/);
  assert.equal(getOnboardingProgress('a@example.com').completed, false);
});

test('free activation keeps the chosen address as the draft subdomain', () => {
  saveOnboardingProgress('a@example.com', { packageId: 'p1', domainPending: 'Radit Dila',
    weddingData: { groom: { fullName: 'Radit' }, bride: { fullName: 'Dila' } } });
  const done = activateFreeWedding('a@example.com');
  assert.equal(done.completed, true);
  assert.equal(done.weddingData.subdomain, 'radit-dila');
  assert.equal(done.domainPending, '');
});

test('explicitly skipped domain permits idempotent local free draft, not a public website', () => {
  saveOnboardingProgress('a@example.com', { packageId: 'p1', domainSkipped: true,
    weddingData: { groom: { fullName: 'Ada' }, bride: { fullName: 'Rara' } } });
  const first = activateFreeWedding('a@example.com');
  assert.equal(first.completed, true);
  assert.equal(first.localOnly, true);
  assert.equal(first.weddingData.subdomain, '');
  assert.deepEqual(activateFreeWedding('a@example.com'), first);
  assert.equal(getNextOnboardingPath('a@example.com'), '/dashboard');
});

test('checkout has catalog prices but no real payment', () => {
  const progress = saveOnboardingProgress('a@example.com', { packageId: 'p2' });
  assert.deepEqual(calculateCheckout(progress), {
    packageId: 'p2', packageName: 'Mawaddah', subtotal: 89000, total: 89000,
    currency: 'IDR', simulated: true, paymentEnabled: false,
  });
});

test('paid orders are pending, local-only and idempotent; free cannot order', () => {
  saveOnboardingProgress('a@example.com', { packageId: 'p3' });
  const order = createPendingOrder('a@example.com');
  assert.equal(order.amount, 199000);
  assert.equal(order.status, 'pending');
  assert.equal(order.localOnly, true);
  assert.equal(order.simulated, true);
  assert.deepEqual(createPendingOrder('a@example.com'), order);
  assert.equal(getOnboardingProgress('a@example.com').completed, false);
  assert.equal(getNextOnboardingPath('a@example.com'), '/onboarding/checkout');
  saveOnboardingProgress('b@example.com', { packageId: 'p1' });
  assert.throws(() => createPendingOrder('b@example.com'), /Paid/);
});

test('malformed persistence returns blank draft rather than another owner data', () => {
  items.set('sakinah_onboarding_v1_a%40example.com', '{bad');
  assert.equal(getOnboardingProgress('a@example.com').weddingData.groom.fullName, '');
});

test('free activation owns completion while public patches cannot forge it', () => {
  saveOnboardingProgress('a@example.com', { packageId: 'p1', domainSkipped: true,
    weddingData: { groom: { fullName: 'Ada' }, bride: { fullName: 'Rara' } } });
  assert.throws(() => saveOnboardingProgress('a@example.com', { completed: true }), /service/);
  const completed = activateFreeWedding('a@example.com');
  assert.equal(completed.completed, true);
  assert.equal(getNextOnboardingPath('a@example.com'), '/dashboard');
});

test('patch cannot claim completion or inject a paid order', () => {
  assert.throws(() => saveOnboardingProgress('a@example.com', { completed: true }), /service/);
  assert.throws(() => saveOnboardingProgress('a@example.com', { order: { status: 'success' } }), /service/);
});

test('a hostile slug does not get silently converted to a valid claim', () => {
  assert.equal(checkDomainAvailability('admin.sakinahweb.id', 'a@example.com').locallyAvailable, false);
});

test('unowned legacy wedding is never silently assigned to a different email', () => {
  items.set('sakinah_user_email', 'stranger@example.com');
  items.set(STORAGE_KEY, JSON.stringify({ ...dummyWedding, subdomain: 'personal',
    groom: { fullName: 'Someone Else', nickname: 'Else', father: '', mother: '' } }));
  assert.equal(getNextOnboardingPath('stranger@example.com'), '/onboarding/package');
});

test('existing explicitly owned saved wedding data auto-completes and points to dashboard', () => {
  items.set('sakinah_user_email', 'legacy@example.com');
  items.set('sakinah_wedding_data_legacy%40example.com', JSON.stringify({
    ...dummyWedding,
    subdomain: 'adi-rara',
    groom: { fullName: 'Adi Pratama', nickname: 'Adi', father: '', mother: '' },
    bride: { fullName: 'Rara Sari', nickname: 'Rara', father: '', mother: '' },
  }));
  const progress = getOnboardingProgress('legacy@example.com');
  assert.equal(progress.completed, true);
  assert.equal(progress.weddingData.subdomain, 'adi-rara');
  assert.equal(progress.weddingData.groom.fullName, 'Adi Pratama');
  assert.equal(getNextOnboardingPath('legacy@example.com'), '/dashboard');
});

test('dummy wedding demo template in legacy storage is ignored so users are not trapped with fake data', () => {
  items.set('sakinah_user_email', 'newuser@example.com');
  items.set(STORAGE_KEY, JSON.stringify(dummyWedding));
  const progress = getOnboardingProgress('newuser@example.com');
  assert.equal(progress.completed, false);
  assert.equal(progress.weddingData.groom.fullName, '');
  assert.equal(getNextOnboardingPath('newuser@example.com'), '/onboarding/package');
});
