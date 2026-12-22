import assert from 'node:assert/strict';
import test from 'node:test';
import { activateFreeWedding, saveOnboardingProgress } from '../src/features/onboarding/services/onboardingService.ts';
import { getStoredWeddingData, getStoredPackage, setStoredWeddingData, setStoredPackage } from '../src/lib/dummy-data.ts';

import { createPendingOrder } from '../src/features/onboarding/services/onboardingService.ts';

test('pending paid choice cannot grant premium entitlement', () => {
  const oldStorage = globalThis.localStorage, oldWindow = globalThis.window;
  globalThis.localStorage = browserStorage(); globalThis.window = {};
  try {
    const email = 'pending@example.com';
    localStorage.setItem('sakinah_user_email', email);
    saveOnboardingProgress(email, { packageId: 'p2', step: 'checkout' });
    createPendingOrder(email);
    assert.equal(getStoredPackage(), 'Sakinah');
    setStoredPackage('Warahmah');
    assert.equal(getStoredPackage(), 'Sakinah');
  } finally { globalThis.localStorage = oldStorage; globalThis.window = oldWindow; }
});

test('logged-out preview cannot read previous owner wedding', () => {
  const oldStorage = globalThis.localStorage, oldWindow = globalThis.window;
  globalThis.localStorage = browserStorage(); globalThis.window = {};
  try {
    localStorage.setItem('sakinah_user_email', 'a@example.com');
    setStoredWeddingData({ subdomain: '', groom: { fullName: 'Person A', nickname: 'A', father: '', mother: '' }, bride: { fullName: '', nickname: '', father: '', mother: '' }, religion: 'Islam', timezone: 'WIB', akad: { date: '', start: '', end: '', venue: '' }, resepsi: { date: '', start: '', end: '', venue: '' } });
    localStorage.removeItem('sakinah_user_email');
    assert.equal(getStoredWeddingData().groom.fullName, '');
  } finally { globalThis.localStorage = oldStorage; globalThis.window = oldWindow; }
});

test('another local identity cannot inherit previous owner wedding', () => {
  const oldStorage = globalThis.localStorage, oldWindow = globalThis.window;
  globalThis.localStorage = browserStorage(); globalThis.window = {};
  try {
    localStorage.setItem('sakinah_user_email', 'a@example.com');
    setStoredWeddingData({ subdomain: '', groom: { fullName: 'Person A', nickname: 'A', father: '', mother: '' }, bride: { fullName: '', nickname: '', father: '', mother: '' }, religion: 'Islam', timezone: 'WIB', akad: { date: '', start: '', end: '', venue: '' }, resepsi: { date: '', start: '', end: '', venue: '' } });
    localStorage.setItem('sakinah_user_email', 'b@example.com');
    assert.equal(getStoredWeddingData().groom.fullName, '');
  } finally { globalThis.localStorage = oldStorage; globalThis.window = oldWindow; }
});

function browserStorage() {
  const entries = new Map();
  return { entries, getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: key => entries.delete(key),
    key: index => [...entries.keys()][index] ?? null,
    get length() { return entries.size; } };
}

test('onboarding couple draft can be previewed before checkout without another account’s data', () => {
  const previousStorage = globalThis.localStorage;
  const previousWindow = globalThis.window;
  globalThis.localStorage = browserStorage();
  globalThis.window = {};
  try {
    saveOnboardingProgress('radit@example.com', { packageId: 'p1', step: 'domain', weddingData: {
      groom: { fullName: 'Raditya Anwar', nickname: 'Radit' }, bride: { fullName: 'Nurul', nickname: 'Nurul' },
    } });
    localStorage.setItem('sakinah_user_email', 'radit@example.com');
    assert.equal(getStoredWeddingData().groom.nickname, 'Radit');
    localStorage.setItem('sakinah_user_email', 'other@example.com');
    assert.equal(getStoredWeddingData().groom.fullName, '');
  } finally { globalThis.localStorage = previousStorage; globalThis.window = previousWindow; }
});

test('completed onboarding remains visible even when legacy wedding key was never written', () => {
  const previousStorage = globalThis.localStorage;
  const previousWindow = globalThis.window;
  globalThis.localStorage = browserStorage();
  globalThis.window = {};
  try {
    const email = 'existing@example.com';
    localStorage.setItem('sakinah_user_email', email);
    localStorage.setItem('sakinah_onboarding_v1_existing%40example.com', JSON.stringify({
      completed: true, packageId: 'p1', weddingData: {
        groom: { fullName: 'Raditya Anwar', nickname: 'Radit' },
        bride: { fullName: 'Nurul', nickname: 'Nurul' },
        akad: { date: '2027-05-30', start: '10:00', venue: 'Jakarta' },
      },
    }));
    assert.equal(getStoredWeddingData().groom.fullName, 'Raditya Anwar');
    assert.equal(getStoredWeddingData().bride.nickname, 'Nurul');
  } finally { globalThis.localStorage = previousStorage; globalThis.window = previousWindow; }
});

test('free onboarding writes one WeddingData consumed by dashboard and preview', () => {
  const previousStorage = globalThis.localStorage;
  const previousWindow = globalThis.window;
  globalThis.localStorage = browserStorage();
  globalThis.window = {};
  try {
    const email = 'couple@example.com';
    localStorage.setItem('sakinah_user_email', email);
    saveOnboardingProgress(email, { packageId: 'p1', step: 'checkout', domainSkipped: true,
      weddingData: { groom: { fullName: 'Raditya Anwar', nickname: 'Radit' },
        bride: { fullName: 'Nurul', nickname: 'Nurul' },
        akad: { date: '2027-05-30', start: '10:00', venue: 'Jakarta' } } });
    activateFreeWedding(email);
    const wedding = getStoredWeddingData();
    assert.equal(wedding.groom.fullName, 'Raditya Anwar');
    assert.equal(wedding.bride.nickname, 'Nurul');
    assert.equal(wedding.akad.date, '2027-05-30');
    assert.equal(getStoredPackage(), 'Sakinah');
  } finally { globalThis.localStorage = previousStorage; globalThis.window = previousWindow; }
});
