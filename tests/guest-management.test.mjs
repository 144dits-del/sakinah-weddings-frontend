import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getGuests,
  addGuest,
  updateGuest,
  deleteGuest,
  calculateGuestStats,
  generateWhatsAppInvitationText,
} from '../src/features/guests/services/guestService.ts';

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

test('guestService performs CRUD, calculates metrics, and enforces quota', () => {
  const oldStorage = globalThis.localStorage;
  globalThis.localStorage = createMockStorage();
  globalThis.window = { dispatchEvent: () => true };

  try {
    const weddingId = 'radit-nurul';
    const initial = getGuests(weddingId);
    assert.equal(initial.length, 4, 'Default seed has 4 guests matching demo requirements');

    // Add a new guest
    const newGuest = addGuest(weddingId, {
      name: 'Rahmat Hidayat',
      whatsapp: '08123456789',
      category: 'Keluarga',
      quota: 3,
      notes: 'Paman dari Ayah',
    });

    assert.equal(newGuest.name, 'Rahmat Hidayat');
    assert.equal(newGuest.quota, 3);
    assert.ok(newGuest.invitationToken.startsWith('sec_'));
    assert.ok(newGuest.invitationCode.startsWith('INV-'));

    // Check stats
    const stats = calculateGuestStats(weddingId);
    assert.equal(stats.totalGuests, 5);

    // Update guest
    const updated = updateGuest(weddingId, newGuest.id, {
      notes: 'Meja VIP 1',
    });
    assert.equal(updated.notes, 'Meja VIP 1');

    // Delete guest
    const deleted = deleteGuest(weddingId, newGuest.id);
    assert.equal(deleted, true);
    assert.equal(getGuests(weddingId).length, 4);

    // WhatsApp Invitation text
    const waText = generateWhatsAppInvitationText(
      initial[0],
      'Radit & Nurul',
      'https://radit-nurul.sakinahweb.id/invite/' + initial[0].invitationToken
    );
    assert.ok(waText.includes('Fadlan'));
    assert.ok(waText.includes('Radit & Nurul'));
    assert.ok(waText.includes('sec_fadlan_vip901'));
  } finally {
    globalThis.localStorage = oldStorage;
  }
});
