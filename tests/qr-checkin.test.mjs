import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  getGuests,
  findGuestByToken,
  submitRSVP,
  cancelRSVP,
  extractInvitationQuery,
  verifyAndCheckIn,
  calculateGuestStats,
} from '../src/features/guests/services/guestService.ts';
import { generateQRCodeSVG, generateQRCodeDataUrl } from '../src/features/guests/services/qrService.ts';

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
    key: (i) => Array.from(map.keys())[i] || null,
    get length() {
      return map.size;
    },
  };
}

test('QR Code generator produces valid SVG and data URL without external dependencies', () => {
  const svg = generateQRCodeSVG('https://sakinahweb.id/invite/sec_test123');
  assert.ok(svg.includes('<svg'));
  assert.ok(svg.includes('</svg>'));
  assert.ok(svg.includes('<rect'));

  const dataUrl = generateQRCodeDataUrl('INV-102948');
  assert.ok(dataUrl.startsWith('data:image/svg+xml;charset=utf-8,'));
});

test('RSVP submission updates existing record (no quota cap; actual attendance via check-in)', () => {
  const oldStorage = globalThis.localStorage;
  globalThis.localStorage = createMockStorage();
  globalThis.window = { dispatchEvent: () => true };

  try {
    const weddingId = 'radit-nurul';
    const guests = getGuests(weddingId);
    const rizky = guests.find((g) => g.name === 'Rizky'); // Quota: 3
    assert.ok(rizky);

    // Submit RSVP with attendee count exceeding quota (e.g. 5)
    const updated = submitRSVP(rizky.invitationToken, 'Hadir', 5, 'InsyaAllah hadir');
    assert.ok(updated);
    // RSVP submission accepts any count (quota enforced at check-in, not RSVP)
    assert.equal(updated.rsvpAttendees, 5, 'RSVP accepts any attendee count');
    assert.equal(updated.rsvpMessage, 'InsyaAllah hadir');

    // Updating RSVP should update the same record
    const updatedAgain = submitRSVP(rizky.invitationToken, 'Hadir', 2, 'Hadir berdua saja');
    assert.ok(updatedAgain);
    assert.equal(updatedAgain.rsvpAttendees, 2);
    assert.equal(updatedAgain.rsvpMessage, 'Hadir berdua saja');
  } finally {
    globalThis.localStorage = oldStorage;
  }
});

test('QR Check-in scanner validates token, logs staff, prevents duplicate scans, and records actual attendees', () => {
  const oldStorage = globalThis.localStorage;
  globalThis.localStorage = createMockStorage();
  globalThis.window = { dispatchEvent: () => true };

  try {
    const weddingId = 'radit-nurul';
    const guests = getGuests(weddingId);
    const rizky = guests.find((g) => g.name === 'Rizky'); // Quota: 3, checkInStatus: Belum Datang
    assert.ok(rizky);

    // 1. Invalid code
    const invalidRes = verifyAndCheckIn(weddingId, 'INVALID-CODE-999', 'Petugas Pintu');
    assert.equal(invalidRes.success, false);
    assert.equal(invalidRes.status, 'INVALID_CODE');

    // 2. Valid check-in with actual attendees (Fadlan has quota 3, arrived with 2)
    const validRes = verifyAndCheckIn(weddingId, rizky.invitationCode, 'Siti (Pintu VIP)', 2);
    assert.equal(validRes.success, true);
    assert.equal(validRes.status, 'VALID');
    assert.equal(validRes.guest.actualAttendees, 2);
    assert.equal(validRes.guest.checkInStaff, 'Siti (Pintu VIP)');
    assert.equal(validRes.guest.checkInStatus, 'Sudah Datang');

    // 3. Scan the same code again (Duplicate Scan Protection)
    const duplicateRes = verifyAndCheckIn(weddingId, rizky.invitationCode, 'Budi (Pintu 2)');
    assert.equal(duplicateRes.success, false);
    assert.equal(duplicateRes.status, 'ALREADY_CHECKED_IN');
    assert.ok(duplicateRes.message.includes('Undangan ini sudah digunakan'));
    assert.ok(duplicateRes.message.includes('Siti (Pintu VIP)'));

    // 4. Verify stats reflect the updated attendance
    const stats = calculateGuestStats(weddingId);
    assert.equal(stats.checkedIn, 2, 'Fadlan (seeded) + Rizky');
    assert.equal(stats.totalActualAttendees, 4, 'Fadlan (2) + Rizky (2)');
  } finally {
    globalThis.localStorage = oldStorage;
  }
});

