import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('retired t14 remains an archived identifier, not a selectable or rendered design', async () => {
  const { availableTemplates } = await import('../src/lib/active-theme.ts');
  const { resolveTheme } = await import('../src/lib/theme-resolver.ts');
  const catalog = source('../src/lib/theme-catalog.ts');
  const frame = source('../src/components/preview/MobileFrame.tsx');
  assert.match(catalog, /id: "t14"/); // Archival metadata is not deleted.
  assert.deepEqual(availableTemplates.map((theme) => theme.id), ['t15']);
  assert.equal(resolveTheme('t14').id, 't15');
  assert.equal(resolveTheme('t14').name, 'Warahmah • Burgundy');
  assert.match(frame, /<BurgundyInvitation/);
  assert.doesNotMatch(frame, /<SheilaEditorial/);
});

test('active invitation renders owner data, not hardcoded couples or borrowed assets', () => {
  const invitation = source('../src/components/preview/BurgundyInvitation.tsx');
  assert.match(invitation, /data\.couple/);
  assert.match(invitation, /data\.events/);
  assert.match(invitation, /onOpenInvitation/);
  assert.doesNotMatch(invitation, /punakawandigital|sheila-ridwan|Salma|Rizal|Ridwan/i);
});

test('the bottom navigation belongs outside the scrolling invitation content', () => {
  const frame = source('../src/components/preview/MobileFrame.tsx');
  assert.match(frame, /data-testid="invitation-scroll"[\s\S]*<BurgundyInvitation[\s\S]*<\/div>\s*<nav className="burgundy-bottom-nav"/);
  for (const tab of ['Home', 'Acara', 'Galeri', 'RSVP']) assert.match(frame, new RegExp(`label: "${tab}"`));
});

test('unpersonalized RSVP preview does not pretend to submit', () => {
  const invitation = source('../src/components/preview/BurgundyInvitation.tsx');
  const form = source('../src/components/sections/RSVPForm.tsx');
  assert.match(invitation, /guestToken \? <RSVPForm/);
  assert.match(invitation, /Pratinjau ini tidak mengirim data/);
  assert.match(form, /const saved = submitRSVP\(/);
  assert.match(form, /if \(!saved\)/);
  assert.doesNotMatch(form, /Ahmad Rizky|Siti Nurhaliza/);
});

test('admin preview renders the active mobile frame rather than the retired desktop simulator', () => {
  const admin = source('../src/routes/admin.tsx');
  assert.match(admin, /Pratinjau Warahmah • Burgundy/);
  assert.match(admin, /<MobileFrame themeId="t15" \/>/);
  assert.doesNotMatch(admin, /Desktop Simulator Frame|Viewport Simulator/);
});

test('preview reserves viewport height for bottom navigation below its own header', () => {
  const preview = source('../src/routes/preview.tsx');
  assert.match(preview, /h-\[100dvh\][^"\n]*flex flex-col/);
  assert.match(preview, /flex-1 min-h-0 md:h-\[840px\]/);
  assert.match(preview, /weddingData=\{wedding\}[^>]*embedded/);
});
