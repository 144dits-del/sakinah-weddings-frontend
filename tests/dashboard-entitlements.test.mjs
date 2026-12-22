import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { canUseFeature } from '../src/features/packages/packagePermissions.ts';

const dashboard = readFileSync(new URL('../src/routes/dashboard.tsx', import.meta.url), 'utf8');
const sidebar = readFileSync(new URL('../src/components/dashboard/UserSidebar.tsx', import.meta.url), 'utf8');

test('QR RSVP, check-in, attendance management and staff are Pro (Mawaddah) and Warahmah only', () => {
  for (const tier of ['Sakinah', 'Mawaddah', 'Warahmah']) {
    assert.equal(canUseFeature(tier, 'qr_rsvp'), tier !== 'Sakinah');
  }
  assert.match(sidebar, /"RSVP Undangan":\s*"Mawaddah"/);
  assert.match(sidebar, /"Petugas Check-in":\s*"Mawaddah"/);
  assert.match(sidebar, /"Manajemen Kehadiran":\s*"Mawaddah"/);
  assert.match(sidebar, /"Petugas Acara":\s*"Mawaddah"/);
  assert.match(dashboard, /"RSVP Undangan":\s*"Mawaddah"/);
  assert.match(dashboard, /tab === "RSVP Undangan"[\s\S]*?renderLockedState\("RSVP Undangan"\)/);
  assert.match(dashboard, /tab === "Manajemen Kehadiran"[\s\S]*?renderLockedState\("Manajemen Kehadiran"\)/);
  assert.match(dashboard, /tab === "Petugas Acara"[\s\S]*?renderLockedState\("Petugas Acara"\)/);
});

test('WhatsApp Share Link and Excel personal links are available in free dashboard', () => {
  for (const tier of ['Sakinah', 'Mawaddah', 'Warahmah']) {
    assert.equal(canUseFeature(tier, 'send_invitation'), true);
  }
  assert.doesNotMatch(sidebar, /"Kirim Undangan": "Mawaddah"/);
  assert.match(dashboard, /tab === "Kirim Undangan"[\s\S]*?<GuestLinkImport weddingSubdomain=/);
  assert.match(dashboard, /WhatsApp Share Link\) — Gratis/);
});

test('Digital gift and wishes/doa restu are free (Sakinah tier)', () => {
  for (const tier of ['Sakinah', 'Mawaddah', 'Warahmah']) {
    assert.equal(canUseFeature(tier, 'gift_registry'), true);
    assert.equal(canUseFeature(tier, 'wishes'), true);
  }
  assert.doesNotMatch(sidebar, /"Kado Nikah":\s*"Mawaddah"/);
  assert.doesNotMatch(sidebar, /"Doa dan Harapan":\s*"Mawaddah"/);
  assert.doesNotMatch(dashboard, /"Kado Nikah":\s*"Mawaddah"/);
  assert.doesNotMatch(dashboard, /"Doa dan Harapan":\s*"Mawaddah"/);
});

test('Music: built-in original audio is free; external YouTube audio requires Mawaddah', () => {
  assert.equal(canUseFeature('Sakinah', 'bg_music'), true);
  assert.equal(canUseFeature('Sakinah', 'external_music'), false);
  assert.equal(canUseFeature('Mawaddah', 'external_music'), true);
  assert.equal(canUseFeature('Warahmah', 'external_music'), true);
  assert.doesNotMatch(sidebar, /"Background Music":\s*"Mawaddah"/);
  assert.doesNotMatch(dashboard, /"Background Music":\s*"Mawaddah"/);
});