test('QR payload extraction, cancelRSVP flow, and QR-after-Hadir gating contract', () => {
  const oldStorage = globalThis.localStorage;
  globalThis.localStorage = createMockStorage();
  globalThis.window = { dispatchEvent: () => true };

  try {
    // 1. Extract invitation token/code from full URLs and plain strings
    assert.equal(
      extractInvitationQuery('https://sakinahweb.id/invite/sec_abc123?ref=wa#top'),
      'sec_abc123'
    );
    assert.equal(extractInvitationQuery('/invite/sec_xyz999/'), 'sec_xyz999');
    assert.equal(extractInvitationQuery('  INV-102948  '), 'INV-102948');
    assert.equal(extractInvitationQuery('   '), '');

    const weddingId = 'radit-nurul';
    const rizky = getGuests(weddingId).find((g) => g.name === 'Rizky');
    assert.ok(rizky);

    // 2. findGuestByToken accepts full scanned QR URL
    const matched = findGuestByToken(`https://sakinahweb.id/invite/${rizky.invitationToken}`);
    assert.ok(matched);
    assert.equal(matched.guest.id, rizky.id);

    // 3. Guest confirms Tidak Hadir -> can Batalkan -> then confirms Hadir with 6 attendees
    const absent = submitRSVP(rizky.invitationToken, 'Tidak Hadir', 0, 'Maaf berhalangan');
    assert.ok(absent);
    assert.equal(absent.rsvpStatus, 'Tidak Hadir');
    assert.equal(absent.rsvpAttendees, 0);

    const cancelled = cancelRSVP(rizky.invitationToken);
    assert.ok(cancelled);
    assert.equal(cancelled.rsvpStatus, 'Belum Konfirmasi');

    const hadir = submitRSVP(rizky.invitationToken, 'Hadir', 6, 'Jadi hadir bersama keluarga');
    assert.ok(hadir);
    assert.equal(hadir.rsvpStatus, 'Hadir');
    assert.equal(hadir.rsvpAttendees, 6);

    // 4. Scanner check-in also accepts full QR URL
    const checkRes = verifyAndCheckIn(
      weddingId,
      `https://sakinahweb.id/invite/${rizky.invitationToken}`,
      'Petugas Meja 1'
    );
    assert.equal(checkRes.success, true);
    assert.equal(checkRes.guest.actualAttendees, 6);
  } finally {
    globalThis.localStorage = oldStorage;
  }

  // 5. Verify UI contracts: QR appears strictly on Hadir in Warahmah, Mawaddah hides QR, Tidak Hadir offers Batalkan
  const rsvpForm = readFileSync(new URL('../src/components/sections/RSVPForm.tsx', import.meta.url), 'utf8');
  const mobileFrame = readFileSync(new URL('../src/components/preview/MobileFrame.tsx', import.meta.url), 'utf8');
  const burgundy = readFileSync(new URL('../src/components/preview/BurgundyInvitation.tsx', import.meta.url), 'utf8');

  assert.match(rsvpForm, /showQr && isConfirmedAttending && currentGuest/);
  assert.match(rsvpForm, /data-testid="rsvp-qr-ticket"/);
  assert.match(rsvpForm, /handleCancelAbsent/);
  assert.match(rsvpForm, /type="number"/);
  assert.match(mobileFrame, /canUseFeature\(tier, "rsvp_unlimited"\) && matchedGuest\.rsvpStatus === "Hadir"/);
  assert.match(mobileFrame, /sakinah_guests_updated/);
  assert.match(burgundy, /showQr=\{false\}/);
  assert.match(burgundy, /data-testid="demo-rsvp-qr-card"/);
});

test('public wedding route mounts its nested guest route instead of rendering the public Sakinah page', () => {
  const route = readFileSync(new URL('../src/routes/wedding.$slug.tsx', import.meta.url), 'utf8');
  assert.match(route, /<Outlet\s*\/>/, 'nested guest route needs an Outlet in its parent');
  assert.match(route, /wedding\/\$slug\/\$guest/, 'guest URL must use the nested outlet');
  assert.match(route, /tierOverride="Sakinah"/, 'the public URL remains wishes-only');
});
