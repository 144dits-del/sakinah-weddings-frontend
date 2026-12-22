import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const invitation = readFileSync(new URL('../src/components/preview/BurgundyInvitation.tsx', import.meta.url), 'utf8');
const frame = readFileSync(new URL('../src/components/preview/MobileFrame.tsx', import.meta.url), 'utf8');

test('Sakinah bottom navigation labels the panel Ucapan rather than RSVP', () => {
  assert.match(frame, /id === "rsvp" && tier === "Sakinah" \? "Ucapan" : label/);
});
const sakinahPanel = invitation.split('{tier === "Sakinah" ? (')[1]?.split(') : !canUseFeature(tier, "rsvp_unlimited") ? (')[0];

test('Sakinah invitation presents wishes without an RSVP preview form', () => {
  assert.ok(sakinahPanel, 'Sakinah must have a dedicated wishes-only branch');
  assert.match(sakinahPanel, /Ucapan\s*(?:&amp;|&)\s*Doa Restu/);
  assert.match(sakinahPanel, /Nama Tamu/);
  assert.match(sakinahPanel, /demoMessage/);
  assert.doesNotMatch(sakinahPanel, /Konfirmasi Kehadiran|Jumlah Tamu|demoAttendance|demoPax|PRATINJAU FORM RSVP|tiket check-in/);
});
